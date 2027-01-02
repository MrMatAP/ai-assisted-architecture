// The GitHub adapter of the platform interface (#111): every call the tooling makes to GitHub, through the gh CLI, in
// the neutral shapes the rest of the tooling reads. Another adapter, such as GitLab's, returns the same shapes:
//   issue         { number, title, body, state: 'open'|'closed', stateReason, labels: [name], assignees: [login] }
//   label         { name, color, description, createdAt }
//   comment       { id, by, at, body }
//   reaction      { by, content: '+1'|'-1'|... }
//   review        { by, state: 'approved'|'changes_requested'|'dismissed'|'commented', at, body }
//   changeRequest { number, author, base, headSha, body, requested: [login] }
// Writes throw on failure; reads that may miss return null or [] where the caller only skips.
import { spawnSync } from 'node:child_process'

function run(args, { input, env } = {}) {
    const r = spawnSync('gh', args, { input, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr || r.stdout || '').trim() }
}

const parse = (out) => (out.trim() ? JSON.parse(out) : null)

const issue = (i) => ({
    number: i.number,
    title: i.title,
    body: i.body ?? '',
    state: String(i.state).toLowerCase(),
    stateReason: i.state_reason ?? null,
    labels: (i.labels ?? []).map((l) => (typeof l === 'string' ? l : l.name)),
    assignees: (i.assignees ?? []).map((a) => a.login)
})
const comment = (c) => ({ id: c.id, by: c.user?.login ?? null, at: c.created_at ?? '', body: c.body ?? '' })
const review = (r) => ({ by: r.user?.login ?? null, state: String(r.state ?? '').toLowerCase(), at: r.submitted_at ?? '', body: r.body ?? '' })

/**
 * A client for one GitHub repository, "owner/name".
 * @param {string} repo
 * @param {{env?: object}} options env: the environment of the gh calls (tests pass one without gh)
 */
export function github(repo, { env = process.env } = {}) {
    const r = `repos/${repo}`
    const [owner, name] = repo.split('/')
    const api = (path, { method = 'GET', body, paginate = false } = {}) => {
        const args = ['api', path, '-X', method, '-H', 'Accept: application/vnd.github+json']
        if (paginate) args.push('--paginate', '--slurp')
        if (body) args.push('--input', '-')
        const res = run(args, { input: body ? JSON.stringify(body) : undefined, env })
        if (!res.ok) throw Object.assign(new Error(`gh api ${method} ${path}: ${res.err}`), { notFound: /HTTP 404|Not Found/i.test(res.err) })
        const out = parse(res.out)
        return paginate ? (out ?? []).flat() : out
    }
    const tryApi = (path, options) => {
        try {
            return api(path, options)
        } catch {
            return null
        }
    }
    const issuesBy = (label, state) => api(`${r}/issues?labels=${encodeURIComponent(label)}&state=${state}&per_page=100`, { paginate: true }).filter((i) => !i.pull_request).map(issue)
    return {
        platform: 'github',
        repo,
        hasToken: () => Boolean(env.GH_TOKEN || env.GITHUB_TOKEN) || run(['auth', 'status'], { env }).ok,
        /** true, false when the platform says the login does not exist, null when it cannot tell. */
        userExists(login) {
            const res = run(['api', `users/${login}`, '--silent'], { env })
            return res.ok ? true : /HTTP 404|Not Found/i.test(res.err) ? false : null
        },
        currentUser: () => api('user').login,
        writeAccess(login) {
            const p = tryApi(`${r}/collaborators/${login}/permission`)
            return ['admin', 'maintain', 'write'].includes(p?.role_name) || ['admin', 'write'].includes(p?.permission)
        },
        /** The status checks a branch requires, from rulesets and classic protection, or null when neither is readable (ADR-120). */
        requiredChecks(branch = 'main') {
            const rules = tryApi(`${r}/rules/branches/${branch}`)
            const protection = tryApi(`${r}/branches/${branch}`)
            if (!Array.isArray(rules) && !protection) return null
            const fromRules = (rules ?? []).filter((x) => x.type === 'required_status_checks').flatMap((x) => (x.parameters?.required_status_checks ?? []).map((c) => c.context))
            return [...new Set([...fromRules, ...(protection?.protection?.required_status_checks?.contexts ?? [])])]
        },

        listLabels() {
            const labels = []
            let after = null
            do {
                const q = `query($o:String!,$n:String!,$a:String){repository(owner:$o,name:$n){labels(first:100,after:$a){pageInfo{hasNextPage endCursor} nodes{name color description createdAt}}}}`
                const res = run(['api', 'graphql', '-f', `query=${q}`, '-f', `o=${owner}`, '-f', `n=${name}`, ...(after ? ['-f', `a=${after}`] : [])], { env })
                if (!res.ok) throw new Error(`gh api graphql labels: ${res.err}`)
                const page = parse(res.out)?.data?.repository?.labels
                if (!page) break
                labels.push(...page.nodes.map((l) => ({ name: l.name, color: l.color, description: l.description ?? '', createdAt: l.createdAt })))
                after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null
            } while (after)
            return labels
        },
        createLabel: (l) => api(`${r}/labels`, { method: 'POST', body: { name: l.name, color: l.color, description: l.description } }),
        updateLabel: (current, l) => api(`${r}/labels/${encodeURIComponent(current)}`, { method: 'PATCH', body: { new_name: l.name, color: l.color, description: l.description } }),

        getIssue: (n) => issue(api(`${r}/issues/${n}`)),
        /** The issue, or null when it cannot be read. */
        findIssue: (n) => ((i) => (i ? issue(i) : null))(tryApi(`${r}/issues/${n}`)),
        listIssues: (label, state = 'all') => issuesBy(label, state),
        addLabels: (n, labels) => api(`${r}/issues/${n}/labels`, { method: 'POST', body: { labels } }),
        removeLabel: (n, label) => api(`${r}/issues/${n}/labels/${encodeURIComponent(label)}`, { method: 'DELETE' }),
        createIssue: (i) => issue(api(`${r}/issues`, { method: 'POST', body: i })),
        /** fields: { body?, title?, state?: 'open'|'closed', stateReason?: 'completed'|'not_planned' } */
        updateIssue(n, fields) {
            const { stateReason, ...rest } = fields
            return api(`${r}/issues/${n}`, { method: 'PATCH', body: { ...rest, ...(stateReason ? { state_reason: stateReason } : {}) } })
        },
        removeAssignees: (n, logins) => api(`${r}/issues/${n}/assignees`, { method: 'DELETE', body: { assignees: logins } }),
        comment: (n, body) => api(`${r}/issues/${n}/comments`, { method: 'POST', body: { body } }),
        listComments: (n) => api(`${r}/issues/${n}/comments?per_page=100`, { paginate: true }).map(comment),
        reactions: (commentId) => api(`${r}/issues/comments/${commentId}/reactions?per_page=100`, { paginate: true }).map((x) => ({ by: x.user?.login ?? null, content: x.content })),

        changeRequest(n) {
            const p = api(`${r}/pulls/${n}`)
            return { number: p.number, author: p.user?.login ?? null, base: p.base?.ref ?? null, headSha: p.head?.sha ?? null, body: p.body ?? '', requested: (p.requested_reviewers ?? []).map((u) => u.login) }
        },
        openChangeRequests: () => api(`${r}/pulls?state=open&per_page=100`, { paginate: true }).map((p) => ({ number: p.number, body: p.body ?? '' })),
        reviews: (n) => api(`${r}/pulls/${n}/reviews?per_page=100`, { paginate: true }).map(review),
        /** How many commits of the base the head lacks, or null. */
        behindBy: (base, headSha) => tryApi(`${r}/compare/${encodeURIComponent(base)}...${headSha}`)?.behind_by ?? null,
        /** { ok, err }: GitHub refuses the whole request when one login is not a collaborator, so one at a time. */
        requestReviewer(n, login) {
            try {
                api(`${r}/pulls/${n}/requested_reviewers`, { method: 'POST', body: { reviewers: [login] } })
                return { ok: true, err: '' }
            } catch (e) {
                return { ok: false, err: e.message }
            }
        }
    }
}
