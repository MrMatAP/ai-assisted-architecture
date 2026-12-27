// aia assemble [--project <dir>] [--out <file>] [--check] [--no-validate]
// Assemble docs/model/ into one CALM architecture and validate it with the pinned CALM CLI.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { stringify } from '../json.mjs'
import { paths, takeProject } from '../project.mjs'
import { adrPaths, assemble, checkReferences, loadFragments } from '../model.mjs'
import { fileForPath, validate } from '../calm.mjs'

export const usage = `aia assemble [--project <dir>] [--out <file>] [--check] [--no-validate]

  Assemble the fragments in docs/model/ into one CALM architecture, by default
  docs/architecture/calm/architecture.json, and validate it with the CALM CLI.

  --out <file>     write the architecture here instead
  --check          assemble and validate, but write nothing
  --no-validate    skip the CALM CLI`

/**
 * Assemble an instance's model. Returns the document, its text and every problem found; writes nothing.
 * @returns {{doc: object, text: string, problems: {file?: string, severity: string, message: string}[], files: Map<string,string>}}
 */
export function assembleProject(root, { validateWithCalm = true } = {}) {
    const fragments = loadFragments(root)
    const problems = [
        ...fragments.problems.map((p) => ({ ...p, severity: 'error' })),
        ...checkReferences(fragments).map((p) => ({ ...p, severity: 'error' }))
    ]
    const doc = assemble(fragments, adrPaths(root))
    const text = stringify(doc)
    if (validateWithCalm && fragments.header && !problems.length) {
        const dir = mkdtempSync(join(tmpdir(), 'aia-assemble-'))
        try {
            const file = join(dir, 'architecture.json')
            writeFileSync(file, text)
            for (const o of validate(file)) {
                problems.push({
                    file: fileForPath(o.path, fragments.files) ?? relative(root, paths(root).header),
                    severity: o.severity,
                    message: `${o.message} (${o.code} at ${o.path})`
                })
            }
        } finally {
            rmSync(dir, { recursive: true, force: true })
        }
    }
    return { doc, text, problems, files: fragments.files }
}

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    let out = paths(project).assembled
    let check = false
    let validateWithCalm = true
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--out') out = resolve(rest[++i])
        else if (rest[i] === '--check') check = true
        else if (rest[i] === '--no-validate') validateWithCalm = false
        else {
            console.error(`aia assemble: unknown option '${rest[i]}'\n\n${usage}`)
            return 2
        }
    }
    const { text, problems } = assembleProject(project, { validateWithCalm })
    for (const p of problems) {
        console.error(`${p.severity}: ${p.file ? `${p.file}: ` : ''}${p.message}`)
    }
    const errors = problems.filter((p) => p.severity === 'error').length
    if (errors) {
        console.error(`aia assemble: ${errors} error${errors === 1 ? '' : 's'}; nothing written`)
        return 1
    }
    if (!check) {
        const unchanged = existsSync(out) && readFileSync(out, 'utf8') === text
        if (!unchanged) {
            mkdirSync(dirname(out), { recursive: true })
            writeFileSync(out, text)
        }
        const shown = out.startsWith(project) ? relative(project, out) : out
        console.log(`${shown}${unchanged ? ' (unchanged)' : ''}`)
    }
    return 0
}
