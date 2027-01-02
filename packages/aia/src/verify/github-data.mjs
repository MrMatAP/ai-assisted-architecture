// Fetch, once, the platform data the platform checks need, through the platform client (#111). Returns null with a
// notice when there is no token, so verify skips those checks instead of failing.
import { derivedLabels } from '../structure.mjs'
import { CHALLENGE, openChallenges, specEdited } from '../sync/sync.mjs'
import { namedLogins, referencedIssues } from './github-checks.mjs'
import { closedIssues } from '../unclaim.mjs'
import { github } from '../platform/github.mjs'

export const hasToken = (env = process.env) => github('x/y', { env }).hasToken()

/**
 * Who has approved: the latest statement per person across reviews and comments (ADR-74). An approving review, or a
 * comment whose first line starts with `**Approved**`, approves; a `**Withdrawn**` comment, a CHANGES_REQUESTED or a
 * DISMISSED review withdraws. A statement that has `**On behalf of:** <name>` (first line of a review, next line of a
 * comment) counts for that person and never also for the facilitator who posted it (ADR-11), but only when it names a
 * roster entry without a GitHub login and its poster has write access to the repository (#120). Any other on-behalf
 * statement neither approves nor withdraws, and is returned under `ignored` with the reason.
 * @param {object[]} reviews { by, state, at, body } (platform/github.mjs)
 * @param {object[]} comments { by, at, body }
 * @param {{relayable?: string[], writers?: string[], logins?: string[]}} who
 *   relayable: the names of roster entries without a login; writers: posters with write access; logins: logins the
 *   instance names, to say why a statement naming one is ignored
 * @returns {{approvals: string[], approvedBy: {name: string, by: string, via: 'review'|'comment'}[],
 *            ignored: {name: string, by: string, via: 'review'|'comment', reason: string}[]}}
 */
export function approvalStatements(reviews, comments, { relayable = [], writers = [], logins = [] } = {}) {
    const BEHALF = /^\*\*On behalf of:\*\*\s*([^(,\n]+)/
    const statements = []
    for (const r of reviews) {
        if (!r.by || !['approved', 'changes_requested', 'dismissed'].includes(r.state)) continue
        statements.push({ at: r.at ?? '', by: r.by, via: 'review', approve: r.state === 'approved', behalf: BEHALF.exec(r.body ?? '')?.[1]?.trim() })
    }
    for (const c of comments) {
        if (!c.by) continue
        const [first = '', ...rest] = (c.body ?? '').trim().split('\n')
        const approve = /^\*\*Approved\*\*/i.test(first)
        if (!approve && !/^\*\*Withdrawn\*\*/i.test(first)) continue
        statements.push({ at: c.at ?? '', by: c.by, via: 'comment', approve, behalf: BEHALF.exec(rest.find((l) => BEHALF.test(l)) ?? '')?.[1]?.trim() })
    }
    statements.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
    const lower = (list) => new Set(list.map((x) => x.toLowerCase()))
    const [names, write, known] = [new Map(relayable.map((n) => [n.toLowerCase(), n])), lower(writers), lower(logins)]
    const ignored = []
    const latest = new Map()
    for (const s of statements) {
        if (!s.behalf) {
            latest.set(s.by, s)
            continue
        }
        const name = names.get(s.behalf.toLowerCase())
        const reason = !name
            ? known.has(s.behalf.toLowerCase())
                ? `'${s.behalf}' has a GitHub login and states their own approval`
                : `'${s.behalf}' is not a roster entry without a GitHub login`
            : !write.has(s.by.toLowerCase())
              ? `@${s.by} has no write access to the repository, so may not state an approval on someone's behalf`
              : null
        if (reason) ignored.push({ name: s.behalf, by: s.by, via: s.via, reason })
        else latest.set(name, s)
    }
    const approved = [...latest].filter(([, s]) => s.approve).sort(([a], [b]) => (a < b ? -1 : 1))
    return { approvals: approved.map(([name]) => name), approvedBy: approved.map(([name, s]) => ({ name, by: s.by, via: s.via, at: s.at })), ignored }
}

/** Who may be named on behalf, and which posters of on-behalf statements have write access (#120). */
function onBehalfContext(instance, platform, reviews, comments) {
    const relayable = []
    for (const list of Object.values(instance.config?.roles?.disciplines ?? {})) for (const e of list ?? []) if (e && typeof e === 'object' && e.name && !e.login) relayable.push(e.name)
    const posters = new Set([...reviews, ...comments].filter((x) => x.by && /\*\*On behalf of:\*\*/.test(x.body ?? '')).map((x) => x.by))
    const writers = [...posters].filter((login) => platform.writeAccess(login))
    return { relayable, writers, logins: [...namedLogins(instance).keys()] }
}

const attempt = (f, fallback) => {
    try {
        return f()
    } catch {
        return fallback
    }
}

/**
 * @param {{repo?: string, pr?: number|string|null, readiness?: string[], env?: object, platform?: object}} options
 *   platform: the platform client; default the GitHub client of repo
 */
export function fetchGitHubData(instance, { repo, pr = null, readiness = [], env = process.env, platform = null } = {}) {
    if (!repo) return { data: null, notice: 'GitHub checks skipped: no repository (pass --repo, set GITHUB_REPOSITORY or add a GitHub origin remote)' }
    const p = platform ?? github(repo, { env })
    if (!p.hasToken()) return { data: null, notice: 'GitHub checks skipped: no GitHub token (GH_TOKEN, GITHUB_TOKEN or gh auth login)' }
    const users = {}
    // Only a definite "does not exist" marks a login unknown; any other failure leaves it unchecked.
    for (const login of namedLogins(instance).keys()) {
        const exists = p.userExists(login)
        if (exists !== null) users[login] = exists
    }
    const issues = {}
    for (const n of referencedIssues(instance)) {
        const i = p.findIssue(n)
        if (i) issues[n] = { state: i.state, state_reason: i.stateReason, labels: i.labels }
    }
    const labels = attempt(() => p.listLabels(), []).map(({ name, description, createdAt }) => ({ name, description, createdAt }))
    const openIssuesByLabel = {}
    const labelOf = new Map(derivedLabels(instance.doc, instance.classification).map((l) => [l.id, l.name]))
    for (const id of readiness) {
        const label = labelOf.get(id)
        if (!label) continue
        openIssuesByLabel[label] = attempt(() => p.listIssues(label, 'open'), []).map((i) => ({ number: i.number, labels: i.labels }))
    }
    // The engineering spec issues, whether each was edited by hand, and the open challenges that name them (ADR-76).
    const challenges = openChallenges(attempt(() => p.listIssues(CHALLENGE, 'open'), []).map((i) => ({ number: i.number, state: i.state, body: i.body })))
    const engSpecs = attempt(() => p.listIssues('eng-spec', 'open'), []).flatMap((i) => {
        const key = /<!-- aia:eng-spec id=(\S+) /.exec(i.body ?? '')?.[1]
        return key ? [{ number: i.number, key, edited: Boolean(specEdited(i.body)), challenges: challenges.get(i.number) ?? [] }] : []
    })
    let pullRequest = null
    if (pr) {
        const reviews = attempt(() => p.reviews(pr), [])
        const comments = attempt(() => p.listComments(pr), [])
        const change = attempt(() => p.changeRequest(pr), null)
        // How many commits of the base the head lacks: a checkout of the merge ref always contains the base (#150).
        const behindBy = change?.base && change?.headSha ? p.behindBy(change.base, change.headSha) : null
        pullRequest = { number: Number(pr), author: change?.author ?? null, base: change?.base ?? null, behindBy, closes: closedIssues(change?.body ?? ''), ...approvalStatements(reviews, comments, onBehalfContext(instance, p, reviews, comments)) }
    }
    return { data: { users, issues, labels, openIssuesByLabel, engSpecs, pullRequest, requiredChecks: p.requiredChecks('main'), now: new Date().toISOString() }, notice: null }
}
