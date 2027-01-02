// aia:challenged kept current on issue events (ADR-98, amending ADR-76): the label is on an engineering spec issue
// while an open challenge names it. The build's sync stays the reconciliation (sync.mjs).
import { CHALLENGE, CHALLENGED, challengeTargets, openChallenges } from './sync/sync.mjs'

/**
 * Add or remove aia:challenged on the spec issues a challenge names, now or before an edit.
 * @param {object} gh a client with listIssues, getIssue, addLabels and removeLabel (platform/github.mjs)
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

/**
 * The challenge issue `aia challenge` opens (#121): the headings of the challenge issue form, one `Challenges: #n` line
 * per spec issue, and the form's labels. Refuses a spec issue that is not an open eng-spec issue.
 * @returns {{issue?: {title: string, body: string, labels: string[]}, refusals: string[]}}
 */
export function challengeIssue(gh, { specs, title, why }) {
    const refusals = []
    for (const n of specs) {
        const i = gh.getIssue(n)
        if (!i) refusals.push(`#${n} does not exist`)
        else if (!i.labels.includes('eng-spec')) refusals.push(`#${n} is not an engineering spec issue (eng-spec)`)
        else if (i.state !== 'open') refusals.push(`#${n} is closed`)
    }
    if (!title?.trim()) refusals.push('a title is needed')
    if (!why?.trim()) refusals.push('say why: what is unclear, contradictory or wrong, and what you propose')
    if (refusals.length) return { refusals }
    const body = ['### Spec issue', '', ...specs.map((n) => `Challenges: #${n}`), '', '### Why', '', why.trim(), ''].join('\n')
    return { issue: { title: title.trim(), body, labels: [CHALLENGE, 'needs-triage'] }, refusals }
}
