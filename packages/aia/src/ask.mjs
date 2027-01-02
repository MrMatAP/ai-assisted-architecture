// Asking the approvers (ADR-120): request reviews from the people a pull request waits for, and mention in a new
// comment only those newly concerned who cannot be requested. A comment edit notifies nobody, so the verify comment is
// never the way to ask.
import { isLogin } from './verify/github-checks.mjs'

export const MARKER = '<!-- aia-ask -->'

/**
 * What to do, from verify's `asking` and the pull request as it is.
 * @param {{approvers: string[], consulted: {person: string, discipline: string}[]}} asking
 * @param {{author: string|null, requested: string[], reviewed: string[], mentioned: string[]}} pr
 *   reviewed: logins who have already reviewed; mentioned: people an earlier aia-ask comment named
 * @returns {{request: string[], names: string[]}} logins to request, and names without a login not yet mentioned
 */
export function askPlan(asking, pr) {
    const lower = (xs) => new Set((xs ?? []).map((x) => x.toLowerCase()))
    const skip = lower([pr.author, ...(pr.requested ?? []), ...(pr.reviewed ?? [])].filter(Boolean))
    const mentioned = lower(pr.mentioned)
    const people = [...new Set([...(asking?.approvers ?? []), ...(asking?.consulted ?? []).map((c) => c.person)])]
    // asking.names: the roster's entries without a login, never requested or mentioned as one (#144).
    const nameOnly = new Set(asking?.names ?? [])
    const login = (p) => isLogin(p) && !nameOnly.has(p)
    return {
        request: people.filter((p) => login(p) && !skip.has(p.toLowerCase())).sort(),
        names: people.filter((p) => !login(p) && !mentioned.has(p.toLowerCase())).sort()
    }
}

/** The people earlier aia-ask comments named: their logins, and the names without a login. */
export function mentionedIn(comments) {
    const out = new Set()
    for (const c of comments) {
        const body = c.body ?? ''
        if (!body.startsWith(MARKER)) continue
        for (const line of body.split('\n')) {
            const names = /^Without a GitHub login: (.+?)\.(?: |$)/.exec(line)
            if (names) for (const n of names[1].split(', ')) out.add(n)
            for (const m of (names ? line.slice(names[0].length) : line).matchAll(/@([A-Za-z0-9-]+)/g)) out.add(m[1])
        }
    }
    return [...out]
}

/** The comment for the newly concerned: logins that could not be requested, and names that need a facilitator. */
export function askComment({ unrequested = [], names = [], author = null, mentioned = [] }) {
    const seen = new Set(mentioned.map((m) => m.toLowerCase()))
    const logins = unrequested.filter((l) => !seen.has(l.toLowerCase()))
    if (!logins.length && !names.length) return null
    const lines = [MARKER]
    if (logins.length) lines.push(`${logins.map((l) => `@${l}`).join(', ')}: your review is needed on this pull request.`)
    if (names.length) {
        lines.push(`Without a GitHub login: ${names.join(', ')}.${author ? ` @${author}, please arrange a facilitator to relay their review (ADR-11).` : ' A facilitator relays their review (ADR-11).'}`)
        // The relay format, so a facilitator who reads this knows what to post (#149).
        lines.push(`The facilitator, who needs write access, posts a comment that starts:\n\n\`\`\`\n**Approved**\n**On behalf of:** <name> (<discipline>)\n\`\`\`\n\nfollowed by what the person checked (ADR-74).`)
    }
    return lines.join('\n\n') + '\n'
}
