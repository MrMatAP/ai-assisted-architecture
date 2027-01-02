import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assembleProject } from '../src/commands/assemble.mjs'
import { main } from '../src/cli.mjs'

const FIXTURE = fileURLToPath(new URL('./fixtures/library', import.meta.url))

function copy(t) {
    const dir = mkdtempSync(join(tmpdir(), 'aia-assemble-test-'))
    cpSync(FIXTURE, dir, { recursive: true })
    t.after(() => rmSync(dir, { recursive: true, force: true }))
    return dir
}

const editJson = (file, edit) => {
    const json = JSON.parse(readFileSync(file, 'utf8'))
    edit(json)
    writeFileSync(file, JSON.stringify(json))
}

test('the invented library assembles into a valid CALM architecture', () => {
    const { doc, problems } = assembleProject(FIXTURE)
    assert.deepEqual(problems, [])
    assert.equal(doc.nodes.length, 15)
    assert.equal(doc.relationships.length, 16)
    assert.deepEqual(doc.adrs, ['drafted/adr/0003-borrowing-needs-membership.md'])
    assert.deepEqual(
        doc.nodes.map((n) => n['unique-id']),
        [...doc.nodes.map((n) => n['unique-id'])].sort()
    )
})

test('assembling is deterministic', () => {
    const a = assembleProject(FIXTURE, { validateWithCalm: false }).text
    const b = assembleProject(FIXTURE, { validateWithCalm: false }).text
    assert.equal(a, b)
})

test('a file name that does not match its unique-id is an error naming the file', (t) => {
    const dir = copy(t)
    renameSync(join(dir, 'drafted/model/nodes/portal.json'), join(dir, 'drafted/model/nodes/web-portal.json'))
    const { problems } = assembleProject(dir, { validateWithCalm: false })
    assert.ok(problems.some((p) => p.file === 'drafted/model/nodes/web-portal.json' && /must match the unique-id 'portal'/.test(p.message)))
})

test('a unique-id used twice across kinds is an error', (t) => {
    const dir = copy(t)
    editJson(join(dir, 'drafted/model/flows/borrow-book.json'), (f) => (f['unique-id'] = 'loans'))
    renameSync(join(dir, 'drafted/model/flows/borrow-book.json'), join(dir, 'drafted/model/flows/loans.json'))
    const { problems } = assembleProject(dir, { validateWithCalm: false })
    assert.ok(problems.some((p) => /'loans' is already used by drafted\/model\/nodes\/loans\.json/.test(p.message)))
})

test('a dangling reference names the fragment that holds it', (t) => {
    const dir = copy(t)
    editJson(join(dir, 'drafted/model/relationships/loans-to-db.json'), (r) => {
        r['relationship-type'].connects.destination.node = 'archive-db'
    })
    editJson(join(dir, 'drafted/model/flows/borrow-book.json'), (f) => {
        f.transitions[0]['relationship-unique-id'] = 'patron-phones-library'
    })
    const { problems } = assembleProject(dir, { validateWithCalm: false })
    assert.ok(problems.some((p) => p.file === 'drafted/model/relationships/loans-to-db.json' && /'archive-db'/.test(p.message)))
    assert.ok(problems.some((p) => p.file === 'drafted/model/flows/borrow-book.json' && /'patron-phones-library'/.test(p.message)))
})

test('a CALM schema error is reported against its fragment file', (t) => {
    const dir = copy(t)
    editJson(join(dir, 'drafted/model/nodes/loans.json'), (n) => delete n.name)
    const { problems } = assembleProject(dir)
    assert.ok(problems.some((p) => p.severity === 'error' && p.file === 'drafted/model/nodes/loans.json' && /'name'/.test(p.message)))
})

test('the command writes the assembled model and fails without writing on errors', async (t) => {
    const dir = copy(t)
    assert.equal(await main(['assemble', '--project', dir]), 0)
    const out = join(dir, 'generated/calm/architecture.json')
    assert.match(readFileSync(out, 'utf8'), /"unique-id": "library"/)
    rmSync(join(dir, 'drafted/model/architecture.json'))
    rmSync(out)
    assert.equal(await main(['assemble', '--project', dir]), 1)
    assert.throws(() => readFileSync(out))
})
