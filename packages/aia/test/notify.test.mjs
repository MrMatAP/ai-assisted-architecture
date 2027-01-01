import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { notifyComment } from '../src/commands/notify.mjs'
import { loadInstance } from '../src/verify/checks.mjs'
import { verify } from '../src/verify/engine.mjs'
import { commit, copyFixture, editJson, editText, gitInit, sh, FIXTURE } from './helpers.mjs'

const instance = loadInstance(FIXTURE, { validateWithCalm: false })

test('a taxonomy label mentions the people it concerns, once', () => {
    assert.match(notifyComment(instance, 'discipline::privacy'), /@privacy-login: your input is needed on this question/)
    assert.match(notifyComment(instance, 'component::lending'), /@lead-login/)
    assert.match(notifyComment(instance, 'component::returns'), /@lead-login/, 'a proposed label goes to the lead architect')
    assert.equal(notifyComment(instance, 'discipline::privacy', ['@privacy-login']), null)
    assert.equal(notifyComment(instance, 'wayfinder:grilling'), null)
})

test('experts without a login are listed by name', (t) => {
    const dir = copyFixture(t)
    editJson(join(dir, 'aia.json'), (c) => {
        c.roles.disciplines.privacy.push({ name: 'Jane Example' })
    })
    assert.match(notifyComment(loadInstance(dir, { validateWithCalm: false }), 'discipline::privacy'), /Without a GitHub login: Jane Example/)
})

test('readiness "auto" checks the elements this change hands off', (t) => {
    const dir = copyFixture(t)
    gitInit(dir)
    sh(dir, 'git', 'branch', 'base')
    editText(join(dir, 'docs/specs/components/lending.md'), (s) => s.replace(/^owners:/m, 'handed_off: 2026-12-20\nowners:'))
    commit(dir, 'hand off lending')
    const r = verify(dir, { base: 'base', branch: 'handoff/lending', readiness: 'auto', validateWithCalm: false })
    assert.deepEqual(r.readiness, ['lending'])
    assert.ok(r.findings.some((f) => f.code === 'AIA-E014' && f.ids[0] === 'lending'))
})
