// The verify checks that need live GitHub data (ADR-6, ADR-9, ADR-10, ADR-12). The data is fetched once
// (github-data.mjs) and passed in, so the checks stay deterministic and are tested with recorded data.
import { derivedLabels } from '../structure.mjs'
import { finding } from './codes.mjs'

export const PROPOSED = 'Proposed, not yet in the model'
const LOGIN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/
export const isLogin = (s) => typeof s === 'string' && LOGIN.test(s)
const DAY = 24 * 60 * 60 * 1000

/** Disciplines whose experts are consulted on a decision but never counted among its approvers: review.consulted_only, empty by default (ADR-71). */
const consultedOnly = (config) => new Set(config?.review?.consulted_only ?? [])

/** Roster entries are logins, or { name } for experts without GitHub (ADR-11); this gives the login or the name. */
export const APPROVALS = ['enforced', 'notification', 'ignore']

/**
 * How approvals are managed (ADR-120): review.approvals, or the deprecated review.enforce read as enforced (true) or
 * notification (false). notification is the default.
 */
export function approvalMode(config) {
    const r = config?.review ?? {}
    if (APPROVALS.includes(r.approvals)) return { mode: r.approvals, deprecated: false }
    if (typeof r.enforce === 'boolean') return { mode: r.enforce ? 'enforced' : 'notification', deprecated: true }
    return { mode: 'notification', deprecated: false }
}

/** The names of roster entries without a GitHub login ({ name }, ADR-11). */
export function nameOnly(config) {
    const out = new Set()
    for (const list of Object.values(config?.roles?.disciplines ?? {})) for (const e of list ?? []) if (e && typeof e === 'object' && e.name) out.add(e.name)
    return out
}

/**
 * Whether a person the roster gives is a GitHub login. A name of a { name } entry never is, however it looks: "Olu"
 * passes the login pattern, and mentioning it would notify a stranger (#144).
 */
export function loginTest(config) {
    const names = nameOnly(config)
    return (p) => isLogin(p) && !names.has(p)
}

export const rosterPeople = (list) => (list ?? []).map((e) => (typeof e === 'string' ? e : e?.name)).filter(Boolean)

/** Logins the instance names: the roster and the engineers. Roster entries that are names are skipped. */
export function namedLogins(instance) {
    const out = new Map()
    const roles = instance.config?.roles ?? {}
    if (isLogin(roles.lead_architect)) out.set(roles.lead_architect, 'aia.json roles.lead_architect')
    for (const [d, people] of Object.entries(roles.disciplines ?? {})) for (const p of (people ?? []).filter((e) => typeof e === 'string')) if (isLogin(p) && !out.has(p)) out.set(p, `aia.json roles.disciplines.${d}`)
    for (const kind of ['components', 'flows']) for (const [, s] of instance.specs[kind]) if (isLogin(s.data.owners?.engineering) && !out.has(s.data.owners.engineering)) out.set(s.data.owners.engineering, s.file)
    return out
}

/** Issue numbers the checks need: ADR issues and the issues user stories come from. */
export function referencedIssues(instance) {
    const n = new Set()
    for (const a of instance.adrs) if (Number.isInteger(Number(a.data.issue))) n.add(Number(a.data.issue))
    for (const kind of ['components', 'flows']) for (const [, s] of instance.specs[kind]) for (const u of s.stories) for (const f of u.from) if (/^#\d+$/.test(f)) n.add(Number(f.slice(1)))
    return [...n].sort((a, b) => a - b)
}

/** The approvers of an element (ADR-9): its engineer after hand-off, else its experts (except those of a consulted-only discipline, ADR-71), else the lead architect. */
export function approversOf(instance, id) {
    const roles = instance.config?.roles ?? {}
    const approving = (d) => !consultedOnly(instance.config).has(d)
    const spec = instance.specs.components.get(id) ?? instance.specs.flows.get(id)
    if (spec?.data.handed_off && spec.data.owners?.engineering) return [spec.data.owners.engineering]
    const node = (instance.doc.nodes ?? []).find((n) => n['unique-id'] === id) ?? (instance.doc.flows ?? []).find((f) => f['unique-id'] === id)
    const disciplines = (node?.metadata?.labels ?? []).filter((l) => l.startsWith('discipline::')).map((l) => l.slice(12)).filter(approving)
    const experts = disciplines.flatMap((d) => rosterPeople(roles.disciplines?.[d]))
    return experts.length ? [...new Set(experts)] : roles.lead_architect ? [roles.lead_architect] : []
}

/** Approval comments that count for nobody, with the reason (ADR-74): shown by /aia:verify, never a finding. */
/**
 * The experts of consulted-only disciplines (review.consulted_only, ADR-71) that the changed decisions concern: through
 * the elements they name and their issue's discipline labels. Their review is requested, never counted (ADR-120).
 * @returns {{person: string, discipline: string}[]}
 */
export function consultedExperts(instance, data, changedAdrs = []) {
    const { config, doc } = instance
    const consulted = consultedOnly(config)
    if (!consulted.size || approvalMode(config).mode === 'ignore') return []
    const out = new Map()
    const add = (d) => {
        if (!consulted.has(d)) return
        for (const p of rosterPeople(config?.roles?.disciplines?.[d])) out.set(p, d)
    }
    const nodes = [...(doc.nodes ?? []), ...(doc.flows ?? [])]
    for (const a of changedAdrs) {
        for (const id of ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => a.data[k] ?? [])) {
            for (const l of nodes.find((n) => n['unique-id'] === id)?.metadata?.labels ?? []) if (l.startsWith('discipline::')) add(l.slice(12))
        }
        for (const l of data.issues?.[String(a.data.issue)]?.labels ?? []) if (l.startsWith('discipline::')) add(l.slice(12))
    }
    return [...out].map(([person, discipline]) => ({ person, discipline })).sort((a, b) => (a.person < b.person ? -1 : 1))
}

/** The fingerprints of the deferral entries a change adds or changes; none without a base to compare with. */
export function changedDeferrals(before, after) {
    if (before === null || before === undefined) return []
    const key = (d) => JSON.stringify([d?.finding, d?.issue, d?.reason ?? null])
    const had = new Set((before ?? []).map(key))
    return (after ?? []).filter((d) => !had.has(key(d))).map((d) => String(d?.finding))
}

/** The approvals given at or after a change, when there is one; all approvals otherwise. */
function currentApprovals(pr, last) {
    if (!last) return new Set(pr?.approvals ?? [])
    return new Set((pr?.approvedBy ?? []).filter((a) => !a.at || Date.parse(a.at) >= Date.parse(last.at)).map((a) => a.name))
}

/** Under enforcement, the approvals a later change to the ADR or its model made lapse (ADR-120), as information. */
export function lapsedApprovals(instance, data, changedAdrs = [], lastChanges = {}) {
    if (approvalMode(instance.config).mode !== 'enforced') return []
    const lines = []
    const login = loginTest(instance.config)
    for (const a of changedAdrs) {
        const last = lastChanges[a.data.id]
        if (!last) continue
        for (const s of data.pullRequest?.approvedBy ?? []) {
            if (s.at && Date.parse(s.at) < Date.parse(last.at)) lines.push(`The approval of ${login(s.name) ? `@${s.name}` : s.name} for ${a.data.id} was given before ${last.sha.slice(0, 7)}, which changed it; approve again (ADR-120).`)
        }
    }
    return lines
}

/** Under enforcement, a notice when the rules for main do not require aia-verify (ADR-120); nothing when unknown. */
export function rulesetNotice(instance, data) {
    if (approvalMode(instance.config).mode !== 'enforced' || !Array.isArray(data.requiredChecks)) return null
    if (data.requiredChecks.includes('aia-verify')) return null
    return 'Approvals are enforced, but the rules for main do not require the aia-verify check, so a pull request can merge without its approvals (ADR-120). Require it in a ruleset or branch protection.'
}

/** An information line when the pull request's head lacks commits of its base, so GitHub will refuse the merge (#150). */
export function behindNotice(data) {
    const pr = data?.pullRequest
    if (!pr?.behindBy) return null
    return `\`${pr.base ?? 'main'}\` moved on by ${pr.behindBy} commit${pr.behindBy === 1 ? '' : 's'} since this branch: run /aia:catchup and push before merging.`
}

/** The claimants' own approvals of their decisions, as information (ADR-9, ADR-120). */
export function selfApprovals(instance, data, changedAdrs = []) {
    const { config } = instance
    if (approvalMode(config).mode === 'ignore') return []
    const approved = new Set(data.pullRequest?.approvals ?? [])
    const lead = config?.roles?.lead_architect
    const lines = []
    for (const a of changedAdrs) {
        const c = a.data.claimed_by
        if (!c || !approved.has(c)) continue
        if (c === lead && (config?.review?.lead_self_approval ?? true)) lines.push(`@${c} claimed ${a.data.id}; their approval is a self-approval, counted because review.lead_self_approval allows it (ADR-71).`)
        else lines.push(`@${c} claimed ${a.data.id}; their approval is a self-approval and is not counted (ADR-9).`)
    }
    return lines
}

export function ignoredApprovals(instance, data) {
    if (approvalMode(instance.config).mode === 'ignore') return []
    const known = new Set(namedLogins(instance).keys())
    for (const kind of ['components', 'flows']) for (const [, s] of instance.specs[kind]) if (s.data.owners?.engineering) known.add(s.data.owners.engineering)
    for (const list of Object.values(instance.config?.roles?.disciplines ?? {})) for (const p of rosterPeople(list)) known.add(p)
    const onBehalf = (data.pullRequest?.ignored ?? []).map((i) => `The ${i.via === 'review' ? 'review' : 'approval comment'} of @${i.by} on behalf of '${i.name}' is ignored: ${i.reason} (ADR-11, #120).`)
    return onBehalf.concat((data.pullRequest?.approvedBy ?? [])
        .filter((a) => a.via === 'comment' && !known.has(a.name))
        .map((a) => (a.name === a.by
            ? `The approval comment of @${a.by} is ignored: @${a.by} is not the lead architect, an engineer or on a discipline roster.`
            : `The approval comment of @${a.by} is ignored: '${a.name}', on whose behalf it was given, is not the lead architect, an engineer or on a discipline roster.`)))
}

/**
 * @param {object} instance from loadInstance
 * @param {object} data from fetchGitHubData, or recorded: { users, issues, labels, openIssuesByLabel, pullRequest, now }
 * @param {{changedAdrs?: object[], readiness?: string[], baseConfig?: object|null, changed?: Set<string>, closes?: (number|string)[]}} context
 *   closes: the tickets the change closes when there is no pull request to read them from (#95)
 */
export function checkGitHub(instance, data, { changedAdrs = [], readiness = [], baseConfig = null, baseDeferrals = null, changed = new Set(), closes = [], lastChanges = {} } = {}) {
    const findings = []
    const { config, doc, classification } = instance
    const users = data.users ?? {}
    const issues = data.issues ?? {}

    // Logins exist (ADR-9).
    for (const [login, source] of namedLogins(instance)) {
        if (users[login] === false) findings.push(finding('AIA-E016', login, `'${login}' is not a GitHub login`, source.startsWith('aia.json') ? 'aia.json' : source))
    }

    // User stories come from resolved issues (ADR-6); the tickets this pull request closes count as resolved (#87),
    // and without a pull request so do the tickets the change closes (#95).
    const closing = new Set((data.pullRequest ? data.pullRequest.closes ?? [] : closes).map(String))
    for (const kind of ['components', 'flows']) {
        for (const [id, s] of instance.specs[kind]) {
            for (const u of s.stories) {
                for (const f of u.from.filter((x) => /^#\d+$/.test(x))) {
                    const i = issues[f.slice(1)]
                    if (!i) findings.push(finding('AIA-E009', [id, u.id, f], `${id}/${u.id} comes from ${f}, which does not exist`, s.file))
                    else if (!closing.has(f.slice(1)) && (i.state !== 'closed' || i.state_reason === 'not_planned')) findings.push(finding('AIA-E009', [id, u.id, f], `${id}/${u.id} comes from ${f}, which is not resolved`, s.file))
                }
            }
        }
    }

    // Proposed labels (ADR-10).
    const stale = config?.labels?.proposed_stale_days ?? 5
    const now = Date.parse(data.now ?? new Date().toISOString())
    for (const l of data.labels ?? []) {
        if (l.description !== PROPOSED || !l.createdAt) continue
        const days = Math.floor((now - Date.parse(l.createdAt)) / DAY)
        if (days > stale) findings.push(finding('AIA-W007', l.name, `the proposed label '${l.name}' is ${days} days old; adopt it in a decision or retire it`))
    }
    const proposed = new Set((data.labels ?? []).filter((l) => l.description === PROPOSED).map((l) => l.name))
    const labelOf = new Map(derivedLabels(doc, classification).map((l) => [l.id, l.name]))
    const { mode } = approvalMode(config)
    const enforce = mode === 'enforced'
    // With approvals ignored, no approval is sought or checked (ADR-120).
    const pr = mode === 'ignore' ? null : (data.pullRequest ?? null)
    const approved = new Set(pr?.approvals ?? [])
    for (const a of changedAdrs) {
        const issue = issues[String(a.data.issue)]
        const named = ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => a.data[k] ?? [])
        const matches = new Set(named.map((id) => labelOf.get(id)).filter(Boolean))
        for (const l of (issue?.labels ?? []).filter((x) => proposed.has(x))) {
            if (!matches.has(l)) findings.push(finding('AIA-W006', [a.data.id, l], `the proposed label '${l}' on #${a.data.issue} matches no element ${a.data.id} names; rename it to match or retire it`, a.file))
        }

        // Approvals (ADR-9): the approvers of every element the ADR names, plus the experts for the issue's discipline labels.
        if (!pr) continue
        const approving = (d) => !consultedOnly(config).has(d)
        const want = new Set(named.flatMap((id) => approversOf(instance, id)))
        for (const l of (issue?.labels ?? []).filter((x) => x.startsWith('discipline::') && approving(x.slice(12)))) for (const p of rosterPeople(config?.roles?.disciplines?.[l.slice(12)])) want.add(p)
        // The lead architect may approve on behalf of anyone and override (ADR-71); on their own decision only if review.lead_self_approval allows it.
        const lead = config?.roles?.lead_architect
        const leadIsClaimant = Boolean(lead) && lead === a.data.claimed_by
        const leadMayApprove = !leadIsClaimant || (config?.review?.lead_self_approval ?? true)
        // Enforced: an approval given before the last commit that changed this ADR or its model no longer counts (ADR-120).
        const current = enforce ? currentApprovals(pr, lastChanges[a.data.id]) : approved
        if (lead && leadMayApprove && current.has(lead)) continue
        const isPersonLogin = loginTest(config)
        for (const login of [...want].sort()) {
            if (current.has(login) && (login !== lead || leadMayApprove)) continue
            if (login === a.data.claimed_by && !(login === lead && !leadMayApprove)) continue
            const dissent = (a.data.dissent ?? []).includes(login) ? '; their dissent is recorded in the ADR (ADR-119)' : ''
            const f = { ...finding('AIA-W005', [a.data.id, login], `${a.data.id} needs the approval of ${isPersonLogin(login) ? `@${login}` : `${login} (through a facilitator)`}${dissent}`, a.file), ask: [login] }
            findings.push(enforce ? { ...f, severity: 'error' } : f)
        }
    }

    // A handover: the lead architect differs from the base's (ADR-72). Either of the two approves, both when enforced.
    const outgoing = baseConfig?.roles?.lead_architect
    const incoming = config?.roles?.lead_architect
    if (pr && outgoing && incoming && outgoing !== incoming) {
        const missing = enforce ? [outgoing, incoming].filter((l) => !approved.has(l)) : approved.has(outgoing) || approved.has(incoming) ? [] : [outgoing, incoming]
        if (missing.length) {
            const f = { ...finding('AIA-W008', [outgoing, incoming], `the lead architect changes from @${outgoing} to @${incoming} and needs ${enforce ? 'the approval of ' + missing.map((l) => `@${l}`).join(' and ') : `the approval of @${outgoing} or @${incoming}`}`, 'aia.json'), ask: missing }
            findings.push(enforce ? { ...f, severity: 'error' } : f)
        }
    }

    // Hand-offs, deferrals and version bumps need the lead architect's approval (AIA-W011, ADR-120). An explicit
    // statement is needed: opening the pull request is no approval.
    if (pr && incoming) {
        const needs = []
        if (readiness.length) needs.push({ kind: 'hand-off', what: `the hand-off of ${readiness.map((r) => `'${r}'`).join(', ')}`, own: true })
        if (baseConfig && baseConfig.version !== config?.version) needs.push({ kind: 'version', what: `the version change to ${config?.version}`, own: true })
        const deferred = changedDeferrals(baseDeferrals, instance.deferrals)
        if (deferred.length) needs.push({ kind: 'deferral', what: `the deferral of ${deferred.map((d) => `\`${d}\``).join(', ')}`, own: false })
        for (const n of needs) {
            // Hand-offs and version bumps are the lead architect's own acts; for a deferral they open themselves,
            // review.lead_self_approval applies.
            const selfBlocked = !n.own && pr.author === incoming && !(config?.review?.lead_self_approval ?? true)
            if (approved.has(incoming) && !selfBlocked) continue
            const why = selfBlocked ? `; review.lead_self_approval does not let @${incoming} approve a deferral they open` : ''
            const f = { ...finding('AIA-W011', n.kind, `${n.what} needs the approval of the lead architect @${incoming}${why}`, n.kind === 'deferral' ? 'docs/deferrals.yml' : n.kind === 'version' ? 'aia.json' : undefined), ask: [incoming] }
            findings.push(enforce ? { ...f, severity: 'error' } : f)
        }
    }

    // A hand-edited engineering spec issue with no open challenge, on a pull request touching its element (ADR-76).
    for (const s of data.engSpecs ?? []) {
        if (!s.edited || s.challenges?.length) continue
        const [kind, id] = s.key.split('/')
        const spec = instance.specs[kind]?.get(id)
        const touched = [...changed].some((f) => f === spec?.file || f.endsWith(`/${id}.json`))
        if (touched) findings.push(finding('AIA-W009', [s.key, `#${s.number}`], `the engineering spec issue #${s.number} of '${id}' was edited by hand and no open challenge names it; open a challenge, or leave the issue as the build keeps it`, spec?.file))
    }

    // Readiness criteria 3 and 6 (ADR-12).
    for (const id of readiness) {
        const label = labelOf.get(id)
        for (const i of (label && data.openIssuesByLabel?.[label]) ?? []) {
            if ((i.labels ?? []).includes('aia:after-handoff')) continue
            findings.push(finding('AIA-E014', [id, 'criterion-3', `#${i.number}`], `#${i.number} is open and carries ${label}; settle it or have the lead architect label it aia:after-handoff`))
        }
        const spec = instance.specs.components.get(id) ?? instance.specs.flows.get(id)
        const engineer = spec?.data.owners?.engineering
        if (engineer && users[engineer] === false) findings.push(finding('AIA-E014', [id, 'criterion-6', engineer], `the engineer '${engineer}' of '${id}' is not a GitHub login`, spec.file))
    }
    return findings
}

