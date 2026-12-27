import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const BIN = fileURLToPath(new URL('../bin/aia.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8' })

test('--version prints the package version', () => {
    const r = run('--version')
    assert.equal(r.status, 0)
    assert.match(r.stdout.trim(), /^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$/)
})

test('an unknown command fails with usage', () => {
    const r = run('nonsense')
    assert.equal(r.status, 2)
    assert.match(r.stderr, /unknown command 'nonsense'/)
})

test('no command prints usage and fails', () => {
    const r = run()
    assert.equal(r.status, 2)
    assert.match(r.stdout, /Usage: aia/)
})
