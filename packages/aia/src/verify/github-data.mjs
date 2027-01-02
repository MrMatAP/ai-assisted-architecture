// Fetch, once, the GitHub data the GitHub checks need, through the gh CLI. Returns null with a notice when there is
// no token, so verify skips those checks instead of failing.
import { spawnSync } from 'node:child_process'
import { derivedLabels } from '../structure.mjs'
import { CHALLENGE, openChallenges, specEdited } from '../sync/sync.mjs'
import { namedLogins, referencedIssues } from './github-checks.mjs'
import { closedIssues } from '../unclaim.mjs'

function gh(args, env = process.env) {
    const r = spawnSync('gh', args, { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    return { ok: r.status === 0, out: r.stdout ?? '', err: r.stderr ?? '' }
}
const json = (r) => (r.ok && r.out.trim() ? JSON.parse(r.out) : null)

export function hasToken(env = process.env) {
    if (env.GH_TOKEN || env.GITHUB_TOKEN) return true
    return gh(['auth', 'status'], env).ok
}

/**
 * Who has approved: the latest statement per person across reviews and comments (ADR-74). An approving review, or a
 * comment whose first line starts with `**Approved**`, approves; a `**Withdrawn**` comment, a CHANGES_REQUESTED or a
 * DISMISSED review withdraws. A statement that has `**On behalf of:** <name>` (first line of a review, next line of a
 * comment) counts for that person and never also for the facilitator who posted it (ADR-11), but only when it names a
 * roster entry without a GitHub login and its poster has write access to the repository (#120). Any other on-behalf
 * statement neither approves nor withdraws, and is returned under `ignored` with the reason.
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
        if (!r.user || !['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) continue
        statements.push({ at: r.submitted_at ?? '', by: r.user.login, via: 'review', approve: r.state === 'APPROVED', behalf: BEHALF.exec(r.body ?? '')?.[1]?.trim() })
    }
    for (const c of comments) {
        if (!c.user) continue
        const [first = '', ...rest] = (c.body ?? '').trim().split('\n')
        const approve = /^\*\*Approved\*\*/i.test(first)
        if (!approve && !/^\*\*Withdrawn\*\*/i.test(first)) continue
        statements.push({ at: c.created_at ?? '', by: c.user.login, via: 'comment', approve, behalf: BEHALF.exec(rest.find((l) => BEHALF.test(l)) ?? '')?.[1]?.trim() })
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

/**
 * The status checks main requires, from its rulesets and from classic branch protection, or null when neither can be
 * read (ADR-120).
 */
function requiredChecks(repo) {
    const rules = json(gh(['api', `repos/${repo}/rules/branches/main`]))
    const branch = json(gh(['api', `repos/${repo}/branches/main`]))
    if (!Array.isArray(rules) && !branch) return null
    const fromRules = (rules ?? []).filter((r) => r.type === 'required_status_checks').flatMap((r) => (r.parameters?.required_status_checks ?? []).map((c) => c.context))
    const fromProtection = branch?.protection?.required_status_checks?.contexts ?? []
    return [...new Set([...fromRules, ...fromProtection])]
}

/** Who may be named on behalf, and which posters of on-behalf statements have write access (#120). */
function onBehalfContext(instance, repo, reviews, comments) {
    const relayable = []
    for (const list of Object.values(instance.config?.roles?.disciplines ?? {})) for (const e of list ?? []) if (e && typeof e === 'object' && e.name && !e.login) relayable.push(e.name)
    const posters = new Set([...reviews, ...comments].filter((x) => x.user && /\*\*On behalf of:\*\*/.test(x.body ?? '')).map((x) => x.user.login))
    const writers = [...posters].filter((login) => {
        const p = json(gh(['api', `repos/${repo}/collaborators/${login}/permission`]))
        return ['admin', 'maintain', 'write'].includes(p?.role_name) || ['admin', 'write'].includes(p?.permission)
    })
    return { relayable, writers, logins: [...namedLogins(instance).keys()] }
}

export function fetchGitHubData(instance, { repo, pr = null, readiness = [], env = process.env } = {}) {
    if (!repo) return { data: null, notice: 'GitHub checks skipped: no repository (pass --repo, set GITHUB_REPOSITORY or add a GitHub origin remote)' }
    if (!hasToken(env)) return { data: null, notice: 'GitHub checks skipped: no GitHub token (GH_TOKEN, GITHUB_TOKEN or gh auth login)' }
    const [owner, name] = repo.split('/')
    const users = {}
    // Only a 404 means the login does not exist; any other failure leaves it unknown, and unchecked.
    for (const login of namedLogins(instance).keys()) {
        const r = gh(['api', `users/${login}`, '--silent'])
        if (r.ok) users[login] = true
        else if (/HTTP 404|Not Found/i.test(r.err)) users[login] = false
    }
    const issues = {}
    for (const n of referencedIssues(instance)) {
        const i = json(gh(['api', `repos/${repo}/issues/${n}`]))
        if (i) issues[n] = { state: i.state, state_reason: i.state_reason ?? null, labels: i.labels.map((l) => l.name) }
    }
    const labels = []
    let after = null
    do {
        const q = `query($o:String!,$n:String!,$a:String){repository(owner:$o,name:$n){labels(first:100,after:$a){pageInfo{hasNextPage endCursor} nodes{name description createdAt}}}}`
        const r = json(gh(['api', 'graphql', '-f', `query=${q}`, '-f', `o=${owner}`, '-f', `n=${name}`, ...(after ? ['-f', `a=${after}`] : [])]))
        const page = r?.data?.repository?.labels
        if (!page) break
        labels.push(...page.nodes.map((l) => ({ name: l.name, description: l.description ?? '', createdAt: l.createdAt })))
        after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
    } while (after)
    const openIssuesByLabel = {}
    const labelOf = new Map(derivedLabels(instance.doc, instance.classification).map((l) => [l.id, l.name]))
    for (const id of readiness) {
        const label = labelOf.get(id)
        if (!label) continue
        const list = json(gh(['api', `repos/${repo}/issues?labels=${encodeURIComponent(label)}&state=open&per_page=100`, '--paginate', '--slurp'])) ?? []
        openIssuesByLabel[label] = list.flat().filter((i) => !i.pull_request).map((i) => ({ number: i.number, labels: i.labels.map((l) => l.name) }))
    }
    // The engineering spec issues, whether each was edited by hand, and the open challenges that name them (ADR-76).
    const listIssues = (label, state) => (json(gh(['api', `repos/${repo}/issues?labels=${encodeURIComponent(label)}&state=${state}&per_page=100`, '--paginate', '--slurp'])) ?? []).flat().filter((i) => !i.pull_request)
    const challenges = openChallenges(listIssues(CHALLENGE, 'open').map((i) => ({ number: i.number, state: i.state, body: i.body ?? '' })))
    const engSpecs = listIssues('eng-spec', 'open').flatMap((i) => {
        const key = /<!-- aia:eng-spec id=(\S+) /.exec(i.body ?? '')?.[1]
        return key ? [{ number: i.number, key, edited: Boolean(specEdited(i.body)), challenges: challenges.get(i.number) ?? [] }] : []
    })
    let pullRequest = null
    if (pr) {
        const reviews = (json(gh(['api', `repos/${repo}/pulls/${pr}/reviews?per_page=100`, '--paginate', '--slurp'])) ?? []).flat()
        const comments = (json(gh(['api', `repos/${repo}/issues/${pr}/comments?per_page=100`, '--paginate', '--slurp'])) ?? []).flat()
        const pull = json(gh(['api', `repos/${repo}/pulls/${pr}`]))
        const body = pull?.body ?? ''
        // How many commits of the base the head lacks: a checkout of the merge ref always contains the base (#150).
        const compare = pull?.base?.ref && pull?.head?.sha ? json(gh(['api', `repos/${repo}/compare/${encodeURIComponent(pull.base.ref)}...${pull.head.sha}`, '--jq', '{behind_by}'])) : null
        pullRequest = { number: Number(pr), author: pull?.user?.login ?? null, base: pull?.base?.ref ?? null, behindBy: compare?.behind_by ?? null, closes: closedIssues(body), ...approvalStatements(reviews, comments, onBehalfContext(instance, repo, reviews, comments)) }
    }
    return { data: { users, issues, labels, openIssuesByLabel, engSpecs, pullRequest, requiredChecks: requiredChecks(repo), now: new Date().toISOString() }, notice: null }
}
