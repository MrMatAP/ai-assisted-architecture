// Proposed labels (ADR-10): a taxonomy label for an element that is not in the model yet, in the brand's "proposed"
// colour, with the description the build's sync recognises when it adopts the label.
import { PROPOSED } from './sync/sync.mjs'

const KINDS = ['component', 'flow', 'external', 'actor']

/** The proposed label for "<kind>::<slug>", or an error. */
export function proposedLabel(name, colours = {}) {
    const m = /^([a-z]+)::([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(name ?? '')
    if (!m || !KINDS.includes(m[1])) return { error: `'${name}' is not <${KINDS.join('|')}>::<kebab-case slug>` }
    if (name.length > 50) return { error: `'${name}' is longer than 50 characters (ADR-10)` }
    return { label: { name, color: colours.proposed ?? 'fbca04', description: PROPOSED } }
}

/** Create the label unless a label of that name exists; returns what happened. */
export function propose(gh, label) {
    const have = gh.listLabels().find((l) => l.name.toLowerCase() === label.name.toLowerCase())
    if (have) return `${label.name} exists${have.description === PROPOSED ? ' (proposed)' : ''}; unchanged`
    gh.createLabel(label)
    return `created ${label.name}`
}
