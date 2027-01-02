import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseResolution } from '../src/resolution.mjs'

const COMMENT = `## Resolution
### Decision
1. Loans need a valid membership. Only members may borrow.
2. Term *Loan*: a copy lent to a member until its due date.
### Elements
- introduces: lending, \`borrow-book\`
- changes: none
- removes: None
- concerns: membership
### User stories
- As a patron, I want to borrow a book online, so that I can collect it later.
### Alternatives
- Lending without membership: no way to recover lost books.
### Follow-ups
- #12 Late fees
### Contributors
- @lead-login
- { name: Jane Example, via: lead-login }
`

test('a resolution comment parses into what /aia:start drafts from', () => {
    const r = parseResolution(COMMENT)
    assert.deepEqual(r.problems, [])
    assert.equal(r.decision.length, 2)
    assert.deepEqual(r.elements, { introduces: ['lending', 'borrow-book'], changes: [], removes: [], concerns: ['membership'] })
    assert.deepEqual(r.terms, [{ term: 'Loan', definition: 'a copy lent to a member until its due date.' }])
    assert.equal(r.stories.length, 1)
    assert.deepEqual(r.followUps, [12])
    assert.deepEqual(r.contributors, ['lead-login', { name: 'Jane Example', via: 'lead-login' }])
})

test('a comment that is not a resolution, or lacks a section, is reported', () => {
    assert.equal(parseResolution('Looks good to me'), null)
    const r = parseResolution(COMMENT.replace(/### Alternatives[\s\S]*?### Follow-ups/, '### Follow-ups'))
    assert.deepEqual(r.problems, ['the section "Alternatives" is missing'])
})

test('a relayed contributor may be written "Name (via @login)" (#103)', () => {
    const r = parseResolution(COMMENT.replace('- { name: Jane Example, via: lead-login }', '- Olu Example (via @carol-login)'))
    assert.deepEqual(r.contributors, ['lead-login', { name: 'Olu Example', via: 'carol-login' }])
})

test('an id under introduces that the model already has is a problem (#148)', async () => {
    const { introducedAlready } = await import('../src/commands/resolution.mjs')
    const doc = { nodes: [{ 'unique-id': 'notifier' }], relationships: [], flows: [] }
    const r = { elements: { introduces: ['notifier', 'city-mail-relay'], changes: [], removes: [], concerns: [] } }
    assert.deepEqual(introducedAlready(r, doc), [`'notifier' is already in the model: list it under "changes", not "introduces"`])
})

test('a corrected resolution keeps its note under the heading, where the parser ignores it (#174)', () => {
    const corrected = COMMENT.replace('## Resolution\n', '## Resolution\nCorrected resolution: point 2 now defines Loan.\n\n')
    assert.ok(corrected.startsWith('## Resolution'))
    const r = parseResolution(corrected)
    assert.deepEqual(r.problems, [])
    assert.deepEqual(r.decision, parseResolution(COMMENT).decision)
})

test('a contributor with a note is its login, and a malformed contributor is a problem (#176)', () => {
    const withNote = COMMENT.replace('- @lead-login\n', '- @lead-login (Ada, lead architect; Erin, engineer)\n')
    const r = parseResolution(withNote)
    assert.deepEqual(r.problems, [])
    assert.deepEqual(r.contributors, ['lead-login', { name: 'Jane Example', via: 'lead-login' }])
    const bad = parseResolution(COMMENT.replace('- @lead-login\n', '- Ada, Erin and Priya\n'))
    assert.ok(bad.problems.some((p) => p.includes('"Ada, Erin and Priya" is not a GitHub login')), bad.problems.join('; '))
})
