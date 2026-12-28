// The checks of /aia:unclaim (ADR-73): who may release a claim, and when it is refused.

const CLOSING = String.raw`\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#`

/** Pull requests that close an issue: "closes #n", "fixes #n" or "resolves #n" in their body. */
export function closingPullRequests(pullRequests, number) {
    const re = new RegExp(`${CLOSING}${number}\\b`, 'i')
    return pullRequests.filter((p) => re.test(p.body ?? ''))
}

/** The issues a pull request body closes, as numbers. */
export function closedIssues(body) {
    return [...(body ?? '').matchAll(new RegExp(`${CLOSING}(\\d+)\\b`, 'gi'))].map((m) => Number(m[1]))
}

/**
 * Whether the caller may release the claim on an issue.
 * @param {{issue: {number: number, state: string, assignees: string[]}, caller: string, lead: string|null, openPullRequests?: {number: number, body?: string}[]}} input
 * @returns {{ok: boolean, refusals: string[]}}
 */
export function checkUnclaim({ issue, caller, lead, openPullRequests = [] }) {
    const refusals = []
    if (issue.state === 'closed') refusals.push(`#${issue.number} is closed: a contribution already made cannot be unclaimed`)
    if (!issue.assignees.length) refusals.push(`#${issue.number} is not claimed`)
    const closing = closingPullRequests(openPullRequests, issue.number)
    for (const p of closing) refusals.push(`pull request #${p.number} closes #${issue.number} and is open: close it first, then unclaim`)
    if (issue.assignees.length && !issue.assignees.includes(caller) && caller !== lead) refusals.push(`only the assignee (${issue.assignees.map((a) => `@${a}`).join(', ')}) or the lead architect may unclaim #${issue.number}`)
    return { ok: refusals.length === 0, refusals }
}

/** The comment that records the release. */
export function releaseComment({ caller, assignees, reason }) {
    const who = assignees.map((a) => `@${a}`).join(', ')
    return `Claim released by @${caller} (claimed by ${who}).${reason ? ` ${reason}` : ''}`
}

/** Local branches of the issue, `aia/<n>-*` or `aia/<n>.<k>-*`, that hold commits not on their remote. */
export function unpushedBranches(branches, number) {
    const re = new RegExp(`^aia/${number}(?:\\.\\d+)?-`)
    return branches.filter((b) => re.test(b.name) && b.ahead > 0).map((b) => b.name)
}
