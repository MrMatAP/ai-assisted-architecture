import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { approvalMode, approversOf, changedDeferrals, checkGitHub, consultedExperts, ignoredApprovals, lapsedApprovals, rulesetNotice, selfApprovals } from '../src/verify/github-checks.mjs'
import { approvalStatements, fetchGitHubData } from '../src/verify/github-data.mjs'
import { checkConfig, loadInstance } from '../src/verify/checks.mjs'
import { markdown } from '../src/verify/report.mjs'
import { copyFixture, editJson, editText, FIXTURE } from './helpers.mjs'

const recorded = () => JSON.parse(readFileSync(new URL('./fixtures/github/library.json', import.meta.url), 'utf8'))
const fps = (findings) => findings.map((f) => `${f.severity} ${f.fingerprint}`).sort()

function run(dir, data, ctx = {}) {
    const instance = loadInstance(dir, { validateWithCalm: false })
    const adr3 = instance.adrs.find((a) => a.data.id === 'ADR-3')
    return checkGitHub(instance, data, { changedAdrs: ctx.changed === false ? [] : [adr3], readiness: ctx.readiness ?? [] })
}

test('the library fixture with recorded data: proposed labels and approvals', () => {
    const f = run(FIXTURE, recorded())
    assert.deepEqual(fps(f), [
        'warning AIA-W005 ADR-3 privacy-login', // the issue carries discipline::privacy; its expert has not approved
        'warning AIA-W006 ADR-3 component::returns', // proposed, and ADR-3 names no element called "returns"
        'warning AIA-W007 component::returns' // 19 days old; flow::renew-a-loan is 2 days old
    ])
})

test('the claimant approves their own decision, and an approval counts', () => {
    const data = recorded()
    data.pullRequest.approvals = ['privacy-login']
    assert.ok(!run(FIXTURE, data).some((f) => f.code === 'AIA-W005'))
})

test('the lead architect approves on behalf of anyone (ADR-71)', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { approvals: 'enforced' }
    })
    const data = recorded()
    assert.ok(run(dir, data).some((f) => f.code === 'AIA-W005'))
    data.pullRequest.approvals = ['lead-login']
    assert.ok(!run(dir, data).some((f) => f.code === 'AIA-W005'))
})

test('review.lead_self_approval decides whether the lead architect approves their own decision (ADR-71)', (t) => {
    const dir = copyFixture(t)
    const data = recorded()
    data.pullRequest.approvals = ['lead-login']
    assert.ok(!run(dir, data).some((f) => f.code === 'AIA-W005'), 'allowed by default')
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { lead_self_approval: false }
    })
    assert.ok(run(dir, data).some((f) => f.code === 'AIA-W005'), 'their own approval no longer counts')
})

test('review.approvals enforced makes a missing approval an error (ADR-120)', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { approvals: 'enforced' }
    })
    assert.equal(run(dir, recorded()).find((f) => f.code === 'AIA-W005').severity, 'error')
})

test('approvers: experts, else the lead architect, after hand-off the engineer', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'drafted/model/nodes/members-db.json'), (n) => {
        n.metadata = { ...(n.metadata ?? {}), labels: ['discipline::privacy'] }
    })
    editText(join(dir, 'drafted/specs/components/lending.md'), (s) => s.replace(/^owners:/m, 'handed_off: 2026-12-20\nowners:').replace('engineering: null', 'engineering: eng-login'))
    const instance = loadInstance(dir, { validateWithCalm: false })
    assert.deepEqual(approversOf(instance, 'members-db'), ['privacy-login'])
    assert.deepEqual(approversOf(instance, 'catalogue'), ['lead-login'])
    assert.deepEqual(approversOf(instance, 'lending'), ['eng-login'])
})

test('an operations expert approves like any other expert, unless the discipline is consulted-only (ADR-71)', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.roles.disciplines.operations = ['ops-login']
    })
    editJson(join(dir, 'drafted/model/nodes/members-db.json'), (n) => {
        n.metadata = { ...(n.metadata ?? {}), labels: ['discipline::operations'] }
    })
    assert.deepEqual(approversOf(loadInstance(dir, { validateWithCalm: false }), 'members-db'), ['ops-login'], 'counted by default')
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { consulted_only: ['operations'] }
    })
    assert.deepEqual(approversOf(loadInstance(dir, { validateWithCalm: false }), 'members-db'), ['lead-login'], 'falls back to the lead architect')
    editJson(join(dir, 'drafted/model/nodes/members-db.json'), (n) => {
        n.metadata = { ...(n.metadata ?? {}), labels: ['discipline::operations', 'discipline::privacy'] }
    })
    assert.deepEqual(approversOf(loadInstance(dir, { validateWithCalm: false }), 'members-db'), ['privacy-login'])
})

test('a change of the lead architect needs one approval, both when approvals are enforced (ADR-72)', (t) => {
    const base = loadInstance(FIXTURE, { validateWithCalm: false }).config
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.roles.lead_architect = 'new-lead'
    })
    const handover = (data) => {
        const instance = loadInstance(dir, { validateWithCalm: false })
        return checkGitHub(instance, data, { baseConfig: base }).filter((f) => f.code === 'AIA-W008')
    }
    const data = recorded()
    data.pullRequest.approvals = []
    assert.deepEqual(fps(handover(data)), ['warning AIA-W008 lead-login new-lead'])
    data.pullRequest.approvals = ['new-lead']
    assert.deepEqual(handover(data), [], 'the incoming lead architect is enough')
    data.pullRequest.approvals = ['lead-login']
    assert.deepEqual(handover(data), [], 'so is the outgoing one')
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { approvals: 'enforced' }
    })
    assert.deepEqual(fps(handover(data)), ['error AIA-W008 lead-login new-lead'], 'both are needed with enforcement')
    data.pullRequest.approvals = ['lead-login', 'new-lead']
    assert.deepEqual(handover(data), [])
})

test('approval comments and reviews: the latest statement per person wins (ADR-74)', () => {
    const review = (login, state, at, body = '') => ({ user: { login }, state, submitted_at: at, body })
    const comment = (login, body, at) => ({ user: { login }, body, created_at: at })
    const reviews = [review('ann', 'APPROVED', '2026-12-01T10:00:00Z'), review('bob', 'CHANGES_REQUESTED', '2026-12-01T10:05:00Z')]
    const comments = [
        comment('bob', '**approved** looks fine', '2026-12-01T11:00:00Z'),
        comment('ann', '**Withdrawn** found a problem', '2026-12-01T12:00:00Z'),
        comment('cat', 'Approved, but not in the phrase', '2026-12-01T12:05:00Z'),
        comment('fac', '**Approved**\n**On behalf of:** Jane Example (compliance), by email', '2026-12-01T12:10:00Z')
    ]
    const r = approvalStatements(reviews, comments, { relayable: ['Jane Example'], writers: ['fac'] })
    assert.deepEqual(r.approvals, ['Jane Example', 'bob'])
    assert.deepEqual(r.approvedBy.find((a) => a.name === 'Jane Example'), { name: 'Jane Example', by: 'fac', via: 'comment', at: '2026-12-01T12:10:00Z' })
    assert.deepEqual(approvalStatements([review('ann', 'APPROVED', '2026-12-01T10:00:00Z')], [comment('ann', '**Approved**', '2026-12-02T10:00:00Z')]).approvals, ['ann'])
})

test('an approval comment from nobody on a roster is ignored, with the reason (ADR-74)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const data = recorded()
    data.pullRequest.approvedBy = [
        { name: 'lead-login', by: 'lead-login', via: 'comment' },
        { name: 'dana', by: 'dana', via: 'comment' },
        { name: 'Nobody Known', by: 'fac', via: 'comment' },
        { name: 'dana', by: 'dana', via: 'review' }
    ]
    const lines = ignoredApprovals(instance, data)
    assert.equal(lines.length, 2)
    assert.match(lines[0], /@dana is ignored|approval comment of @dana is ignored/)
    assert.match(lines[1], /'Nobody Known'.*is not/)
})

test('the verify comment lists ignored approvals as information, not as findings (ADR-74)', () => {
    const md = markdown({ summary: { errors: 0, warnings: 0, advice: 0 }, findings: [], info: ['The approval comment of @dana is ignored: x.'], notices: [] })
    assert.match(md, /### Information\n\n- ℹ️ The approval comment of @dana is ignored/)
})

test('a hand-edited spec issue without an open challenge is a warning on a pull request touching its element (ADR-76)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const spec = instance.specs.components.get('lending')
    const data = recorded()
    data.engSpecs = [{ number: 12, key: 'components/lending', edited: true, challenges: [] }]
    const w009 = (changed, d = data) => checkGitHub(instance, d, { changed: new Set(changed) }).filter((f) => f.code === 'AIA-W009')
    assert.deepEqual(fps(w009([spec.file])), ['warning AIA-W009 components/lending #12'])
    assert.deepEqual(w009(['drafted/adr/0001-x.md']), [], 'not touched')
    assert.deepEqual(w009([spec.file], { ...data, engSpecs: [{ ...data.engSpecs[0], challenges: [50] }] }), [], 'an open challenge excuses it')
    assert.deepEqual(w009([spec.file], { ...data, engSpecs: [{ ...data.engSpecs[0], edited: false }] }), [], 'not edited')
})

test('a login that does not exist, and a story from an unresolved issue', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.roles.disciplines.privacy.push('gone-login', { name: 'Jane Example' })
    })
    const data = recorded()
    data.issues['3'] = { ...data.issues['3'], state: 'open', state_reason: null }
    const f = fps(run(dir, data, { changed: false }))
    assert.ok(f.includes('error AIA-E016 gone-login'))
    assert.ok(!f.some((x) => x.includes('Jane')), 'a roster entry by name is not a login')
    assert.ok(f.includes('error AIA-E009 lending US-1 #3'))
    delete data.issues['3']
    assert.ok(fps(run(dir, data, { changed: false })).includes('error AIA-E009 lending US-1 #3'))
})

test('a story from the ticket this pull request closes counts as resolved (#87)', (t) => {
    const dir = copyFixture(t)
    const data = recorded()
    data.issues['3'] = { ...data.issues['3'], state: 'open', state_reason: null }
    const e009 = (closes) => fps(run(dir, { ...data, pullRequest: { number: 20, closes, approvals: [], approvedBy: [] } }, { changed: false })).filter((x) => x.includes('AIA-E009'))
    assert.deepEqual(e009([3]), [])
    assert.ok(e009([4]).includes('error AIA-E009 lending US-1 #3'), 'another ticket does not excuse it')
})

test('readiness criteria 3 and 6', (t) => {
    const dir = copyFixture(t)
    editText(join(dir, 'drafted/specs/components/lending.md'), (s) => s.replace('engineering: null', 'engineering: gone-login'))
    const f = fps(run(dir, recorded(), { changed: false, readiness: ['lending'] }))
    assert.ok(f.includes('error AIA-E014 lending criterion-3 #12'))
    assert.ok(!f.some((x) => x.includes('#13')), 'aia:after-handoff is exempt')
    assert.ok(f.includes('error AIA-E014 lending criterion-6 gone-login'))
})

test('without a token the checks are skipped with a notice', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const r = fetchGitHubData(instance, { repo: 'example/library', env: { PATH: '/nonexistent' } })
    assert.equal(r.data, null)
    assert.match(r.notice, /GitHub checks skipped/)
})

test('an expert without GitHub approves through a review on their behalf', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.roles.disciplines.privacy = [{ name: 'Jane Example' }]
    })
    const data = recorded()
    assert.ok(fps(run(dir, data)).includes('warning AIA-W005 ADR-3 Jane Example'))
    data.pullRequest.approvals = ['Jane Example']
    assert.ok(!run(dir, data).some((f) => f.code === 'AIA-W005'))
})

test('without a pull request, the tickets the change closes count as resolved (#95)', (t) => {
    const dir = copyFixture(t)
    const data = { ...recorded(), pullRequest: null }
    data.issues['3'] = { ...data.issues['3'], state: 'open', state_reason: null }
    const instance = loadInstance(dir, { validateWithCalm: false })
    const e009 = (closes) => fps(checkGitHub(instance, data, { closes })).filter((x) => x.includes('AIA-E009'))
    assert.deepEqual(e009([3]), [])
    assert.ok(e009([]).includes('error AIA-E009 lending US-1 #3'), 'a part that is not the last closes nothing')
    const pr = { ...data, pullRequest: { number: 20, closes: [], approvals: [], approvedBy: [] } }
    assert.ok(fps(checkGitHub(instance, pr, { closes: [3] })).includes('error AIA-E009 lending US-1 #3'), 'a pull request body decides when there is one')
})

test('the report says whether the GitHub checks ran, against what, or why not (#95)', () => {
    const md = (github) => markdown({ summary: { errors: 0, warnings: 0, advice: 0 }, findings: [], github })
    assert.match(md({ ran: true, repo: 'example/library', pr: 20 }), /GitHub checks ran against `example\/library`, pull request #20\./)
    assert.match(md({ ran: true, repo: 'example/library', pr: null }), /with no pull request: the tickets of the changed ADRs count as closed/)
    assert.match(md({ ran: false, reason: 'GitHub checks skipped: no GitHub token (GH_TOKEN)' }), /GitHub checks skipped: no GitHub token \(GH_TOKEN\)\./)
    assert.match(md({ ran: false, reason: 'not requested (pass --github)' }), /GitHub checks skipped: not requested/)
})

test('an on-behalf statement counts only for a roster entry without a login, posted with write access (#120)', () => {
    const review = (login, state, at, body = '') => ({ user: { login }, state, submitted_at: at, body })
    const comment = (login, body, at) => ({ user: { login }, body, created_at: at })
    const who = { relayable: ['Jane Example'], writers: ['fac'], logins: ['alice', 'bob', 'lead-login'] }
    // Approving in the name of a member with a login, or of the lead architect, counts for nobody.
    const forged = approvalStatements([], [comment('mallory', '**Approved**\n**On behalf of:** alice', '2026-12-01T10:00:00Z'), comment('mallory', '**Approved**\n**On behalf of:** lead-login', '2026-12-01T10:01:00Z')], who)
    assert.deepEqual(forged.approvals, [])
    assert.deepEqual(forged.ignored.map((i) => i.reason), ["'alice' has a GitHub login and states their own approval", "'lead-login' has a GitHub login and states their own approval"])
    // Nor can it withdraw someone's own approval.
    const kept = approvalStatements([review('bob', 'APPROVED', '2026-12-01T10:00:00Z')], [comment('mallory', '**Withdrawn**\n**On behalf of:** bob', '2026-12-01T11:00:00Z')], who)
    assert.deepEqual(kept.approvals, ['bob'])
    // A relayable name, but posted without write access; and a name on no roster.
    const r = approvalStatements([], [comment('stranger', '**Approved**\n**On behalf of:** Jane Example', '2026-12-01T10:00:00Z'), comment('fac', '**Approved**\n**On behalf of:** Someone Else', '2026-12-01T10:01:00Z')], who)
    assert.deepEqual(r.approvals, [])
    assert.deepEqual(r.ignored.map((i) => i.reason), ["@stranger has no write access to the repository, so may not state an approval on someone's behalf", "'Someone Else' is not a roster entry without a GitHub login"])
    // The facilitator with write access, for the roster entry, counts, in the roster's spelling.
    assert.deepEqual(approvalStatements([], [comment('fac', '**Approved**\n**On behalf of:** jane example', '2026-12-01T10:00:00Z')], who).approvals, ['Jane Example'])
    // The ignored statements are reported as information.
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const data = recorded()
    data.pullRequest.approvedBy = []
    data.pullRequest.ignored = forged.ignored
    assert.deepEqual(ignoredApprovals(instance, data), [
        "The approval comment of @mallory on behalf of 'alice' is ignored: 'alice' has a GitHub login and states their own approval (ADR-11, #120).",
        "The approval comment of @mallory on behalf of 'lead-login' is ignored: 'lead-login' has a GitHub login and states their own approval (ADR-11, #120)."
    ])
})

test('review.approvals ignore: no approval findings, one information line; review.enforce still reads (ADR-120)', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { approvals: 'ignore' }
    })
    const instance = loadInstance(dir, { validateWithCalm: false })
    assert.deepEqual(approvalMode(instance.config), { mode: 'ignore', deprecated: false })
    assert.ok(!run(dir, recorded()).some((f) => ['AIA-W005', 'AIA-W008'].includes(f.code)))
    const data = recorded()
    data.pullRequest.approvedBy = [{ name: 'dana', by: 'dana', via: 'comment' }]
    assert.deepEqual(ignoredApprovals(instance, data), [], 'no approval lines either')

    assert.deepEqual(approvalMode({ review: { enforce: true } }), { mode: 'enforced', deprecated: true })
    assert.deepEqual(approvalMode({ review: { enforce: false } }), { mode: 'notification', deprecated: true })
    assert.deepEqual(approvalMode({}), { mode: 'notification', deprecated: false })
})

test('review.approvals must be a known value, and not set together with review.enforce (ADR-120)', () => {
    const base = { version: '1.0', methodology: '1.0.0' }
    assert.deepEqual(checkConfig({ config: { ...base, review: { approvals: 'strict' } } }).map((f) => f.fingerprint), ['AIA-E015 review.approvals'])
    assert.deepEqual(checkConfig({ config: { ...base, review: { approvals: 'ignore', enforce: true } } }).map((f) => f.fingerprint), ['AIA-E015 review.enforce'])
    assert.deepEqual(checkConfig({ config: { ...base, review: { enforce: true } } }), [])
})

test('AIA-W011: hand-offs, deferrals and version bumps need the lead architect, explicitly (ADR-120, #136)', (t) => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const w011 = (data, ctx) => fps(checkGitHub(instance, data, { changedAdrs: [], ...ctx }).filter((f) => f.code === 'AIA-W011'))
    const data = recorded()
    data.pullRequest.author = 'lead-login'
    assert.deepEqual(w011(data, { readiness: ['lending'] }), ['warning AIA-W011 hand-off'], 'opening the pull request is no approval')
    assert.deepEqual(w011(data, { baseConfig: { ...instance.config, version: '0.9' } }), ['warning AIA-W011 version'])
    const d = { finding: 'AIA-E008 lending', issue: 9, reason: 'later' }
    assert.deepEqual(changedDeferrals([], [d]), ['AIA-E008 lending'])
    assert.deepEqual(changedDeferrals([d], [d]), [])
    assert.deepEqual(changedDeferrals([d], [{ ...d, reason: 'changed' }]), ['AIA-E008 lending'])
    assert.deepEqual(changedDeferrals(null, [d]), [], 'no base, nothing to compare')
    const withDeferral = { ...instance, deferrals: [d] }
    assert.deepEqual(fps(checkGitHub(withDeferral, data, { baseDeferrals: [] }).filter((f) => f.code === 'AIA-W011')), ['warning AIA-W011 deferral'])

    data.pullRequest.approvals = ['lead-login']
    assert.deepEqual(w011(data, { readiness: ['lending'], baseConfig: { ...instance.config, version: '0.9' } }), [])
    assert.deepEqual(fps(checkGitHub(withDeferral, data, { baseDeferrals: [] }).filter((f) => f.code === 'AIA-W011')), [])
    // Without lead self-approval, the lead architect may not approve a deferral they opened, but still their hand-off.
    const strict = { ...withDeferral, config: { ...instance.config, review: { lead_self_approval: false } } }
    const found = checkGitHub(strict, data, { baseDeferrals: [], readiness: ['lending'] }).filter((f) => f.code === 'AIA-W011')
    assert.deepEqual(found.map((f) => f.fingerprint), ['AIA-W011 deferral'])
    assert.match(found[0].message, /review\.lead_self_approval does not let @lead-login approve a deferral they open/)
    assert.equal(found[0].deferrable, false)
    // Enforced: an error; ignored: nothing.
    data.pullRequest.approvals = []
    const enforced = { ...instance, config: { ...instance.config, review: { approvals: 'enforced' } } }
    assert.deepEqual(fps(checkGitHub(enforced, data, { readiness: ['lending'] }).filter((f) => f.code === 'AIA-W011')), ['error AIA-W011 hand-off'])
    const ignored = { ...instance, config: { ...instance.config, review: { approvals: 'ignore' } } }
    assert.deepEqual(checkGitHub(ignored, data, { readiness: ['lending'] }).filter((f) => f.code === 'AIA-W011'), [])
})

test('a claimant approving their own decision is recorded as a self-approval (ADR-9, #136)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const adr = { data: { id: 'ADR-42', claimed_by: 'erin' } }
    assert.deepEqual(selfApprovals(instance, { pullRequest: { approvals: ['erin'] } }, [adr]), ['@erin claimed ADR-42; their approval is a self-approval and is not counted (ADR-9).'])
    const lead = { data: { id: 'ADR-43', claimed_by: 'lead-login' } }
    assert.match(selfApprovals(instance, { pullRequest: { approvals: ['lead-login'] } }, [lead])[0], /counted because review\.lead_self_approval allows it/)
    assert.deepEqual(selfApprovals(instance, { pullRequest: { approvals: [] } }, [adr]), [])
})

test('enforced: an approval given before a later change to the ADR or its model lapses (ADR-120, #137)', () => {
    const base = loadInstance(FIXTURE, { validateWithCalm: false })
    const instance = { ...base, config: { ...base.config, review: { approvals: 'enforced' } } }
    const adr3 = instance.adrs.find((a) => a.data.id === 'ADR-3')
    const data = recorded()
    data.pullRequest.approvals = ['lead-login']
    data.pullRequest.approvedBy = [{ name: 'lead-login', by: 'lead-login', via: 'comment', at: '2026-12-01T10:00:00Z' }]
    const w005 = (lastChanges) => checkGitHub(instance, data, { changedAdrs: [adr3], lastChanges }).filter((f) => f.code === 'AIA-W005').length
    assert.equal(w005({}), 0, 'no later change: the approval counts')
    const later = { 'ADR-3': { sha: 'abcdef1234567890', at: '2026-12-01T11:00:00Z' } }
    assert.ok(w005(later) > 0, 'a later change makes it lapse')
    assert.deepEqual(lapsedApprovals(instance, data, [adr3], later), ['The approval of @lead-login for ADR-3 was given before abcdef1, which changed it; approve again (ADR-120).'])
    assert.equal(w005({ 'ADR-3': { sha: 'x', at: '2026-12-01T09:00:00Z' } }), 0, 'an earlier change does not')
    // Only under enforcement.
    assert.ok(!checkGitHub(base, data, { changedAdrs: [adr3], lastChanges: later }).some((f) => f.code === 'AIA-W005'))
    assert.deepEqual(lapsedApprovals(base, data, [adr3], later), [])
})

test('enforced: a notice when the rules for main do not require aia-verify (ADR-120, #137)', () => {
    const base = loadInstance(FIXTURE, { validateWithCalm: false })
    const enforced = { ...base, config: { ...base.config, review: { approvals: 'enforced' } } }
    assert.match(rulesetNotice(enforced, { requiredChecks: ['build'] }), /do not require the aia-verify check/)
    assert.equal(rulesetNotice(enforced, { requiredChecks: ['aia-verify'] }), null)
    assert.equal(rulesetNotice(enforced, { requiredChecks: null }), null, 'unknown: no notice')
    assert.equal(rulesetNotice(base, { requiredChecks: [] }), null, 'only when enforced')
})

test('missing approvals say whom to ask, and consulted experts are listed (ADR-120, #135)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const adr3 = instance.adrs.find((a) => a.data.id === 'ADR-3')
    const w005 = checkGitHub(instance, recorded(), { changedAdrs: [adr3] }).filter((f) => f.code === 'AIA-W005')
    assert.ok(w005.length)
    for (const f of w005) assert.deepEqual(f.ask, [f.ids[1]])
    const hand = checkGitHub(instance, recorded(), { changedAdrs: [], readiness: ['lending'] }).find((f) => f.code === 'AIA-W011')
    assert.deepEqual(hand.ask, ['lead-login'])
    // A discipline of an element the ADR names, made consulted-only.
    const named = ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => adr3.data[k] ?? [])
    const node = [...instance.doc.nodes, ...(instance.doc.flows ?? [])].find((n) => named.includes(n['unique-id']) && (n.metadata?.labels ?? []).some((l) => l.startsWith('discipline::')))
    const d = node.metadata.labels.find((l) => l.startsWith('discipline::')).slice(12)
    const consultedInstance = { ...instance, config: { ...instance.config, review: { consulted_only: [d] } } }
    const people = consultedExperts(consultedInstance, recorded(), [adr3])
    assert.ok(people.length && people.every((p) => p.discipline === d))
    assert.deepEqual(consultedExperts(instance, recorded(), [adr3]), [], 'none without consulted_only')
    assert.deepEqual(consultedExperts({ ...consultedInstance, config: { ...consultedInstance.config, review: { consulted_only: [d], approvals: 'ignore' } } }, recorded(), [adr3]), [])
})

test('a missing approval of someone whose dissent is recorded says so (ADR-119)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const adr3 = instance.adrs.find((a) => a.data.id === 'ADR-3')
    const first = checkGitHub(instance, recorded(), { changedAdrs: [adr3] }).find((f) => f.code === 'AIA-W005')
    const login = first.ids[1]
    const withDissent = { ...adr3, data: { ...adr3.data, dissent: [login] } }
    const f = checkGitHub(instance, recorded(), { changedAdrs: [withDissent] }).find((x) => x.code === 'AIA-W005' && x.ids[1] === login)
    assert.match(f.message, /their dissent is recorded in the ADR \(ADR-119\)$/)
    assert.equal(f.fingerprint, first.fingerprint, 'deferrals still match')
})

test('a missing approval of a name without a login asks for a facilitator, even when the name looks like a login (#144)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const adr3 = instance.adrs.find((a) => a.data.id === 'ADR-3')
    const login = checkGitHub(instance, recorded(), { changedAdrs: [adr3] }).find((f) => f.code === 'AIA-W005').ids[1]
    const d = Object.entries(instance.config.roles.disciplines).find(([, l]) => l.includes(login))[0]
    const renamed = { ...instance, config: { ...instance.config, roles: { ...instance.config.roles, disciplines: { ...instance.config.roles.disciplines, [d]: [{ name: 'Olu' }] } } } }
    const f = checkGitHub(renamed, recorded(), { changedAdrs: [adr3] }).find((x) => x.code === 'AIA-W005' && x.ids[1] === 'Olu')
    assert.ok(f, 'Olu is asked')
    assert.match(f.message, /needs the approval of Olu \(through a facilitator\)/)
})

test('a pull request behind its base says to catch up (#150)', async () => {
    const { behindNotice } = await import('../src/verify/github-checks.mjs')
    assert.equal(behindNotice({ pullRequest: { base: 'main', behindBy: 2 } }), '`main` moved on by 2 commits since this branch: run /aia:catchup and push before merging.')
    assert.match(behindNotice({ pullRequest: { base: 'main', behindBy: 1 } }), /by 1 commit since/)
    assert.equal(behindNotice({ pullRequest: { base: 'main', behindBy: 0 } }), null)
    assert.equal(behindNotice({ pullRequest: null }), null)
})
