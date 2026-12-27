// What the model's nodes are, in the methodology's terms (ADR-10): components, their internal nodes, external systems
// and actors.
import { relationshipRefs } from './model.mjs'

export function slug(name) {
    return String(name)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

/**
 * Classify the nodes of an assembled model.
 * A component is a `system` node that is not marked external and either contains nodes (`composed-of`) or has a
 * component spec source. An external system is a node marked `metadata.external`, or a `system` node that neither
 * contains nor belongs to anything. Every other node except actors is internal and must belong to a component.
 */
export function classify(doc, componentSpecs = new Set()) {
    const nodes = doc.nodes ?? []
    const containers = new Map() // container id -> member ids
    const memberOf = new Map() // node id -> container ids
    for (const rel of doc.relationships ?? []) {
        const c = rel['relationship-type']?.['composed-of']
        if (!c) continue
        containers.set(c.container, [...(containers.get(c.container) ?? []), ...(c.nodes ?? [])])
        for (const n of c.nodes ?? []) memberOf.set(n, [...(memberOf.get(n) ?? []), c.container])
    }
    const kind = new Map()
    for (const n of nodes) {
        const id = n['unique-id']
        if (n['node-type'] === 'actor') kind.set(id, 'actor')
        else if (n.metadata?.external === true) kind.set(id, 'external')
        else if (n['node-type'] === 'system' && (containers.has(id) || componentSpecs.has(id))) kind.set(id, 'component')
        else if (n['node-type'] === 'system' && !memberOf.has(id)) kind.set(id, 'external')
        else kind.set(id, 'internal')
    }
    const componentOf = new Map()
    for (const [id, k] of kind) {
        if (k !== 'internal') continue
        const comps = (memberOf.get(id) ?? []).filter((c) => kind.get(c) === 'component')
        componentOf.set(id, comps)
    }
    return { kind, containers, memberOf, componentOf }
}

/** The labels the build derives from the model (ADR-10), with the element each belongs to. */
export function derivedLabels(doc, classification) {
    const labels = []
    const byId = new Map((doc.nodes ?? []).map((n) => [n['unique-id'], n]))
    for (const [id, k] of classification.kind) {
        const prefix = { component: 'component', external: 'external', actor: 'actor' }[k]
        if (prefix) labels.push({ name: `${prefix}::${slug(byId.get(id).name ?? id)}`, id })
    }
    for (const f of doc.flows ?? []) labels.push({ name: `flow::${slug(f.name ?? f['unique-id'])}`, id: f['unique-id'] })
    return labels
}

/** Relationships that cross a component's boundary: one end inside it, the other outside. */
export function boundaryRelationships(doc, classification, componentId) {
    const inside = new Set([componentId, ...(classification.containers.get(componentId) ?? [])])
    return (doc.relationships ?? []).filter((rel) => {
        const t = rel['relationship-type'] ?? {}
        if (!t.connects && !t.interacts) return false
        const ends = relationshipRefs(rel).map(([n]) => n)
        return ends.some((n) => inside.has(n)) && ends.some((n) => !inside.has(n))
    })
}
