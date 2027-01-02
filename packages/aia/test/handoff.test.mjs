import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { bumpVersion, setHandoff } from '../src/handoff.mjs'
import { parseSpec } from '../src/specs.mjs'
import { verify } from '../src/verify/engine.mjs'
import { copyFixture, FIXTURE } from './helpers.mjs'
import { writeFileSync } from 'node:fs'

test('hand-off writes owners and handed_off and keeps the rest of the spec', () => {
    const text = readFileSync(join(FIXTURE, 'drafted/specs/components/lending.md'), 'utf8')
    const out = setHandoff(text, { date: '2026-12-27', engineering: 'eng-login', runtime: { ops_team: 'Lending operations' } })
    const s = parseSpec(out)
    assert.equal(s.data.handed_off, '2026-12-27')
    assert.equal(s.data.owners.engineering, 'eng-login')
    assert.equal(s.data.owners.runtime.ops_team, 'Lending operations')
    assert.equal(s.data.owners.runtime.hotline, null)
    assert.equal(out.slice(out.indexOf('## User stories')), text.slice(text.indexOf('## User stories')))
})

test('a handed-off element passes the readiness check once its owners are set', (t) => {
    const dir = copyFixture(t)
    const f = join(dir, 'drafted/specs/components/lending.md')
    writeFileSync(f, setHandoff(readFileSync(f, 'utf8'), { date: '2026-12-27', engineering: 'eng-login' }))
    const r = verify(dir, { readiness: ['lending'], validateWithCalm: false })
    assert.ok(!r.findings.some((x) => x.code === 'AIA-E014' && x.ids.includes('criterion-6')), JSON.stringify(r.findings))
})

test('version bumps', () => {
    assert.equal(bumpVersion('1.4', 'minor'), '1.5')
    assert.equal(bumpVersion('1.4', 'major'), '2.0')
    assert.throws(() => bumpVersion('1.4', 'micro'))
})
