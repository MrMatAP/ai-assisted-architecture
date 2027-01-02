import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderProject } from '../src/commands/render.mjs'
import { copyFixture, editText } from './helpers.mjs'

const read = (dir, p) => readFileSync(join(dir, p), 'utf8')

test('an instance renders completely, and rendering twice yields identical files', async (t) => {
    const dir = copyFixture(t)
    const first = await renderProject(dir, { out: 'generated', version: '1.0.7' })
    assert.deepEqual(first.errors, [])
    const out = join(dir, 'generated')
    for (const p of [
        'index.md',
        'architecture/01-introduction-and-goals.md',
        'architecture/12-glossary.md',
        'specs/components/lending.md',
        'specs/flows/borrow-book.md',
        'diagrams/context.svg',
        'diagrams/overview.png',
        'diagrams/flow-borrow-book.svg',
        'diagrams/view-privacy.svg',
        'calm/architecture.json'
    ])
        assert.ok(existsSync(join(out, p)), p)
    const second = await renderProject(dir, { out: 'generated', version: '1.0.7' })
    assert.deepEqual(second.written, [])
    assert.deepEqual(second.removed, [])
})

test('a release is stamped with its version; a preview is visibly marked', async (t) => {
    const dir = copyFixture(t)
    await renderProject(dir, { out: 'generated', version: '1.0.7' })
    const release = read(dir, 'generated/index.md')
    assert.match(release, /Version v1\.0\.7\*\*/)
    assert.doesNotMatch(release, /PREVIEW/)
    const r = await renderProject(dir, { out: 'build/preview' })
    assert.equal(r.version, '1.0.dev0')
    for (const p of ['index.md', 'architecture/03-context-and-scope.md', 'specs/components/lending.md', 'diagrams/context.svg']) assert.match(read(dir, `build/preview/${p}`), /PREVIEW/, p)
})

test('generated blocks follow the narrative, or sit where a directive places them', async (t) => {
    const dir = copyFixture(t)
    editText(join(dir, 'src/architecture/03-context-and-scope.md'), (s) => `<!-- aia:partner-table -->\n\n${s}`)
    await renderProject(dir, { out: 'generated', version: '1.0.1' })
    const s3 = read(dir, 'generated/architecture/03-context-and-scope.md')
    const table = s3.indexOf('| Partner |')
    assert.ok(table > 0 && table < s3.indexOf('Patrons and librarians'))
    assert.equal(s3.split('| Partner |').length, 2)
    assert.ok(s3.indexOf('diagrams/context.svg') > s3.indexOf('Patrons and librarians'))
    assert.match(read(dir, 'generated/architecture/08-crosscutting-concepts.md'), /\.\.\/diagrams\/view-privacy\.svg/)
    assert.match(read(dir, 'generated/architecture/09-architecture-decisions.md'), /\[ADR-3\]\(\.\.\/\.\.\/drafted\/adr\/0003-borrowing-needs-membership\.md\)/)
})

test('a missing narrative is marked "Not yet written" and warned about', async (t) => {
    const dir = copyFixture(t)
    writeFileSync(join(dir, 'src/architecture/01-introduction-and-goals.md'), '<!-- prompts only -->\n')
    const r = await renderProject(dir, { out: 'generated', version: '1.0.1' })
    assert.match(read(dir, 'generated/architecture/01-introduction-and-goals.md'), /Not yet written/)
    assert.ok(r.warnings.some((w) => w.includes('01-introduction-and-goals.md')))
})

test('illustrations are copied unchanged and captioned; deployment is drawn when the model has it', async (t) => {
    const dir = copyFixture(t)
    mkdirSync(join(dir, 'src/architecture/assets'), { recursive: true })
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>\n'
    writeFileSync(join(dir, 'src/architecture/assets/sketch.svg'), svg)
    editText(join(dir, 'src/architecture/07-deployment-view.md'), (s) => `${s}\n![A sketch](assets/sketch.svg)\n`)
    writeFileSync(
        join(dir, 'drafted/model/nodes/city-cloud.json'),
        JSON.stringify({ 'unique-id': 'city-cloud', 'node-type': 'network', name: 'City cloud', description: 'Where it runs', metadata: { external: true } })
    )
    writeFileSync(
        join(dir, 'drafted/model/relationships/runs-in-city-cloud.json'),
        JSON.stringify({ 'unique-id': 'runs-in-city-cloud', 'relationship-type': { 'deployed-in': { container: 'city-cloud', nodes: ['loans', 'loans-db'] } } })
    )
    const r = await renderProject(dir, { out: 'generated', version: '1.0.1' })
    assert.deepEqual(r.errors, [])
    assert.equal(read(dir, 'generated/architecture/assets/sketch.svg'), svg)
    const s7 = read(dir, 'generated/architecture/07-deployment-view.md')
    assert.match(s7, /!\[A sketch\]\(assets\/sketch\.svg\)\n\n\*Illustration, not generated from the model\*/)
    assert.match(s7, /diagrams\/deployment\.svg/)
    assert.match(s7, /\| Loans service \| City cloud \|/)
})

test('outputs no longer produced are removed', async (t) => {
    const dir = copyFixture(t)
    mkdirSync(join(dir, 'generated/diagrams'), { recursive: true })
    writeFileSync(join(dir, 'generated/diagrams/old.svg'), '<svg/>')
    const r = await renderProject(dir, { out: 'generated', version: '1.0.1' })
    assert.deepEqual(r.removed, ['diagrams/old.svg'])
})

test('the committed example output of the library fixture is current', async (t) => {
    const dir = copyFixture(t)
    const r = await renderProject(dir, { out: 'generated', version: '1.0.0' })
    // PNGs are rasterised by resvg and may differ by platform; everything else must match byte for byte.
    const stale = r.written.filter((p) => !p.endsWith('.png'))
    assert.deepEqual(stale, [], 'run `npm run example` and commit the result')
})

test('an empty generated-led section renders its blocks alone; a narrative-led one shows the marker (ADR-106)', async (t) => {
    const dir = copyFixture(t)
    writeFileSync(join(dir, 'src/architecture/09-architecture-decisions.md'), '<!-- prompts only -->\n')
    writeFileSync(join(dir, 'src/architecture/01-introduction-and-goals.md'), '<!-- prompts only -->\n')
    await renderProject(dir, { out: 'generated', version: '1.0.0' })
    const s9 = read(dir, 'generated/architecture/09-architecture-decisions.md')
    assert.doesNotMatch(s9, /Not yet written/)
    assert.match(s9, /\| ADR \| Title \|/)
    assert.match(read(dir, 'generated/architecture/01-introduction-and-goals.md'), /Not yet written/)
})
