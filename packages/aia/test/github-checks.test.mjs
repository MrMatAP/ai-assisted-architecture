import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { approvalMode, approversOf, checkGitHub, ignoredApprovals } from '../src/verify/github-checks.mjs'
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
    editJson(join(dir, 'docs/model/nodes/members-db.json'), (n) => {
        n.metadata = { ...(n.metadata ?? {}), labels: ['discipline::privacy'] }
    })
    editText(join(dir, 'docs/specs/components/lending.md'), (s) => s.replace(/^owners:/m, 'handed_off: 2026-12-20\nowners:').replace('engineering: null', 'engineering: eng-login'))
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
    editJson(join(dir, 'docs/model/nodes/members-db.json'), (n) => {
        n.metadata = { ...(n.metadata ?? {}), labels: ['discipline::operations'] }
    })
    assert.deepEqual(approversOf(loadInstance(dir, { validateWithCalm: false }), 'members-db'), ['ops-login'], 'counted by default')
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { consulted_only: ['operations'] }
    })
    assert.deepEqual(approversOf(loadInstance(dir, { validateWithCalm: false }), 'members-db'), ['lead-login'], 'falls back to the lead architect')
    editJson(join(dir, 'docs/model/nodes/members-db.json'), (n) => {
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
    assert.deepEqual(r.approvedBy.find((a) => a.name === 'Jane Example'), { name: 'Jane Example', by: 'fac', via: 'comment' })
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
    assert.deepEqual(w009(['docs/adr/0001-x.md']), [], 'not touched')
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
    editText(join(dir, 'docs/specs/components/lending.md'), (s) => s.replace('engineering: null', 'engineering: gone-login'))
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
