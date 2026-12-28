import { test } from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { loadInstance } from '../src/verify/checks.mjs'
import { loadBrand } from '../src/render/brand.mjs'
import { renderProject } from '../src/commands/render.mjs'
import { sync, PROPOSED, absoluteLinks } from '../src/sync/sync.mjs'
import { copyFixture, editJson, editText } from './helpers.mjs'

const REPO = 'example/library'
const SHA = 'a'.repeat(40)

/** An in-memory GitHub with the client's methods. */
function fakeGitHub({ labels = [], issues = [] } = {}) {
    const state = { labels: labels.map((l) => ({ ...l })), issues: issues.map((i) => ({ state: 'open', labels: [], assignees: [], body: '', ...i })), comments: [] }
    let next = 100
    const issue = (n) => state.issues.find((i) => i.number === n)
    return {
        state,
        listLabels: () => state.labels.map((l) => ({ ...l })),
        createLabel: (l) => {
            assert.ok(!state.labels.some((x) => x.name === l.name), `label ${l.name} exists`)
            state.labels.push({ ...l })
        },
        updateLabel: (name, l) => Object.assign(state.labels.find((x) => x.name === name), l),
        getIssue: (n) => (issue(n) ? { ...issue(n), labels: [...issue(n).labels] } : null),
        listIssues: (label) => state.issues.filter((i) => i.labels.includes(label)).map((i) => ({ ...i })),
        addLabels: (n, ls) => issue(n).labels.push(...ls),
        removeLabel: (n, l) => {
            issue(n).labels = issue(n).labels.filter((x) => x !== l)
        },
        createIssue: (i) => {
            const created = { number: next++, state: 'open', ...i }
            state.issues.push(created)
            return { ...created }
        },
        updateIssue: (n, f) => Object.assign(issue(n), f),
        comment: (n, body) => state.comments.push({ n, body })
    }
}

function handOff(dir) {
    for (const f of ['docs/specs/components/lending.md', 'docs/specs/flows/borrow-book.md']) {
        editText(join(dir, f), (s) => s.replace(/^owners:/m, 'handed_off: 2026-12-20\nowners:').replace('engineering: null', 'engineering: eng-login'))
    }
}

async function setup(t, gh) {
    const dir = copyFixture(t)
    handOff(dir)
    await renderProject(dir, { out: 'docs/architecture', version: '1.0.3' })
    const run = () => sync(loadInstance(dir, { validateWithCalm: false }), loadBrand(dir), gh, { repo: REPO, sha: SHA })
    return { dir, run }
}

test('labels follow the model; a second run changes nothing', async (t) => {
    const gh = fakeGitHub({ issues: [{ number: 3, title: 'Borrowing needs membership' }] })
    const { run } = await setup(t, gh)
    const first = run()
    assert.ok(first.includes('label: created component::lending'))
    assert.ok(first.includes('label: created flow::borrow-a-book'))
    assert.ok(first.includes('label: created external::city-identity-provider'))
    assert.ok(first.includes('label: created actor::patron'))
    assert.ok(first.includes('label: created discipline::privacy'))
    const lending = gh.state.labels.find((l) => l.name === 'component::lending')
    assert.equal(lending.description, 'id: lending · Lending')
    assert.equal(lending.color, '1f6feb')
    assert.deepEqual(gh.state.issues.find((i) => i.number === 3).labels.sort(), ['component::catalogue', 'component::lending', 'component::membership', 'flow::borrow-a-book'])
    assert.deepEqual(run(), [])
})

test('a proposed label is adopted, and a renamed element renames its label', async (t) => {
    const gh = fakeGitHub({ labels: [{ name: 'component::lending', color: 'fbca04', description: PROPOSED }], issues: [{ number: 3, title: 'x' }] })
    const { dir, run } = await setup(t, gh)
    assert.ok(run().includes('label: adopted component::lending'))
    editJson(join(dir, 'docs/model/nodes/lending.json'), (n) => {
        n.name = 'Loans and portal'
    })
    await renderProject(dir, { out: 'docs/architecture', version: '1.0.4' })
    const log = run()
    assert.ok(log.includes('label: renamed component::lending to component::loans-and-portal'), log.join('\n'))
    assert.ok(!gh.state.labels.some((l) => l.name === 'component::lending'))
    assert.equal(gh.state.labels.filter((l) => l.description.startsWith('id: lending ')).length, 1)
})

test('handed-off elements get an eng-spec issue, kept in step and restored after a hand edit', async (t) => {
    const gh = fakeGitHub({ issues: [{ number: 3, title: 'x' }] })
    const { dir, run } = await setup(t, gh)
    run()
    const specs = gh.state.issues.filter((i) => i.labels.includes('eng-spec'))
    assert.deepEqual(specs.map((i) => i.title).sort(), ['Engineering spec: Borrow a book', 'Engineering spec: Lending'])
    const lending = specs.find((i) => i.title.endsWith('Lending'))
    const flow = specs.find((i) => i.title.endsWith('Borrow a book'))
    assert.deepEqual(lending.assignees, ['eng-login'])
    assert.ok(lending.labels.includes('component::lending') && lending.labels.includes('flow::borrow-a-book'))
    assert.match(lending.body, new RegExp(`Flow issues: #${flow.number}`))
    assert.match(lending.body, new RegExp(`https://github.com/${REPO}/raw/${SHA}/docs/architecture/diagrams/element-lending.svg`))
    assert.deepEqual(run(), [])

    // A new commit alone changes nothing.
    assert.deepEqual(sync(loadInstance(dir, { validateWithCalm: false }), loadBrand(dir), gh, { repo: REPO, sha: 'b'.repeat(40) }), [])

    // A hand edit is reported and restored.
    const original = lending.body
    gh.state.issues.find((i) => i.number === lending.number).body = original.replace('A loan is recorded', 'A loan is sometimes recorded')
    assert.deepEqual(run(), [`eng-spec components/lending: restored a hand edit #${lending.number}`])
    assert.equal(gh.state.issues.find((i) => i.number === lending.number).body, original)
    assert.match(gh.state.comments.at(-1).body, /@eng-login .*edited by hand/)

    // A changed spec updates the issue with a comment on what changed.
    editText(join(dir, 'docs/specs/components/lending.md'), (s) => s.replace('## Notes', '- **R-2** Loans end after four weeks.\n  - *Success:* every loan has a due date.\n  - *From:* ADR-3\n\n## Notes'))
    await renderProject(dir, { out: 'docs/architecture', version: '1.0.5' })
    assert.deepEqual(run(), [`eng-spec components/lending: updated #${lending.number}`])
    assert.match(gh.state.comments.at(-1).body, /Requirements added: R-2/)
    assert.deepEqual(run(), [])
})

test('aia:challenged follows the open challenges, and an edit says whether one exists (ADR-76)', async (t) => {
    const gh = fakeGitHub({ issues: [{ number: 3, title: 'x' }] })
    const { run } = await setup(t, gh)
    run()
    const lending = gh.state.issues.find((i) => i.title === 'Engineering spec: Lending')
    const original = lending.body
    gh.state.issues.push({ number: 50, title: 'The loan period is unclear', state: 'open', labels: ['aia:challenge'], assignees: [], body: `Challenges: #${lending.number}, #999\n\nWhy: unclear.` })
    assert.deepEqual(run(), [`eng-spec components/lending: labelled aia:challenged #${lending.number}`])
    assert.deepEqual(run(), [])

    gh.state.issues.find((i) => i.number === lending.number).body = original.replace('A loan is recorded', 'A loan is sometimes recorded')
    run()
    assert.match(gh.state.comments.at(-1).body, /An open challenge exists \(#50\)/)

    gh.state.issues.find((i) => i.number === 50).state = 'closed'
    assert.deepEqual(run(), [`eng-spec components/lending: removed aia:challenged #${lending.number}`])
    gh.state.issues.find((i) => i.number === lending.number).body = original.replace('A loan is recorded', 'A loan is often recorded')
    run()
    assert.match(gh.state.comments.at(-1).body, /No open challenge links this issue/)
})

test('the eng-spec issue of a removed element is closed', async (t) => {
    const gh = fakeGitHub({ issues: [{ number: 3, title: 'x' }] })
    const { run } = await setup(t, gh)
    run()
    const flow = gh.state.issues.find((i) => i.title === 'Engineering spec: Borrow a book')
    // Simulate the element's removal by publishing an issue for an element the model does not have.
    gh.state.issues.push({ ...flow, number: 999, body: flow.body.replace('id=flows/borrow-book', 'id=flows/return-book') })
    const log = run()
    assert.ok(log.includes('eng-spec flows/return-book: closed #999'), log.join('\n'))
    assert.equal(gh.state.issues.find((i) => i.number === 999).state, 'closed')
    assert.deepEqual(run(), [])
})

test('relative links become links to the merged commit', () => {
    const out = absoluteLinks('[![x](../../diagrams/a.svg)](../../diagrams/a.png) [s](../flows/f.md) [w](https://e.org)', 'docs/architecture/specs/components/c.md', { repo: REPO, sha: SHA })
    assert.equal(
        out,
        `[![x](https://github.com/${REPO}/raw/${SHA}/docs/architecture/diagrams/a.svg)](https://github.com/${REPO}/raw/${SHA}/docs/architecture/diagrams/a.png) [s](https://github.com/${REPO}/blob/${SHA}/docs/architecture/specs/flows/f.md) [w](https://e.org)`
    )
})
