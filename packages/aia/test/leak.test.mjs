import { test } from 'node:test'
import assert from 'node:assert/strict'
import { leakCheck, leakTerms, normalise } from '../src/leak.mjs'
import { loadInstance } from '../src/verify/checks.mjs'
import { FIXTURE } from './helpers.mjs'

const terms = leakTerms(loadInstance(FIXTURE, { validateWithCalm: false }), { repository: 'example-org/library-architecture' })
const check = (draft) => leakCheck(draft, terms)

test('a generic draft reports nothing', () => {
    const draft = '## Problem\n\nWhen a component has no spec source yet, /aia:verify reports E008 even for a placeholder.\n\nExample: a bookshop with an `orders` component.\n'
    assert.deepEqual(check(draft), [])
})

test('every kind of name is reported with its source and line', () => {
    const draft = [
        'The Loans Service talks to city-idp.', // a node name and a node id
        'Labelled component::membership on our side.', // a label
        'privacy-login reviewed it.', // a roster name
        'Like in "Borrowing a book needs a valid membership".', // an ADR title
        'See library-architecture.' // the repository
    ].join('\n')
    const found = Object.fromEntries(check(draft).map((m) => [m.term, m]))
    assert.equal(found['Loans service'].source, 'name of node loans')
    assert.deepEqual(found['Loans service'].lines, [1])
    assert.equal(found['city-idp'].source, 'node id city-idp')
    assert.match(found['component::membership'].source, /^label of membership/)
    assert.equal(found['privacy-login'].source, 'aia.json roles.disciplines.privacy')
    assert.equal(found['Borrowing a book needs a valid membership'].source, 'title of ADR-3')
    assert.deepEqual(found['library-architecture'].lines, [5])
})

test('matching ignores case and separators, but not parts of words', () => {
    assert.equal(normalise('City_IDP  --x'), 'city idp x')
    assert.ok(check('the CITY IDP').some((m) => m.term === 'city-idp'))
    assert.ok(check('members_api').some((m) => m.term === 'members-api'))
    assert.ok(!check('a loansdb or ploans').some((m) => m.term === 'loans'))
})

test('the local folder name is no term; the remote names are (#104)', async (t) => {
    const { mkdtempSync, rmSync, cpSync } = await import('node:fs')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const { sh } = await import('./helpers.mjs')
    const parent = mkdtempSync(join(tmpdir(), 'aia-leak-'))
    t.after(() => rmSync(parent, { recursive: true, force: true }))
    const dir = join(parent, 'feedback')
    cpSync(FIXTURE, dir, { recursive: true })
    sh(dir, 'git', 'init', '-q')
    sh(dir, 'git', 'remote', 'add', 'origin', 'https://github.com/acme/lending-architecture.git')
    const terms = leakTerms(loadInstance(dir, { validateWithCalm: false }))
    const repo = terms.filter((v) => v.source === 'repository name').map((v) => v.term)
    assert.deepEqual(repo, ['acme/lending-architecture', 'lending-architecture'])
    assert.ok(!terms.some((v) => v.normalised === normalise('feedback')), 'the folder name is not a term')
})
