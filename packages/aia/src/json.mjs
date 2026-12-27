// Canonical JSON for fragments and outputs (ADR-5): a fixed key order and a 2-space indent, so that the same model
// always yields the same bytes and diffs stay small.

const ORDER = [
    '$schema',
    'unique-id',
    'node-type',
    'relationship-type',
    'name',
    'description',
    'protocol',
    'source',
    'destination',
    'actor',
    'container',
    'node',
    'nodes',
    'interfaces',
    'relationship-unique-id',
    'sequence-number',
    'direction',
    'transitions',
    'details',
    'data-classification',
    'run-as',
    'controls',
    'metadata',
    'adrs',
    'relationships',
    'flows'
]
const RANK = new Map(ORDER.map((k, i) => [k, i]))

function rank(key) {
    return RANK.has(key) ? RANK.get(key) : ORDER.length
}

/** A deep copy of value with object keys in canonical order: known keys first, the rest alphabetically. */
export function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical)
    if (value === null || typeof value !== 'object') return value
    const keys = Object.keys(value).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : a > b ? 1 : 0))
    return Object.fromEntries(keys.map((k) => [k, canonical(value[k])]))
}

/** Canonical JSON text, ending in a newline. */
export function stringify(value) {
    return JSON.stringify(canonical(value), null, 2) + '\n'
}
