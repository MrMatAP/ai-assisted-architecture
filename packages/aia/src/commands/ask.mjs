// aia ask --pr <n> [--repo owner/name] [--verify build/verify.json]
// Request reviews from the approvers and consulted experts a pull request waits for, and mention the newly concerned
// who cannot be requested in a new comment (ADR-120). Safe to repeat. Run by aia-pr after aia verify.
import { readFileSync } from 'node:fs'
import { askComment, askPlan, mentionedIn } from '../ask.mjs'
import { github } from '../platform/github.mjs'

export const usage = `aia ask --pr <n> [--repo owner/name] [--verify build/verify.json]

  Request reviews from the people the pull request still waits for, as aia verify lists them under "asking", and post
  one new comment for those who cannot be requested. Does nothing when approvals are ignored.`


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
    const platform = github(repo)
    const quiet = (f, fallback) => {
        try {
            return f()
        } catch {
            return fallback
        }
    }
    const change = quiet(() => platform.changeRequest(pr), null)
    const reviews = quiet(() => platform.reviews(pr), [])
    const comments = quiet(() => platform.listComments(pr), [])
    const mentioned = mentionedIn(comments)
    const author = change?.author ?? null
    const plan = askPlan(result.asking, {
        author,
        requested: change?.requested ?? [],
        reviewed: reviews.map((r) => r.by).filter(Boolean),
        mentioned
    })
    const unrequested = []
    for (const login of plan.request) {
        const r = platform.requestReviewer(pr, login)
        if (r.ok) console.log(`requested a review from @${login}`)
        else {
            unrequested.push(login)
            console.log(`could not request a review from @${login}: ${r.err}`)
        }
    }
    const body = askComment({ unrequested, names: plan.names, author, mentioned })
    if (body) {
        quiet(() => platform.comment(pr, body), null)
        console.log('posted a comment for the newly concerned')
    }
    if (!plan.request.length && !body) console.log('aia ask: nobody new to ask')
    return 0
}
