import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseResolution } from '../src/resolution.mjs'
import { draftAdr } from '../src/adr.mjs'
import { objectionLine, objections } from '../src/objections.mjs'
import { loadInstance } from '../src/verify/checks.mjs'
import { FIXTURE } from './helpers.mjs'

const resolution = (dissent = '') => `## Resolution
### Decision
1. Loans end after four weeks. Shelves must turn over.
### Elements
- changes: lending
### User stories
None
### Alternatives
None
### Follow-ups
None
### Contributors
- @lead-login
${dissent}`
const comment = (login, body, at, id = 1) => ({ id, user: { login }, body, created_at: at })

test('the Dissent section is parsed, credited in Considered Options and named in the front-matter (ADR-119)', () => {
    const r = parseResolution(resolution('### Dissent\n- @privacy-login (privacy): keep loans open, because renewals leak reading habits. Settled by the lead architect: four weeks, renewals logged without titles.'))
    assert.deepEqual(r.dissent.map((d) => [d.person, d.discipline]), [['privacy-login', 'privacy']])
    const { text } = draftAdr({ issue: 42, title: 'Loans end after four weeks', date: '2027-01-01', author: 'a', claimedBy: 'lead-login', resolution: r })
    assert.match(text, /^dissent: \[privacy-login\]$/m)
    assert.match(text, /## Considered Options\n\n- Held by @privacy-login \(privacy\): keep loans open, because renewals leak reading habits\. Settled by the lead architect/)
    assert.deepEqual(parseResolution(resolution()).dissent, [], 'optional')
})

test('objections apply to the latest resolution, count from the people concerned, and are settled by a Dissent entry (ADR-119)', () => {
    const instance = loadInstance(FIXTURE, { validateWithCalm: false })
    const labels = ['discipline::privacy']
    const first = comment('lead-login', resolution(), '2027-01-01T10:00:00Z', 1)
    const comments = [
        first,
        comment('privacy-login', '**Objection**: renewals leak reading habits.', '2027-01-01T11:00:00Z'),
        comment('stranger', '**Objection** I dislike it', '2027-01-01T11:05:00Z'),
        comment('lead-login', 'Looks right to me.', '2027-01-01T11:10:00Z')
    ]
    const r = objections(instance, comments, [{ user: { login: 'lead-login' }, content: '-1' }], labels)
    assert.deepEqual(r.unsettled.map((o) => [o.by, o.reason]), [['privacy-login', 'renewals leak reading habits.']])
    assert.deepEqual(r.others.map((o) => o.by), ['stranger'])
    assert.deepEqual(r.noReason, ['lead-login'], 'a thumbs-down without an Objection reply')
    assert.equal(objectionLine(r.unsettled[0], 42), '@privacy-login (privacy): renewals leak reading habits. (objection to the resolution on #42)')

    // A revised resolution with a Dissent entry for the objector settles it; a later one without it starts over.
    const settled = [...comments, comment('lead-login', resolution('### Dissent\n- @privacy-login (privacy): keep loans open. Settled by the lead architect: four weeks.'), '2027-01-01T12:00:00Z', 2)]
    const again = objections(instance, [...settled, comment('privacy-login', '**Objection** still no', '2027-01-01T12:30:00Z')], [], labels)
    assert.deepEqual(again.settled.map((o) => o.by), ['privacy-login'])
    assert.deepEqual(again.unsettled, [])
    const revised = objections(instance, [...comments, comment('lead-login', resolution(), '2027-01-01T13:00:00Z', 3)], [], labels)
    assert.deepEqual([revised.unsettled, revised.others], [[], []], 'earlier objections no longer apply')
    assert.equal(objections(instance, [comment('x', 'hello', '2027-01-01T10:00:00Z')]).resolution, false)
})
