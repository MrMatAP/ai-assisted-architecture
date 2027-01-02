// Contract Proposals and Contract Realizations (ADR-161): the document a relationship names in
// metadata.specification lives in drafted/contracts/; metadata.realization is where engineering published it.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parse } from 'yaml'

export const CONTRACTS = 'drafted/contracts'
const FORMATS = { '.openapi.yaml': 'openapi', '.asyncapi.yaml': 'asyncapi' }

/** The format a proposal's file name declares, or null. */
export const formatOf = (path) => Object.entries(FORMATS).find(([ext]) => path.endsWith(ext))?.[1] ?? null

/** Why a metadata.specification value is not a proposal in this instance, or null when it is. */
export function specificationProblem(root, spec) {
    if (typeof spec !== 'string' || !spec) return 'is not a path'
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(spec)) return 'is a URL; a realization belongs in metadata.realization'
    const path = spec.replace(/^\.\//, '')
    if (!path.startsWith(`${CONTRACTS}/`)) return `is not under ${CONTRACTS}/`
    if (!existsSync(join(root, path))) return 'names a file that does not exist'
    return null
}

/** Every file under drafted/contracts/, as repository paths. */
export function proposalFiles(root) {
    const dir = join(root, CONTRACTS)
    if (!existsSync(dir)) return []
    const out = []
    const walk = (d) => {
        for (const e of readdirSync(d).sort()) {
            const p = join(d, e)
            if (statSync(p).isDirectory()) walk(p)
            else out.push(relative(root, p).split('\\').join('/'))
        }
    }
    walk(dir)
    return out
}

/** Why a proposal's content does not match its file name, or null. */
export function proposalProblem(root, path) {
    const format = formatOf(path)
    if (!format) return 'is neither .openapi.yaml nor .asyncapi.yaml'
    let data
    try {
        data = parse(readFileSync(join(root, path), 'utf8'))
    } catch (e) {
        return `does not parse as YAML: ${String(e.message).split('\n')[0]}`
    }
    if (!data || typeof data !== 'object' || !(format in data)) return `has no top-level '${format}' key`
    return null
}

/** The contracts of a set of relationships: one row per specification, with the relationships that name it. */
export function contractRows(relationships) {
    const bySpec = new Map()
    for (const r of relationships) {
        const spec = r.metadata?.specification
        if (typeof spec !== 'string' || !spec) continue
        const row = bySpec.get(spec) ?? { spec, relationships: [], realization: null }
        row.relationships.push(r['unique-id'])
        row.realization ??= r.metadata?.realization ?? null
        bySpec.set(spec, row)
    }
    return [...bySpec.values()].sort((a, b) => a.spec.localeCompare(b.spec))
}

/** The provider of a proposal: the folder under drafted/contracts/, or null for a reference outside it. */
export function providerOf(spec) {
    const path = spec.replace(/^\.\//, '')
    if (!path.startsWith(`${CONTRACTS}/`)) return null
    const parts = path.slice(CONTRACTS.length + 1).split('/')
    return parts.length > 1 ? parts[0] : null
}
