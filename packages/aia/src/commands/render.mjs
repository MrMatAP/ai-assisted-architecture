// aia render [--project <dir>] [--out <dir>] [--version <x.y.z>]
// Render every output from the sources into one folder (ADR-8). Pure: no network. Without --version the outputs are
// a preview, stamped <major>.<minor>.dev0 and marked PREVIEW (ADR-23).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { takeProject } from '../project.mjs'
import { loadInstance } from '../verify/checks.mjs'
import { loadBrand } from '../render/brand.mjs'
import { renderSite } from '../render/site.mjs'

export const usage = `aia render [--project <dir>] [--out <dir>] [--version <x.y.z>] [--no-validate]

  Render index.md, the Arc42 sections, the engineering specs, the diagrams and the assembled model into --out
  (default docs/architecture). Without --version the outputs are a preview: <major>.<minor>.dev0, marked PREVIEW.`

// The folders render owns inside --out; files there that it no longer produces are removed.
const OWNED = ['index.md', 'arc42', 'specs', 'diagrams', 'calm']

function walk(dir, base = dir) {
    if (!existsSync(dir)) return []
    if (statSync(dir).isFile()) return [relative(base, dir)]
    return readdirSync(dir).flatMap((f) => walk(join(dir, f), base))
}

/** Render an instance into a folder; returns what changed. */
export async function renderProject(root, { out, version, validateWithCalm = false } = {}) {
    const instance = loadInstance(root, { validateWithCalm })
    const errors = instance.assembled.problems.filter((p) => p.severity === 'error')
    if (errors.length) return { errors, warnings: [], written: [], removed: [] }
    const preview = !version
    const mm = /^(\d+)\.(\d+)$/.exec(String(instance.config?.version ?? ''))
    if (preview && !mm) return { errors: [{ message: "aia.json has no major.minor 'version'" }], warnings: [], written: [], removed: [] }
    const v = version ?? `${mm[1]}.${mm[2]}.dev0`
    const dir = isAbsolute(out) ? out : resolve(root, out)
    const { files, warnings } = await renderSite(instance, { version: v, preview, out: dir, brand: loadBrand(root) })
    const written = []
    for (const [path, content] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
        const file = join(dir, path)
        const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content)
        if (existsSync(file) && readFileSync(file).equals(bytes)) continue
        mkdirSync(dirname(file), { recursive: true })
        writeFileSync(file, bytes)
        written.push(path)
    }
    const removed = []
    for (const top of OWNED) {
        for (const rel of walk(join(dir, top), dir).map((p) => p.split('\\').join('/'))) {
            if (files.has(rel)) continue
            rmSync(join(dir, rel))
            removed.push(rel)
        }
    }
    return { errors: [], warnings, written, removed, version: v, preview, files }
}

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const { project, rest } = takeProject(args)
    let out = 'docs/architecture'
    let version = null
    let validateWithCalm = true
    for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '--out') out = rest[++i]
        else if (rest[i] === '--version') version = rest[++i]?.replace(/^v/, '')
        else if (rest[i] === '--no-validate') validateWithCalm = false
        else {
            console.error(`aia render: unknown argument '${rest[i]}'\n\n${usage}`)
            return 2
        }
    }
    if (version && !/^\d+\.\d+\.\d+$/.test(version)) {
        console.error(`aia render: --version must be x.y.z, not '${version}'`)
        return 2
    }
    const r = await renderProject(project, { out, version, validateWithCalm })
    for (const e of r.errors) console.error(`error: ${e.file ? `${e.file}: ` : ''}${e.message}`)
    if (r.errors.length) {
        console.error(`aia render: ${r.errors.length} error${r.errors.length === 1 ? '' : 's'}; nothing written`)
        return 1
    }
    for (const w of r.warnings) console.error(`warning: ${w}`)
    console.log(`aia render: ${r.preview ? 'preview ' : ''}v${r.version} into ${out}: ${r.written.length} written, ${r.removed.length} removed, ${r.files.size - r.written.length} unchanged`)
    return 0
}
