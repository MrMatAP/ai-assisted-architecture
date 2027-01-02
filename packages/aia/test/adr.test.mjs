import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { branchKind, draftAdr, pullRequestText } from '../src/adr.mjs'
import { splitFrontMatter } from '../src/frontmatter.mjs'
import { parseResolution } from '../src/resolution.mjs'
import { verify } from '../src/verify/engine.mjs'
import { commit, copyFixture, gitInit, sh } from './helpers.mjs'

const RESOLUTION = parseResolution(`## Resolution
### Decision
1. Loans end after four weeks. A due date lets reminders go out.
### Elements
- introduces: none
- changes: lending
- removes: none
- concerns: borrow-book
### User stories
None
### Alternatives
- Open-ended loans: books would never come back.
### Follow-ups
None
### Contributors
- lead-login
- carol-login
- { name: Jane Example, via: carol-login }
`)

const draft = () => draftAdr({ issue: 42, title: 'Loans end after four weeks', date: '2026-12-27', author: 'patron-login', claimedBy: 'lead-login', resolution: RESOLUTION })

test('an ADR drafted from a resolution has the ADR-4 identity and front-matter', () => {
    const d = draft()
    assert.equal(d.id, 'ADR-42')
    assert.equal(d.file, 'drafted/adr/0042-loans-end-after-four-weeks.md')
    const { data, body } = splitFrontMatter(d.text)
    assert.deepEqual(data.contributors, ['carol-login', { name: 'Jane Example', via: 'carol-login' }])
    assert.deepEqual(data.changes, ['lending'])
    assert.deepEqual(data.introduces, [])
    assert.equal(data.claimed_by, 'lead-login')
    assert.match(body, /^# Loans end after four weeks$/m)
    assert.match(body, /## Considered Options\n\n- Open-ended loans/)
    assert.match(d.text, /^contributors: \[carol-login, \{ name: Jane Example, via: carol-login \}\]$/m)
})

test('branch kinds follow ADR-14', () => {
    assert.deepEqual(branchKind('aia/42-loan-period'), { kind: 'decision', issue: 42, part: null, slug: 'loan-period' })
    assert.equal(branchKind('aia/42.2-loan-period').part, 2)
    assert.equal(branchKind('aia/fix-typo').kind, 'fix')
    assert.equal(branchKind('aia/version-1.2').version, '1.2')
    assert.equal(branchKind('feature/x'), null)
    assert.deepEqual(branchKind('aia/bootstrap-settings-20270101'), { kind: 'bootstrap', settings: '20270101' })
    assert.deepEqual(branchKind('aia/upgrade-0.2.0'), { kind: 'bootstrap', upgrade: '0.2.0' })
    assert.equal(branchKind('aia/upgrade-0.2'), null)
})

test('the pull request reads as the squash commit ADR-14 shows, and the drafted ADR verifies', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'branch', 'base')
    sh(dir, 'git', 'switch', '-q', '-c', 'aia/42-loan-period')
    const d = draft()
    writeFileSync(join(dir, d.file), d.text)
    commit(dir, 'ADR-42')
    const r = verify(dir, { base: 'base', branch: 'aia/42-loan-period', validateWithCalm: false })
    assert.equal(r.summary.errors, 0, JSON.stringify(r.findings))
    const pr = pullRequestText(dir, { branch: 'aia/42-loan-period', base: 'base', verify: r, users: { 'carol-login': { id: 7, name: 'Carol' } } })
    assert.equal(pr.title, 'ADR-42: Loans end after four weeks')
    const lines = pr.body.split('\n')
    assert.equal(lines[0], 'Closes #42')
    assert.ok(lines.includes('Co-authored-by: lead-login <lead-login@users.noreply.github.com>'))
    assert.ok(lines.includes('Co-authored-by: Carol <7+carol-login@users.noreply.github.com>'))
    assert.ok(!pr.body.includes('Jane'), 'contributors without a login are credited in the ADR only')
    assert.match(pullRequestText(dir, { branch: 'aia/42-loan-period', base: 'base', last: false }).body, /^Refs #42/)
    assert.equal(pullRequestText(dir, { branch: 'aia/fix-broken-link', base: 'base' }).title, 'Fix: broken link')
})

test('bootstrap, reconfiguration and upgrade pull requests have a body (#99)', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'branch', 'base')
    const up = pullRequestText(dir, { branch: 'aia/upgrade-0.1.79', base: 'base' })
    assert.equal(up.title, 'Upgrade to methodology v0.1.79')
    assert.match(up.body, /^Moves the instance to methodology v0\.1\.79 \(ADR-23\)/)
    assert.match(up.body, /updates their agent's plugin to v0\.1\.79/)
    const settings = pullRequestText(dir, { branch: 'aia/bootstrap-settings-20270101', base: 'base', description: 'add accessibility' })
    assert.equal(settings.title, 'Reconfigure the instance: add accessibility')
    assert.match(settings.body, /^Changes the configuration/)
    assert.match(pullRequestText(dir, { branch: 'aia/bootstrap', base: 'base' }).body, /^Sets up the instance/)
})

test('the pull request lists the objections the participant went on despite (ADR-119)', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'branch', 'base')
    const objections = { issue: 42, unsettled: [{ by: 'privacy-login', disciplines: ['privacy'], reason: 'renewals leak reading habits.' }] }
    const body = pullRequestText(dir, { branch: 'aia/fix-typo', base: 'base', objections }).body
    assert.match(body, /\*\*Unsettled objections:\*\*\n- @privacy-login \(privacy\): renewals leak reading habits\. \(objection to the resolution on #42\)/)
})

test('the pull request body carries no verify counts, which only the check keeps current (#151)', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'branch', 'base')
    const body = pullRequestText(dir, { branch: 'aia/fix-typo', base: 'base', verify: { summary: { errors: 0, warnings: 7, advice: 0 }, readiness: [] } }).body
    assert.doesNotMatch(body, /warning\(s\)|aia verify:/)
})
