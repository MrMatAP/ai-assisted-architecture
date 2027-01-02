import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { migrateLayout, movedPath, oldLayout } from '../src/layout.mjs'
import { verify } from '../src/verify/engine.mjs'
import { commit, copyFixture, gitInit, sh } from './helpers.mjs'

test('paths of the old layout map to src/, drafted/ and generated/ (ADR-106)', () => {
    assert.equal(movedPath('docs/architecture/arc42/01-introduction-and-goals.md'), 'generated/architecture/01-introduction-and-goals.md')
    assert.equal(movedPath('docs/architecture/calm/architecture.json'), 'generated/calm/architecture.json')
    assert.equal(movedPath('docs/model/nodes/lending.json'), 'drafted/model/nodes/lending.json')
    assert.equal(movedPath('docs/arc42/assets/map.svg'), 'src/architecture/assets/map.svg')
    assert.equal(movedPath('docs/deferrals.yml'), 'src/deferrals.yml')
    assert.equal(movedPath('docs/agents/domain.md'), '.aia/agents/domain.md')
    assert.equal(movedPath('docs/adrs.md'), null)
    assert.equal(movedPath('GLOSSARY.md'), null)
})

/** The fixture, moved back to the layout before ADR-106, in a repository. */
function oldInstance(t) {
    const dir = copyFixture(t)
    const back = [['drafted/model', 'docs/model'], ['drafted/specs', 'docs/specs'], ['drafted/views', 'docs/views'], ['drafted/adr', 'docs/adr'], ['src/architecture', 'docs/arc42'], ['generated', 'docs/architecture']]
    // Contract Proposals came after ADR-106 (ADR-161): an instance before it had none.
    rmSync(join(dir, 'drafted/contracts'), { recursive: true, force: true })
    gitInit(dir)
    mkdirSync(join(dir, 'docs'), { recursive: true })
    for (const [from, to] of back) if (existsSync(join(dir, from))) sh(dir, 'git', 'mv', from, to)
    if (existsSync(join(dir, 'docs/architecture/architecture'))) sh(dir, 'git', 'mv', 'docs/architecture/architecture', 'docs/architecture/arc42')
    sh(dir, 'git', 'clean', '-fdq')
    commit(dir, 'old layout')
    return dir
}

test('an old layout is refused with one error, and migrating it moves every folder with git (ADR-106)', (t) => {
    const dir = oldInstance(t)
    assert.ok(oldLayout(dir))
    const before = verify(dir, { validateWithCalm: false })
    assert.deepEqual(before.findings.map((f) => f.code), ['AIA-E017'])
    const made = migrateLayout(dir)
    assert.ok(made.some(([f, to]) => f === 'docs/architecture' && to === 'generated'))
    assert.ok(made.some(([f, to]) => f === 'generated/arc42' && to === 'generated/architecture'))
    for (const p of ['drafted/model/nodes', 'drafted/adr', 'src/architecture', 'generated/architecture', 'generated/calm']) assert.ok(existsSync(join(dir, p)), p)
    assert.ok(!existsSync(join(dir, 'docs')), 'docs/ is removed once empty')
    assert.equal(oldLayout(dir), false)
    assert.match(sh(dir, 'git', 'status', '--short'), /^R {2}docs\/model\//m)
})

test('the upgrade pull request compares as no change: moves are not changes, and the base is read in the new layout (ADR-106)', (t) => {
    const dir = oldInstance(t)
    sh(dir, 'git', 'branch', 'base')
    migrateLayout(dir)
    commit(dir, 'move to the ADR-106 layout')
    const r = verify(dir, { base: 'base', validateWithCalm: false })
    const codes = new Set(r.findings.filter((f) => !f.onBase).map((f) => f.code))
    for (const c of ['AIA-E003', 'AIA-E002', 'AIA-E017', 'AIA-W005']) assert.ok(!codes.has(c), `${c} on a pure move`)
})
