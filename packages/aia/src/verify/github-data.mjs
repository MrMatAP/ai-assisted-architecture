// Fetch, once, the GitHub data the GitHub checks need, through the gh CLI. Returns null with a notice when there is
// no token, so verify skips those checks instead of failing.
import { spawnSync } from 'node:child_process'
import { derivedLabels } from '../structure.mjs'
import { namedLogins, referencedIssues } from './github-checks.mjs'

function gh(args, env = process.env) {
    const r = spawnSync('gh', args, { env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    return { ok: r.status === 0, out: r.stdout ?? '', err: r.stderr ?? '' }
}
const json = (r) => (r.ok && r.out.trim() ? JSON.parse(r.out) : null)

export function hasToken(env = process.env) {
    if (env.GH_TOKEN || env.GITHUB_TOKEN) return true
    return gh(['auth', 'status'], env).ok
}

export function fetchGitHubData(instance, { repo, pr = null, readiness = [], env = process.env } = {}) {
    if (!repo) return { data: null, notice: 'GitHub checks skipped: no repository (pass --repo or set GITHUB_REPOSITORY)' }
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
    let pullRequest = null
    if (pr) {
        const reviews = (json(gh(['api', `repos/${repo}/pulls/${pr}/reviews?per_page=100`, '--paginate', '--slurp'])) ?? []).flat()
        // An approving review that starts with "**On behalf of:** <name>" counts for that expert, never also for the
        // facilitator who posted it (ADR-11).
        const latest = new Map()
        for (const r of reviews) {
            if (!r.user || !['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED'].includes(r.state)) continue
            const behalf = /^\*\*On behalf of:\*\*\s*([^(,\n]+)/.exec(r.body ?? '')?.[1]?.trim()
            latest.set(behalf ?? r.user.login, r.state)
        }
        pullRequest = { number: Number(pr), approvals: [...latest].filter(([, s]) => s === 'APPROVED').map(([l]) => l).sort() }
    }
    return { data: { users, issues, labels, openIssuesByLabel, pullRequest, now: new Date().toISOString() }, notice: null }
}
