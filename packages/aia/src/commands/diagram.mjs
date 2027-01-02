// aia diagram <context|overview|flow <id>|view <name>|element <id>> [--project <dir>] [--out <file.svg|file.png>]
//             [--direction RIGHT|DOWN] [--canvas 16:9|A4|auto]
// Render one branded diagram (ADR-13). aia render produces all of them; this is for one at a time.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { takeProject } from '../project.mjs'
import { assembleProject } from './assemble.mjs'
import { loadBrand } from '../render/brand.mjs'
import { renderDiagram, toPng } from '../render/diagram.mjs'

export const usage = `aia diagram <context|overview|flow <id>|view <name>|element <id>> [--project <dir>]
            [--out <file.svg|file.png>] [--direction RIGHT|DOWN] [--canvas 16:9|A4|auto]

  Render one branded diagram of the model to standard output, or to --out.`

export async function run(args) {
    if (args.includes('--help') || !args.length) {
        console.log(usage)
        return args.length ? 0 : 2
    }
    const { project, rest } = takeProject(args)
    const opts = {}
    let out = null
    const positional = []
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--out') out = rest[++i]
        else if (rest[i] === '--direction') opts.direction = rest[++i]
        else if (rest[i] === '--canvas') opts.canvas = rest[++i]
        else positional.push(rest[i])
    }
    const [kind, id] = positional
    const { doc, problems } = assembleProject(project, { validateWithCalm: false })
    const errors = problems.filter((p) => p.severity === 'error')
    if (errors.length) {
        for (const p of errors) console.error(`error: ${p.file ? `${p.file}: ` : ''}${p.message}`)
        return 1
    }
    if (kind === 'view') opts.view = JSON.parse(readFileSync(join(project, 'drafted', 'views', `${id}.json`), 'utf8'))
    const brand = loadBrand(project)
    let svg
    try {
        svg = await renderDiagram(doc, brand, { kind, id, ...opts })
    } catch (e) {
        console.error(`aia diagram: ${e.message}`)
        return 1
    }
    if (!out) process.stdout.write(svg)
    else writeFileSync(out, out.endsWith('.png') ? toPng(svg, brand) : svg)
    return 0
}
