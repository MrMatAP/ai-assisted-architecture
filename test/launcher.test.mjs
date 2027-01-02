import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const LAUNCHER = fileURLToPath(new URL('../plugins/aia/scripts/aia.mjs', import.meta.url))
const TOOLING = fileURLToPath(new URL('../packages/aia', import.meta.url))

function instance(config) {
    const dir = mkdtempSync(join(tmpdir(), 'aia-launcher-'))
    if (config) writeFileSync(join(dir, 'aia.json'), JSON.stringify(config))
    return dir
}

function launch(dir, args, env = {}) {
    return spawnSync(process.execPath, [LAUNCHER, '--project', dir, ...args], {
        encoding: 'utf8',
        env: { ...process.env, ...env }
    })
}

test('reports the pinned release and where the tooling comes from', (t) => {
    const dir = instance({ version: '2.1', methodology: '1.4.0' })
    t.after(() => rmSync(dir, { recursive: true }))
    const r = launch(dir, ['launcher'])
    assert.equal(r.status, 0, r.stderr)
    const info = JSON.parse(r.stdout)
    assert.equal(info.pinned, '1.4.0')
    assert.equal(info.tooling, 'https://github.com/MrMatAP/ai-assisted-architecture/releases/download/v1.4.0/mrmatap-aia-1.4.0.tgz')
})

test('falls back to the plugin release outside an instance, with a warning', (t) => {
    const dir = instance()
    t.after(() => rmSync(dir, { recursive: true }))
    const r = launch(dir, ['launcher'])
    assert.equal(r.status, 0, r.stderr)
    assert.equal(JSON.parse(r.stdout).pinned, null)
    assert.match(r.stderr, /no aia\.json/)
})

test('rejects a methodology pin that is not an exact release', (t) => {
    const dir = instance({ methodology: '^1.4' })
    t.after(() => rmSync(dir, { recursive: true }))
    const r = launch(dir, ['launcher'])
    assert.equal(r.status, 2)
    assert.match(r.stderr, /must be an exact release/)
})

test('runs a local tooling checkout and passes arguments and exit code through', (t) => {
    const dir = instance({ methodology: '1.4.0' })
    t.after(() => rmSync(dir, { recursive: true }))
    const ok = launch(dir, ['--version'], { AIA_TOOLING_PATH: TOOLING })
    assert.equal(ok.status, 0, ok.stderr)
    assert.match(ok.stdout.trim(), /^\d+\.\d+\.\d+/)
    const bad = launch(dir, ['nonsense'], { AIA_TOOLING_PATH: TOOLING })
    assert.equal(bad.status, 2)
})

test('a checkout behind origin/main is told to pull, not to reinstall an older plugin (#146)', async () => {
    const { mismatchWarning } = await import('../plugins/aia/scripts/aia.mjs')
    const behind = mismatchWarning('0.1.95', '0.1.40', '0.1.95')
    assert.match(behind, /this checkout pins 0\.1\.40, but origin\/main pins 0\.1\.95/)
    assert.match(behind, /git pull --ff-only/)
    assert.doesNotMatch(behind, /reinstall/)
    assert.match(mismatchWarning('0.1.95', '0.1.40', '0.1.40'), /reinstall it from this pin/)
    assert.match(mismatchWarning('0.1.95', '0.1.40'), /reinstall it from this pin/)
})
