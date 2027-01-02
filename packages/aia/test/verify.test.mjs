import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { verify } from '../src/verify/engine.mjs'
import { CODES } from '../src/verify/codes.mjs'
import { checkAdrReferences } from '../src/verify/checks.mjs'
import { copyFixture, editJson, editText, FIXTURE, gitInit, commit, sh } from './helpers.mjs'

const fast = { validateWithCalm: false }
const codes = (r) => r.findings.map((f) => `${f.severity} ${f.fingerprint}`)
const has = (r, sev, prefix) => r.findings.some((f) => f.severity === sev && f.fingerprint.startsWith(prefix))

test('the library fixture verifies clean', () => {
    const r = verify(FIXTURE)
    assert.deepEqual(codes(r), [])
})

test('E001: a dangling reference', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'drafted/model/relationships/loans-to-db.json'), (r) => (r['relationship-type'].connects.destination.node = 'gone'))
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E001'))
})

test('E004: an internal node in no component, and in two', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'drafted/model/relationships/catalogue-composition.json'), (r) => r['relationship-type']['composed-of'].nodes.push('loans-db'))
    editJson(join(dir, 'drafted/model/relationships/membership-composition.json'), (r) => (r['relationship-type']['composed-of'].nodes = ['members-api']))
    const r = verify(dir, fast)
    assert.ok(has(r, 'error', 'AIA-E004 loans-db'))
    assert.ok(has(r, 'error', 'AIA-E004 members-db'))
})

test('E005: two elements whose names give the same label', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'drafted/model/nodes/catalogue.json'), (n) => (n.name = 'Lending'))
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E005'))
})

test('E006: an ADR naming an element that does not exist', (t) => {
    const dir = copyFixture(t)
    editText(join(dir, 'drafted/adr/0003-borrowing-needs-membership.md'), (s) => s.replace('concerns: []', 'concerns: [reading-room]'))
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E006 ADR-3 reading-room'))
})

test('E007: a fragment not in canonical form', (t) => {
    const dir = copyFixture(t)
    writeFileSync(join(dir, 'drafted/model/nodes/loans.json'), JSON.stringify({ name: 'Loans service', 'unique-id': 'loans', 'node-type': 'service', description: 'Records loans' }))
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E007 loans'))
})

test('E008 and E009: a missing spec source and traces that do not resolve', (t) => {
    const dir = copyFixture(t)
    rmSync(join(dir, 'drafted/specs/components/membership.md'))
    editText(join(dir, 'drafted/specs/components/lending.md'), (s) => s.replace('*From:* ADR-3', '*From:* ADR-9').replace('borrow-book/R-1', 'borrow-book/R-7'))
    const r = verify(dir, fast)
    assert.ok(has(r, 'error', 'AIA-E008 membership'))
    assert.ok(r.findings.filter((f) => f.fingerprint === 'AIA-E009 lending/R-1').length >= 2)
    assert.ok(has(r, 'warning', 'AIA-W001 borrow-book/R-1'))
})

test('E011: a discipline not on the roster', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => (c.roles.disciplines = { security: [] }))
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E011 members-api privacy'))
})

test('E012, E013 and W003: directives and views', (t) => {
    const dir = copyFixture(t)
    editText(join(dir, 'src/architecture/03-context-and-scope.md'), (s) => s + '\n<!-- aia:context-map -->\n<!-- aia:view nowhere -->\n')
    writeFileSync(join(dir, 'drafted/views/ghost.json'), JSON.stringify({ select: { ids: ['reading-room'] } }))
    const r = verify(dir, fast)
    assert.ok(has(r, 'error', 'AIA-E012 src/architecture/03-context-and-scope.md context-map'))
    assert.ok(has(r, 'error', 'AIA-E012 src/architecture/03-context-and-scope.md view nowhere'))
    assert.ok(has(r, 'error', 'AIA-E013 ghost reading-room'))
    assert.ok(has(r, 'warning', 'AIA-W003 ghost'))
})

test('W004: an empty narrative-led section; a generated-led one needs none (ADR-106)', (t) => {
    const dir = copyFixture(t)
    writeFileSync(join(dir, 'src/architecture/02-constraints.md'), '<!-- prompts only -->\n')
    writeFileSync(join(dir, 'src/architecture/07-deployment-view.md'), '<!-- prompts only -->\n')
    const r = verify(dir, fast)
    assert.ok(has(r, 'warning', 'AIA-W004 src/architecture/02-constraints.md'))
    assert.ok(!has(r, 'warning', 'AIA-W004 src/architecture/07-deployment-view.md'), '§7 is generated-led')
})

test('W004 already on main is one information line; a pull request that empties a narrative still warns (ADR-106)', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    writeFileSync(join(dir, 'src/architecture/02-constraints.md'), '<!-- prompts only -->\n')
    commit(dir, 'an unwritten §2 on main')
    sh(dir, 'git', 'branch', 'base')
    writeFileSync(join(dir, 'src/architecture/04-solution-strategy.md'), '<!-- emptied -->\n')
    commit(dir, 'empties §4')
    const r = verify(dir, { ...fast, base: 'base' })
    assert.ok(!has(r, 'warning', 'AIA-W004 src/architecture/02-constraints.md'), 'not a warning again')
    assert.ok(r.info.includes('Not yet written: §2 Constraints (ADR-106).'), r.info.join('\n'))
    assert.ok(has(r, 'warning', 'AIA-W004 src/architecture/04-solution-strategy.md'), 'the pull request made this gap')
})

test('a deferral turns a deferrable error into a warning; a stale one is reported', (t) => {
    const dir = copyFixture(t)
    rmSync(join(dir, 'drafted/specs/components/membership.md'))
    writeFileSync(join(dir, 'src/deferrals.yml'), '- finding: AIA-E008 membership\n  issue: 57\n  reason: Written with the membership decision.\n- finding: AIA-E008 nothing\n  issue: 58\n  reason: stale\n')
    const r = verify(dir, fast)
    const f = r.findings.find((x) => x.fingerprint === 'AIA-E008 membership')
    assert.equal(f.severity, 'warning')
    assert.equal(f.deferred.issue, 57)
    assert.ok(has(r, 'warning', 'AIA-W002 AIA-E008 nothing'))
    assert.equal(r.summary.errors, 0)
})

test('a non-deferrable error stays an error when deferred', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'drafted/model/relationships/membership-composition.json'), (r) => (r['relationship-type']['composed-of'].nodes = ['members-api']))
    writeFileSync(join(dir, 'src/deferrals.yml'), '- finding: AIA-E004 members-db\n  issue: 5\n  reason: no\n')
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E004 members-db'))
})

test('against main: findings already there are warnings; introduced ones are errors', (t) => {
    const dir = copyFixture(t)
    rmSync(join(dir, 'drafted/specs/components/membership.md'))
    gitInit(dir)
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/7-reading-room')
    rmSync(join(dir, 'drafted/specs/components/catalogue.md'))
    commit(dir)
    const r = verify(dir, { ...fast, base: 'main' })
    assert.ok(has(r, 'warning', 'AIA-E008 membership'))
    assert.ok(r.findings.find((f) => f.fingerprint === 'AIA-E008 membership').onBase)
    assert.ok(has(r, 'error', 'AIA-E008 catalogue'))
})

test('E002 and E003: outputs edited by hand, and a structural change without an ADR', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/fix-wording')
    mkdirSync(join(dir, 'generated'), { recursive: true })
    writeFileSync(join(dir, 'generated/index.md'), '# edited\n')
    editJson(join(dir, 'drafted/model/relationships/loans-to-payments.json'), (r) => (r['relationship-type'].connects.destination.node = 'notifier'))
    const r = verify(dir, { ...fast, base: 'main' })
    assert.ok(has(r, 'error', 'AIA-E002 generated/index.md'))
    const e3 = r.findings.find((f) => f.code === 'AIA-E003')
    assert.match(e3.message, /a fix may not change structure/)
    assert.ok(!has(verify(dir, { ...fast, base: 'main', branch: 'integration/20270101T000000' }), 'error', 'AIA-E002'))
})

test('a name change alone is not structural', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/fix-name')
    editJson(join(dir, 'drafted/model/nodes/loans.json'), (n) => (n.description = 'Records and renews loans'))
    assert.ok(!has(verify(dir, { ...fast, base: 'main' }), 'error', 'AIA-E003'))
})

test('E010: version lower than the latest release', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'tag', 'v1.2.40')
    assert.ok(has(verify(dir, fast), 'error', 'AIA-E010 1.0'))
})

test('E014: readiness criteria for a hand-off', (t) => {
    const dir = copyFixture(t)
    const r = verify(dir, { ...fast, readiness: ['lending', 'borrow-book'] })
    assert.ok(has(r, 'error', 'AIA-E014 lending criterion-6'))
    assert.ok(has(r, 'error', 'AIA-E014 borrow-book criterion-7 catalogue'))
    assert.ok(has(r, 'error', 'AIA-E014 lending criterion-5 loans-to-payments'))
    assert.ok(!r.findings.some((f) => f.fingerprint.includes('patron-uses-portal')))
})

test('every finding code is documented in docs/findings.md', async () => {
    const { readFileSync } = await import('node:fs')
    const { fileURLToPath } = await import('node:url')
    const doc = readFileSync(fileURLToPath(new URL('../../../docs/findings.md', import.meta.url)), 'utf8')
    for (const code of Object.keys(CODES)) assert.match(doc, new RegExp(`\\| \`${code}\` \\|`))
})

test('a change that touches a handed-off element notes its engineer and runtime contacts (ADR-9, #95)', (t) => {
    const dir = copyFixture(t)
    editText(join(dir, 'drafted/specs/components/lending.md'), (s) => s
        .replace('engineering: null', 'engineering: dave-login')
        .replace('runtime: { ops_team: null, ops_head: null, hotline: null }', 'runtime: { ops_team: Lending ops, ops_head: null, hotline: null }')
        .replace('kind: component', 'kind: component\nhanded_off: 2026-12-20'))
    gitInit(dir)
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/8-loan-limit')
    editText(join(dir, 'drafted/specs/components/lending.md'), (s) => s.replace('## Notes', '## Notes\n\nA patron borrows at most five books.'))
    commit(dir)
    const r = verify(dir, { ...fast, base: 'main' })
    assert.deepEqual(r.info, ['`lending` is handed off (since 2026-12-20): engineer @dave-login; Ops team Lending ops, Ops head Head of operations, hotline +00 000 000.'])
    assert.deepEqual(r.github, { ran: false, reason: 'not requested (pass --github)' })
    assert.deepEqual(verify(dir, { ...fast }).info, [], 'without a base nothing is touched')
})

test('W010: a boundary relationship the change touches, without a protocol or a specification (ADR-98)', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/9-late-fees')
    const rel = join(dir, 'drafted/model/relationships/loans-to-payments.json')
    editJson(rel, (r) => {
        r.description = 'Charges late fees and refunds'
    })
    commit(dir)
    const w010 = () => verify(dir, { ...fast, base: 'main' }).findings.filter((f) => f.code === 'AIA-W010')
    const found = w010()
    assert.deepEqual(found.map((f) => `${f.severity} ${f.fingerprint}`), ['warning AIA-W010 loans-to-payments'])
    assert.equal(found[0].message, "boundary relationship 'loans-to-payments' of 'lending' lacks a metadata.specification or metadata.realization; hand-off will require it")
    assert.equal(found[0].deferrable, false)
    editJson(rel, (r) => {
        r.metadata = { specification: 'https://example.invalid/payments.yaml' }
    })
    commit(dir)
    assert.deepEqual(w010(), [], 'complete now')
    assert.ok(!verify(dir, { ...fast }).findings.some((f) => f.code === 'AIA-W010'), 'nothing without a base')
})

test('removing the Claude Code pin is noted as information (ADR-77, #99)', (t) => {
    const dir = copyFixture(t)
    mkdirSync(join(dir, '.claude'), { recursive: true })
    writeFileSync(join(dir, '.claude/settings.json'), JSON.stringify({ extraKnownMarketplaces: { aia: { source: {} } } }))
    gitInit(dir)
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/fix-drop-pin')
    assert.ok(!verify(dir, { ...fast, base: 'main' }).info.some((i) => /pin/.test(i)), 'nothing while the pin is there')
    rmSync(join(dir, '.claude/settings.json'))
    commit(dir)
    const notes = verify(dir, { ...fast, base: 'main' }).info.filter((i) => /pin/.test(i))
    assert.deepEqual(notes, ['The Claude Code pin in `.claude/settings.json` is removed: participants using Claude Code install the aia plugin themselves, at the release in aia.json (ADR-77).'])
})

test('with approvals ignored, verify says so once; review.enforce is a deprecation notice (ADR-120)', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { approvals: 'ignore' }
    })
    assert.ok(verify(dir, fast).info.includes('No approvals were sought: `review.approvals` is `ignore` (ADR-120).'))
    editJson(join(dir, 'aia.json'), (c) => {
        c.review = { enforce: true }
    })
    const r = verify(dir, fast)
    assert.ok(!r.info.some((i) => /No approvals/.test(i)))
    assert.deepEqual(r.notices.filter((n) => /deprecated/.test(n)), ['review.enforce is deprecated: it reads as review.approvals "enforced"; /aia:bootstrap rewrites it (ADR-120).'])
})

test('the last change of an ADR or its model leaves merges out (ADR-120, #137)', async (t) => {
    const { lastChangesOf } = await import('../src/verify/engine.mjs')
    const { loadInstance } = await import('../src/verify/checks.mjs')
    const dir = copyFixture(t)
    gitInit(dir)
    const mergeBase = sh(dir, 'git', 'rev-parse', 'HEAD').trim()
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/3-x')
    const adr3 = loadInstance(dir, { validateWithCalm: false }).adrs.find((a) => a.data.id === 'ADR-3')
    assert.deepEqual(lastChangesOf(dir, mergeBase, [adr3]), {}, 'nothing changed yet')
    const named = ['introduces', 'changes', 'removes', 'concerns'].flatMap((k) => adr3.data[k] ?? [])[0]
    editJson(join(dir, `drafted/model/nodes/${named}.json`), (n) => {
        n.description = 'changed after the approval'
    })
    commit(dir, 'change a named element')
    const head = sh(dir, 'git', 'rev-parse', 'HEAD').trim()
    assert.equal(lastChangesOf(dir, mergeBase, [adr3])['ADR-3'].sha, head)
})


test('AIA-W012: an ADR that introduces what an earlier ADR introduced, unless it was removed in between (#148)', () => {
    const adr = (id, data) => ({ file: `drafted/adr/${id}.md`, data: { id, introduces: [], changes: [], removes: [], concerns: [], ...data } })
    const doc = { nodes: [{ 'unique-id': 'notifier' }], relationships: [], flows: [] }
    const run = (adrs) => checkAdrReferences({ doc, adrs }).filter((f) => f.code === 'AIA-W012')
    const twice = run([adr('ADR-4', { introduces: ['notifier'] }), adr('ADR-9', { introduces: ['notifier'] })])
    assert.deepEqual(twice.map((f) => f.ids), [['ADR-9', 'notifier']])
    assert.match(twice[0].message, /ADR-9 introduces 'notifier', which ADR-4 already introduced; list it under changes/)
    assert.deepEqual(run([adr('ADR-4', { introduces: ['notifier'] }), adr('ADR-6', { removes: ['notifier'] }), adr('ADR-9', { introduces: ['notifier'] })]), [])
})
