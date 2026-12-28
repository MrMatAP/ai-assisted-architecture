import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { approversOf, checkGitHub } from '../src/verify/github-checks.mjs'
import { fetchGitHubData } from '../src/verify/github-data.mjs'
import { loadInstance } from '../src/verify/checks.mjs'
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
        c.review = { enforce: true }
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

test('review.enforce makes a missing approval an error', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { enforce: true }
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

test('a change of the lead architect needs one approval, both with review.enforce (ADR-72)', (t) => {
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
        c.review = { enforce: true }
    })
    assert.deepEqual(fps(handover(data)), ['error AIA-W008 lead-login new-lead'], 'both are needed with enforcement')
    data.pullRequest.approvals = ['lead-login', 'new-lead']
    assert.deepEqual(handover(data), [])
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
