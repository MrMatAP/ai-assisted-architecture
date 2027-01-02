// Contract Proposals and Contract Realizations (ADR-161, ADR-165): the document a relationship names in
// metadata.specification lives in drafted/contracts/; metadata.realization is where the contract is published. A
// relationship with an external end may carry a realization alone: the external system owns its contract.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parse } from 'yaml'

export const CONTRACTS = 'drafted/contracts'
const FORMATS = { '.openapi.yaml': 'openapi', '.asyncapi.yaml': 'asyncapi', '.md': 'prose' }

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
    if (!format) return 'is neither .openapi.yaml, .asyncapi.yaml nor .md'
    // A prose contract has no key to check; it only has to say something.
    if (format === 'prose') return readFileSync(join(root, path), 'utf8').trim() ? null : 'is empty'
    let data
    try {
        data = parse(readFileSync(join(root, path), 'utf8'))
    } catch (e) {
        return `does not parse as YAML: ${String(e.message).split('\n')[0]}`
    }
    if (!data || typeof data !== 'object' || !(format in data)) return `has no top-level '${format}' key`
    return null
}

/** The external end of a relationship, or null: the owner of its contract when the instance proposes none. */
export function externalEnd(rel, classification) {
    const c = rel['relationship-type']?.connects
    const ends = c ? [c.source?.node, c.destination?.node] : []
    return ends.find((n) => n && classification.kind.get(n) === 'external') ?? null
}

/** Whether a relationship's contract is given: a specification, or a realization alone at an external end (ADR-165). */
export const hasContract = (rel, classification) =>
    Boolean(rel.metadata?.specification) || Boolean(rel.metadata?.realization && externalEnd(rel, classification))

/**
 * The contracts of a set of relationships: one row per specification, and one per realization that an external end
 * publishes without a proposal, each with the relationships that name it.
 */
export function contractRows(relationships, classification) {
    const rows = new Map()
    for (const r of relationships) {
        const spec = r.metadata?.specification
        const realization = r.metadata?.realization ?? null
        const external = classification ? externalEnd(r, classification) : null
        let key
        if (typeof spec === 'string' && spec) key = `spec:${spec}`
        else if (realization && external) key = `real:${realization}`
        else continue
        const row = rows.get(key) ?? { spec: key.startsWith('spec:') ? spec : null, provider: key.startsWith('real:') ? external : null, relationships: [], realization: null }
        row.relationships.push(r['unique-id'])
        row.realization ??= realization
        rows.set(key, row)
    }
    return [...rows.values()].sort((a, b) => (a.spec ?? a.realization).localeCompare(b.spec ?? b.realization))
}

/** The provider of a proposal: the folder under drafted/contracts/, or null for a reference outside it. */
export function providerOf(spec) {
    const path = spec.replace(/^\.\//, '')
    if (!path.startsWith(`${CONTRACTS}/`)) return null
    const parts = path.slice(CONTRACTS.length + 1).split('/')
    return parts.length > 1 ? parts[0] : null
}
