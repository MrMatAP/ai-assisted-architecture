// aia ask --pr <n> [--repo owner/name] [--verify build/verify.json]
// Request reviews from the approvers and consulted experts a pull request waits for, and mention the newly concerned
// who cannot be requested in a new comment (ADR-120). Safe to repeat. Run by aia-pr after aia verify.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { askComment, askPlan, mentionedIn } from '../ask.mjs'

export const usage = `aia ask --pr <n> [--repo owner/name] [--verify build/verify.json]

  Request reviews from the people the pull request still waits for, as aia verify lists them under "asking", and post
  one new comment for those who cannot be requested. Does nothing when approvals are ignored.`

function gh(args, input) {
    const r = spawnSync('gh', args, { encoding: 'utf8', input })
    return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr || r.stdout || '').trim() }
}
const json = (r) => (r.ok && r.out.trim() ? JSON.parse(r.out) : null)

export async function run(args) {
    if (args.includes('--help')) {
        console.log(usage)
        return 0
    }
    const opt = (k, d = null) => (args.includes(k) ? args[args.indexOf(k) + 1] : d)
    const repo = opt('--repo', process.env.GITHUB_REPOSITORY ?? null)
    const pr = opt('--pr')
    if (!repo || !/^\d+$/.test(pr ?? '')) {
        console.error(usage)
        return 2
    }
    const result = JSON.parse(readFileSync(opt('--verify', 'build/verify.json'), 'utf8'))
    if (!result.asking) {
        console.log('aia ask: nothing to ask (no GitHub data, or approvals are ignored)')
        return 0
    }
    const pull = json(gh(['api', `repos/${repo}/pulls/${pr}`]))
    const reviews = (json(gh(['api', `repos/${repo}/pulls/${pr}/reviews?per_page=100`, '--paginate', '--slurp'])) ?? []).flat()
    const comments = (json(gh(['api', `repos/${repo}/issues/${pr}/comments?per_page=100`, '--paginate', '--slurp'])) ?? []).flat()
    const mentioned = mentionedIn(comments)
    const author = pull?.user?.login ?? null
    const plan = askPlan(result.asking, {
        author,
        requested: (pull?.requested_reviewers ?? []).map((u) => u.login),
        reviewed: reviews.map((r) => r.user?.login).filter(Boolean),
        mentioned
    })
    const unrequested = []
    for (const login of plan.request) {
        // One at a time: GitHub refuses the whole request when one login is not a collaborator.
        const r = gh(['api', '-X', 'POST', `repos/${repo}/pulls/${pr}/requested_reviewers`, '--input', '-'], JSON.stringify({ reviewers: [login] }))
        if (r.ok) console.log(`requested a review from @${login}`)
        else {
            unrequested.push(login)
            console.log(`could not request a review from @${login}: ${r.err}`)
        }
    }
    const body = askComment({ unrequested, names: plan.names, author, mentioned })
    if (body) {
        gh(['api', '-X', 'POST', `repos/${repo}/issues/${pr}/comments`, '--input', '-'], JSON.stringify({ body }))
        console.log('posted a comment for the newly concerned')
    }
    if (!plan.request.length && !body) console.log('aia ask: nobody new to ask')
    return 0
}
