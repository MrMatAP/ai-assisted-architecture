// Load the model fragments of an instance and assemble them into one CALM architecture (ADR-5).
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { paths, SCHEMA } from './project.mjs'

export const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/
const KINDS = ['nodes', 'relationships', 'flows']
const HEADER_KEYS = new Set(['$schema', 'unique-id', 'name', 'description', 'metadata', 'controls'])

/** The node ids a relationship refers to, with the JSON path of each reference. */
export function relationshipRefs(rel) {
    const t = rel['relationship-type'] ?? {}
    const refs = []
    if (t.connects) {
        refs.push([t.connects.source?.node, 'connects/source/node'])
        refs.push([t.connects.destination?.node, 'connects/destination/node'])
    }
    if (t.interacts) {
        refs.push([t.interacts.actor, 'interacts/actor'])
        for (const n of t.interacts.nodes ?? []) refs.push([n, 'interacts/nodes'])
    }
    for (const kind of ['composed-of', 'deployed-in']) {
        if (t[kind]) {
            refs.push([t[kind].container, `${kind}/container`])
            for (const n of t[kind].nodes ?? []) refs.push([n, `${kind}/nodes`])
        }
    }
    return refs
}

function readJson(file, problems, root) {
    try {
        return JSON.parse(readFileSync(file, 'utf8'))
    } catch (e) {
        problems.push({ file: relative(root, file), message: `not valid JSON: ${e.message}` })
        return null
    }
}

/**
 * Read the header and every fragment.
 * @returns {{header: object|null, nodes: object[], relationships: object[], flows: object[], files: Map<string,string>, problems: {file: string, message: string}[]}}
 */
export function loadFragments(root) {
    const p = paths(root)
    const problems = []
    const files = new Map() // unique-id -> fragment file, relative to the root
    const result = { header: null, nodes: [], relationships: [], flows: [], files, problems }

    if (!existsSync(p.header)) {
        problems.push({ file: relative(p.root, p.header), message: 'the model header is missing' })
    } else {
        const header = readJson(p.header, problems, p.root)
        if (header) {
            for (const key of Object.keys(header)) {
                if (!HEADER_KEYS.has(key)) {
                    problems.push({
                        file: relative(p.root, p.header),
                        message: `the header may hold only ${[...HEADER_KEYS].join(', ')}; '${key}' belongs in a fragment`
                    })
                }
            }
            result.header = header
        }
    }

    for (const kind of KINDS) {
        const dir = p[kind]
        if (!existsSync(dir)) continue
        for (const name of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
            const file = join(dir, name)
            const rel = relative(p.root, file)
            const fragment = readJson(file, problems, p.root)
            if (!fragment) continue
            const id = fragment['unique-id']
            if (typeof id !== 'string') {
                problems.push({ file: rel, message: 'the fragment has no unique-id' })
                continue
            }
            if (basename(name, '.json') !== id) {
                problems.push({ file: rel, naming: true, id, message: `the file name must match the unique-id '${id}'` })
            }
            if (!KEBAB.test(id)) {
                problems.push({ file: rel, naming: true, id, message: `the unique-id '${id}' is not kebab-case` })
            }
            if (files.has(id)) {
                problems.push({ file: rel, message: `the unique-id '${id}' is already used by ${files.get(id)}` })
                continue
            }
            files.set(id, rel)
            result[kind].push(fragment)
        }
    }
    return result
}

/** Check references between fragments. Problems name the file of the fragment that holds the reference. */
export function checkReferences({ nodes, relationships, flows, files }) {
    const problems = []
    const nodeIds = new Set(nodes.map((n) => n['unique-id']))
    const relIds = new Set(relationships.map((r) => r['unique-id']))
    for (const rel of relationships) {
        for (const [ref, at] of relationshipRefs(rel)) {
            if (!nodeIds.has(ref)) {
                problems.push({
                    file: files.get(rel['unique-id']),
                    message: `${at} refers to '${ref}', which is not a node`
                })
            }
        }
    }
    for (const flow of flows) {
        const seen = new Set()
        for (const t of flow.transitions ?? []) {
            if (!relIds.has(t['relationship-unique-id'])) {
                problems.push({
                    file: files.get(flow['unique-id']),
                    message: `transition ${t['sequence-number']} refers to '${t['relationship-unique-id']}', which is not a relationship`
                })
            }
            if (seen.has(t['sequence-number'])) {
                problems.push({
                    file: files.get(flow['unique-id']),
                    message: `sequence-number ${t['sequence-number']} is used twice`
                })
            }
            seen.add(t['sequence-number'])
        }
    }
    return problems
}

/** The accepted ADRs, as paths relative to the instance root, for CALM's adrs list. */
export function adrPaths(root) {
    const dir = paths(root).adr
    if (!existsSync(dir)) return []
    return readdirSync(dir)
        .filter((f) => /^\d{4}-.+\.md$/.test(f))
        .sort()
        .map((f) => `drafted/adr/${f}`)
}

const byId = (a, b) => (a['unique-id'] < b['unique-id'] ? -1 : a['unique-id'] > b['unique-id'] ? 1 : 0)

/** Assemble the CALM architecture document from loaded fragments. */
export function assemble({ header, nodes, relationships, flows }, adrs = []) {
    const doc = { $schema: SCHEMA, ...header }
    doc.nodes = [...nodes].sort(byId)
    doc.relationships = [...relationships].sort(byId)
    if (flows.length) {
        doc.flows = [...flows].sort(byId).map((f) => ({
            ...f,
            transitions: [...(f.transitions ?? [])].sort((a, b) => a['sequence-number'] - b['sequence-number'])
        }))
    }
    if (adrs.length) doc.adrs = adrs
    return doc
}
