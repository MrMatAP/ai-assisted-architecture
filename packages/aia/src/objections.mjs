// Objections to a resolution (ADR-119): a reply to the ticket that starts with **Objection** and gives the reason. It
// applies to the latest resolution comment only; a revised resolution starts over. It is settled when the resolution's
// Dissent section has an entry for its author, which the lead architect writes.
import { parseResolution } from './resolution.mjs'
import { approversOf, loginTest, rosterPeople } from './verify/github-checks.mjs'

const OBJECTION = /^\*\*Objection\*\*:?\s*/i

/** The latest resolution comment of a ticket, or null. */
export function latestResolution(comments) {
    return [...comments].filter((c) => parseResolution(c.body ?? '')).sort((a, b) => (a.created_at < b.created_at ? -1 : 1)).pop() ?? null
}

/** The people an objection counts from: the approvers and experts concerned (ADR-9), and the lead architect. */
export function concernedPeople(instance, resolution, issueLabels = []) {
    const roles = instance.config?.roles ?? {}
    const ids = Object.values(resolution.elements ?? {}).flat()
    const people = new Set(ids.flatMap((id) => approversOf(instance, id)))
    for (const l of issueLabels.filter((x) => x.startsWith('discipline::'))) for (const p of rosterPeople(roles.disciplines?.[l.slice(12)])) people.add(p)
    if (roles.lead_architect) people.add(roles.lead_architect)
    // Objections are comments, so only logins can make one; a name without a login is relayed (#144).
    return new Set([...people].filter(loginTest(instance.config)))
}

/** The discipline rosters a person is on, for the record. */
function disciplinesOf(instance, person) {
    return Object.entries(instance.config?.roles?.disciplines ?? {}).filter(([, list]) => rosterPeople(list).includes(person)).map(([d]) => d)
}

/**
 * The objections to the latest resolution comment, sorted out.
 * @param {object[]} comments the ticket's comments ({ user: {login}, body, created_at })
 * @param {object[]} reactions the reactions to the latest resolution comment ({ user: {login}, content })
 * @returns {{resolution: boolean, unsettled: object[], settled: object[], others: object[], noReason: string[]}}
 */
export function objections(instance, comments, reactions = [], issueLabels = []) {
    const latest = latestResolution(comments)
    if (!latest) return { resolution: false, unsettled: [], settled: [], others: [], noReason: [] }
    const resolution = parseResolution(latest.body)
    const concerned = concernedPeople(instance, resolution, issueLabels)
    const recorded = new Set((resolution.dissent ?? []).map((d) => d.person?.toLowerCase()).filter(Boolean))
    const byPerson = new Map()
    for (const c of comments) {
        if (!c.user || c.created_at < latest.created_at || !OBJECTION.test((c.body ?? '').trim())) continue
        byPerson.set(c.user.login, { by: c.user.login, reason: c.body.trim().replace(OBJECTION, '').trim(), at: c.created_at, disciplines: disciplinesOf(instance, c.user.login) })
    }
    const out = { resolution: true, unsettled: [], settled: [], others: [], noReason: [] }
    for (const o of byPerson.values()) {
        if (!concerned.has(o.by)) out.others.push(o)
        else if (recorded.has(o.by.toLowerCase())) out.settled.push(o)
        else out.unsettled.push(o)
    }
    out.noReason = [...new Set(reactions.filter((r) => r.content === '-1' && r.user && concerned.has(r.user.login) && !byPerson.has(r.user.login)).map((r) => r.user.login))].sort()
    return out
}

/** One line per objection, for the skills and the pull request body. */
export const objectionLine = (o, issue) => `@${o.by}${o.disciplines?.length ? ` (${o.disciplines.join(', ')})` : ''}: ${o.reason || 'no reason given'}${issue ? ` (objection to the resolution on #${issue})` : ''}`
