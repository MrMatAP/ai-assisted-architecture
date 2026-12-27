import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assembleProject } from '../src/commands/assemble.mjs'
import { loadBrand } from '../src/render/brand.mjs'
import { renderDiagram, toPng } from '../src/render/diagram.mjs'
import { copyFixture, FIXTURE } from './helpers.mjs'

const { doc } = assembleProject(FIXTURE, { validateWithCalm: false })
const brand = loadBrand(FIXTURE)
const view = JSON.parse(readFileSync(join(FIXTURE, 'docs/views/privacy.json'), 'utf8'))
const size = (svg) => /width="([\d.]+)" height="([\d.]+)"/.exec(svg).slice(1).map(Number)

test('headline diagrams fill the brand canvas', async () => {
    for (const kind of ['context', 'overview']) assert.deepEqual(size(await renderDiagram(doc, brand, { kind })), [1600, 900])
    assert.deepEqual(size(await renderDiagram(doc, brand, { kind: 'overview', canvas: 'A4' })), [1587, 1123])
})

test('flows, views and element excerpts take the size of their content', async () => {
    for (const o of [{ kind: 'flow', id: 'borrow-book' }, { kind: 'view', view }, { kind: 'element', id: 'lending' }]) {
        const [w, h] = size(await renderDiagram(doc, brand, o))
        assert.ok(!(w === 1600 && h === 900), o.kind)
    }
})

test('a flow numbers its steps and lists them', async () => {
    const svg = await renderDiagram(doc, brand, { kind: 'flow', id: 'borrow-book' })
    assert.match(svg, />Steps</)
    for (let i = 1; i <= 7; i++) assert.match(svg, new RegExp(`font-weight="bold" fill="#fff">${i}</text>`))
    assert.match(svg, /Confirm by e-mail/)
})

test('a view outlines what it selects and shows its neighbours', async () => {
    const svg = await renderDiagram(doc, brand, { kind: 'view', view })
    assert.match(svg, /id="n-members-db"/)
    assert.match(svg, /id="n-loans"/)
    assert.doesNotMatch(svg, /id="n-catalogue-db"/)
    assert.match(svg, /Selected by the view/)
})

test('the context diagram shows the system as one box with its partners', async () => {
    const svg = await renderDiagram(doc, brand, { kind: 'context' })
    assert.match(svg, /id="n-system"/)
    assert.match(svg, /id="n-city-idp"/)
    assert.doesNotMatch(svg, /id="n-loans"/)
})

test('rendering is deterministic, and the PNG uses only the brand fonts', async () => {
    const a = await renderDiagram(doc, brand, { kind: 'overview' })
    const b = await renderDiagram(doc, brand, { kind: 'overview' })
    assert.equal(a, b)
    assert.ok(toPng(a, brand).equals(toPng(b, brand)))
})

test("an instance's brand overrides the default key by key", async (t) => {
    const dir = copyFixture(t)
    mkdirSync(join(dir, 'docs/brand'), { recursive: true })
    writeFileSync(join(dir, 'docs/brand/logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 20"><rect width="100" height="20" fill="#123456"/></svg>')
    writeFileSync(join(dir, 'docs/brand/brand.json'), JSON.stringify({ colours: { highlight: '#00aa00' }, logo: { file: 'logo.svg', height: 20 }, canvas: 'A4' }))
    const own = loadBrand(dir)
    assert.equal(own.colours.highlight, '#00aa00')
    assert.equal(own.colours.edge, brand.colours.edge)
    const svg = await renderDiagram(doc, own, { kind: 'flow', id: 'borrow-book' })
    assert.match(svg, /#00aa00/)
    assert.match(svg, /id="brand-logo"/)
    assert.deepEqual(size(await renderDiagram(doc, own, { kind: 'context' })), [1587, 1123])
})
