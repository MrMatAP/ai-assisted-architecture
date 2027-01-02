import { test } from 'node:test'
import assert from 'node:assert/strict'
import { askComment, askPlan, mentionedIn, MARKER } from '../src/ask.mjs'

test('approvers and consulted experts are requested once; the author and those who reviewed are not (ADR-120, #135)', () => {
    const asking = { approvers: ['priya', 'lead-login', 'Jane Example'], consulted: [{ person: 'olga', discipline: 'operations' }] }
    assert.deepEqual(askPlan(asking, { author: 'lead-login', requested: ['priya'], reviewed: [], mentioned: [] }), { request: ['olga'], names: ['Jane Example'] })
    assert.deepEqual(askPlan(asking, { author: 'erin', requested: [], reviewed: ['olga'], mentioned: ['Jane Example'] }), { request: ['lead-login', 'priya'], names: [] })
    assert.deepEqual(askPlan(null, { author: 'x' }), { request: [], names: [] })
})

test('the comment names only the newly concerned, and a second run posts none (ADR-120, #135)', () => {
    const body = askComment({ unrequested: ['outsider'], names: ['Jane Example'], author: 'erin', mentioned: [] })
    assert.match(body, /^<!-- aia-ask -->\n\n@outsider: your review is needed on this pull request\.\n\nWithout a GitHub login: Jane Example\. @erin, please arrange a facilitator to relay their review \(ADR-11\)\.\n/)
    // The relay format is quoted, so the facilitator knows what to post (#149).
    assert.match(body, /```\n\*\*Approved\*\*\n\*\*On behalf of:\*\* <name> \(<discipline>\)\n```/)
    const mentioned = mentionedIn([{ body }, { body: 'an ordinary comment @someone' }])
    assert.deepEqual(mentioned.sort(), ['Jane Example', 'erin', 'outsider'])
    assert.equal(askComment({ unrequested: ['outsider'], names: [], author: 'erin', mentioned }), null)
    assert.equal(askComment({}), null)
})

test('a name without a login is never requested, even when it looks like a login (#144)', () => {
    const plan = askPlan({ approvers: ['Olu', 'priya'], consulted: [], names: ['Olu'] }, { author: 'erin', requested: [], reviewed: [], mentioned: [] })
    assert.deepEqual(plan, { request: ['priya'], names: ['Olu'] })
})
