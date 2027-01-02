import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderProject } from '../src/commands/render.mjs'
import { verify } from '../src/verify/engine.mjs'
import { providerOf } from '../src/contracts.mjs'
import { copyFixture, editJson } from './helpers.mjs'

const fast = { validateWithCalm: false }
const codes = (r, code) => r.findings.filter((f) => f.code === code)
const rel = (dir, id) => join(dir, `drafted/model/relationships/${id}.json`)

test('the fixture’s Contract Proposals resolve and parse (ADR-161)', (t) => {
    const r = verify(copyFixture(t), fast)
    assert.deepEqual([...codes(r, 'AIA-E018'), ...codes(r, 'AIA-W013')], [])
})

test('E018: a specification that is missing, outside drafted/contracts/ or a URL, and a realization that is not https (ADR-161)', (t) => {
    const dir = copyFixture(t)
    editJson(rel(dir, 'loans-to-members'), (r) => (r.metadata = { specification: 'drafted/contracts/membership/gone.openapi.yaml', realization: 'http://example.org/x' }))
    editJson(rel(dir, 'loans-to-notifier'), (r) => (r.metadata = { specification: 'docs/interfaces/notify.asyncapi.yaml' }))
    editJson(rel(dir, 'loans-to-payments'), (r) => (r.metadata = { specification: 'https://example.org/payments.yaml' }))
    const messages = codes(verify(dir, fast), 'AIA-E018').map((f) => f.message)
    assert.ok(messages.some((m) => /loans-to-members.*does not exist/.test(m)), messages.join('\n'))
    assert.ok(messages.some((m) => /loans-to-members.*realization 'http:\/\/example.org\/x' is not an https/.test(m)))
    assert.ok(messages.some((m) => /loans-to-notifier.*is not under drafted\/contracts\//.test(m)))
    assert.ok(messages.some((m) => /loans-to-payments.*is a URL; a realization belongs in metadata.realization/.test(m)))
    assert.ok(codes(verify(dir, fast), 'AIA-E018').every((f) => f.severity === 'error'))
})

test('W013: a proposal that does not parse, has the wrong top-level key or an unknown extension (ADR-161)', (t) => {
    const dir = copyFixture(t)
    writeFileSync(join(dir, 'drafted/contracts/catalogue/catalogue-api.openapi.yaml'), 'asyncapi: 3.0.0\n')
    writeFileSync(join(dir, 'drafted/contracts/catalogue/events.asyncapi.yaml'), 'asyncapi: [unclosed\n')
    writeFileSync(join(dir, 'drafted/contracts/catalogue/notes.md'), 'a note\n')
    const messages = codes(verify(dir, fast), 'AIA-W013').map((f) => f.message)
    assert.ok(messages.some((m) => /catalogue-api\.openapi\.yaml has no top-level 'openapi' key/.test(m)), messages.join('\n'))
    assert.ok(messages.some((m) => /events\.asyncapi\.yaml does not parse as YAML/.test(m)))
    assert.ok(messages.some((m) => /notes\.md is neither/.test(m)))
})

test('readiness criterion 5 needs a specification that resolves to its proposal (ADR-161)', (t) => {
    const dir = copyFixture(t)
    rmSync(join(dir, 'drafted/contracts/membership/members-api.openapi.yaml'))
    const r = verify(dir, { ...fast, readiness: ['lending'] })
    assert.ok(r.findings.some((f) => f.code === 'AIA-E014' && /loans-to-members': its specification does not resolve/.test(f.message)))
})

test('§5 and the engineering spec list each contract, with its realization or Not yet provided (ADR-161)', async (t) => {
    const dir = copyFixture(t)
    await renderProject(dir, { out: 'generated', version: '1.0.0' })
    const s5 = readFileSync(join(dir, 'generated/architecture/05-building-block-view.md'), 'utf8')
    assert.match(s5, /### Contracts/)
    assert.match(s5, /\[members-api\.openapi\.yaml\]\(\.\.\/\.\.\/drafted\/contracts\/membership\/members-api\.openapi\.yaml\) \| Membership \| loans-to-members \| \[https:\/\/example\.org\/membership\/openapi\/v1\]/)
    assert.match(s5, /catalogue-api\.openapi\.yaml.*\| \*Not yet provided\* \|/)
    const lending = readFileSync(join(dir, 'generated/specs/components/lending.md'), 'utf8')
    assert.match(lending, /## Contracts[\s\S]*members-api\.openapi\.yaml/)
})

test('a reference outside drafted/contracts/ has no provider, and the contracts table says so (ADR-161)', async (t) => {
    assert.equal(providerOf('drafted/contracts/membership/members-api.openapi.yaml'), 'membership')
    assert.equal(providerOf('docs/interfaces/catalogue-api.openapi.yaml'), null)
    assert.equal(providerOf('drafted/contracts/loose.openapi.yaml'), null)
    const dir = copyFixture(t)
    editJson(rel(dir, 'loans-to-catalogue'), (r) => (r.metadata = { specification: 'docs/interfaces/catalogue-api.openapi.yaml' }))
    await renderProject(dir, { out: 'generated', version: '1.0.0' })
    const s5 = readFileSync(join(dir, 'generated/architecture/05-building-block-view.md'), 'utf8')
    assert.match(s5, /catalogue-api\.openapi\.yaml\]\([^)]*\) \| \*Unknown: not a Contract Proposal\* \|/)
})
