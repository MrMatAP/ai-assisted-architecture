// aia:challenged kept current on issue events (ADR-98, amending ADR-76): the label is on an engineering spec issue
// while an open challenge names it. The build's sync stays the reconciliation (sync.mjs).
import { CHALLENGE, CHALLENGED, challengeTargets, openChallenges } from './sync/sync.mjs'

/**
 * Add or remove aia:challenged on the spec issues a challenge names, now or before an edit.
 * @param {object} gh a client with listIssues, getIssue, addLabels and removeLabel (sync/github.mjs)
 * @param {string[]} bodies the challenge's body now and, after an edit, before it
 * @returns {string[]} what changed
 */
export function updateChallenged(gh, bodies) {
    const targets = [...new Set(bodies.flatMap(challengeTargets))].sort((a, b) => a - b)
    if (!targets.length) return []
    const open = openChallenges(gh.listIssues(CHALLENGE).map((i) => ({ number: i.number, state: i.state, body: i.body })))
    const log = []
    for (const n of targets) {
        const i = gh.getIssue(n)
        if (!i || !i.labels.includes('eng-spec')) continue
        const want = open.has(n)
        const has = i.labels.includes(CHALLENGED)
        if (want && !has) {
            gh.addLabels(n, [CHALLENGED])
            log.push(`#${n}: labelled ${CHALLENGED}`)
        } else if (!want && has) {
            gh.removeLabel(n, CHALLENGED)
            log.push(`#${n}: removed ${CHALLENGED}`)
        }
    }
    return log
}
