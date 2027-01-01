// The leak check (ADR-25): the names of an instance that must not appear in a public methodology issue.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { splitFrontMatter } from './frontmatter.mjs'
import { git } from './git.mjs'
import { derivedLabels } from './structure.mjs'

/** Lower case, with every run of separators and punctuation turned into one space. */
export const normalise = (s) =>
    String(s)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim()

function strings(value, path, add) {
    if (typeof value === 'string') add(value, path)
    else if (Array.isArray(value)) value.forEach((v) => strings(v, path, add))
    else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) strings(v, `${path}.${k}`, add)
}

/** The repository's name, from the origin remote. The local folder name is never published, so it is no term (#104). */
function repositoryNames(root) {
    const names = []
    const url = git(root, ['remote', 'get-url', 'origin'], { allowFail: true })?.trim()
    const m = url && /[/:]([^/:]+)\/([^/]+?)(?:\.git)?$/.exec(url)
    if (m) names.push(`${m[1]}/${m[2]}`, m[2])
    return names
}

/** Every term of the instance, with where it comes from. */
export function leakTerms(instance, { repository } = {}) {
    const terms = new Map()
    const add = (term, source) => {
        const n = normalise(term)
        if (n.length < 3 || terms.has(n)) return
        terms.set(n, { term, source })
    }
    const { doc, config, adrs, root, classification } = instance
    for (const n of doc.nodes ?? []) {
        add(n['unique-id'], `node id ${n['unique-id']}`)
        if (n.name) add(n.name, `name of node ${n['unique-id']}`)
        for (const i of n.interfaces ?? []) if (i['unique-id']) add(i['unique-id'], `interface of node ${n['unique-id']}`)
    }
    for (const r of doc.relationships ?? []) add(r['unique-id'], `relationship id ${r['unique-id']}`)
    for (const f of doc.flows ?? []) {
        add(f['unique-id'], `flow id ${f['unique-id']}`)
        if (f.name) add(f.name, `name of flow ${f['unique-id']}`)
    }
    if (doc['unique-id']) add(doc['unique-id'], 'architecture id')
    if (doc.name) add(doc.name, 'architecture name')
    for (const l of derivedLabels(doc, classification)) add(l.name, `label of ${l.id}`)
    strings(config?.roles ?? {}, 'aia.json roles', (v, p) => add(v, p))
    for (const d of Object.keys(config?.roles?.disciplines ?? {})) add(`discipline::${d}`, `label of discipline ${d}`)
    strings(config?.runtime_defaults ?? {}, 'aia.json runtime_defaults', (v, p) => add(v, p))
    for (const a of adrs ?? []) {
        const title = /^#\s+(.+)$/m.exec(splitFrontMatter(readFileSync(join(root, a.file), 'utf8')).body)?.[1]
        if (title) add(title, `title of ${a.data.id ?? a.file}`)
        for (const k of ['author', 'claimed_by']) if (typeof a.data[k] === 'string') add(a.data[k], `${k} of ${a.data.id ?? a.file}`)
        for (const c of a.data.contributors ?? []) strings(c, `contributor of ${a.data.id ?? a.file}`, (v, p) => add(v, p))
    }
    for (const r of repository ? [repository, repository.split('/').pop()] : repositoryNames(root)) add(r, 'repository name')
    return [...terms].map(([normalised, t]) => ({ ...t, normalised }))
}

/** Every match of a term in a draft, with its line. */
export function leakCheck(draft, terms) {
    const lines = draft.split('\n').map((l) => ` ${normalise(l)} `)
    const whole = ` ${normalise(draft)} `
    const matches = []
    for (const t of terms) {
        const needle = ` ${t.normalised} `
        if (!whole.includes(needle)) continue
        const at = lines.flatMap((l, i) => (l.includes(needle) ? [i + 1] : []))
        matches.push({ term: t.term, source: t.source, lines: at })
    }
    return matches.sort((a, b) => (a.lines[0] ?? 1e9) - (b.lines[0] ?? 1e9) || (a.term < b.term ? -1 : 1))
}
