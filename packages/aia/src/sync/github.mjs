// The GitHub side of aia sync, through the gh CLI (GH_TOKEN or GITHUB_TOKEN in CI). Tests use an in-memory client with
// the same methods.
import { spawnSync } from 'node:child_process'

function api(path, { method = 'GET', body, paginate = false } = {}) {
    const args = ['api', path, '-X', method, '-H', 'Accept: application/vnd.github+json']
    if (paginate) args.push('--paginate', '--slurp')
    if (body) args.push('--input', '-')
    const r = spawnSync('gh', args, { input: body ? JSON.stringify(body) : undefined, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    if (r.status !== 0) throw new Error(`gh api ${method} ${path}: ${(r.stderr || r.stdout).trim()}`)
    const out = r.stdout.trim() ? JSON.parse(r.stdout) : null
    return paginate ? out.flat() : out
}

const issue = (i) => ({ number: i.number, title: i.title, body: i.body ?? '', state: i.state, labels: i.labels.map((l) => l.name), assignees: (i.assignees ?? []).map((a) => a.login) })

/** A client for one repository, "owner/name". */
export function ghClient(repo) {
    const r = `repos/${repo}`
    return {
        listLabels: () => api(`${r}/labels?per_page=100`, { paginate: true }).map((l) => ({ name: l.name, color: l.color, description: l.description ?? '' })),
        createLabel: (l) => api(`${r}/labels`, { method: 'POST', body: l }),
        updateLabel: (name, l) => api(`${r}/labels/${encodeURIComponent(name)}`, { method: 'PATCH', body: { new_name: l.name, color: l.color, description: l.description } }),
        getIssue: (n) => issue(api(`${r}/issues/${n}`)),
        listIssues: (label) =>
            api(`${r}/issues?labels=${encodeURIComponent(label)}&state=all&per_page=100`, { paginate: true })
                .filter((i) => !i.pull_request)
                .map(issue),
        addLabels: (n, labels) => api(`${r}/issues/${n}/labels`, { method: 'POST', body: { labels } }),
        removeLabel: (n, label) => api(`${r}/issues/${n}/labels/${encodeURIComponent(label)}`, { method: 'DELETE' }),
        createIssue: (i) => issue(api(`${r}/issues`, { method: 'POST', body: i })),
        updateIssue: (n, fields) => api(`${r}/issues/${n}`, { method: 'PATCH', body: fields }),
        comment: (n, body) => api(`${r}/issues/${n}/comments`, { method: 'POST', body: { body } })
    }
}
