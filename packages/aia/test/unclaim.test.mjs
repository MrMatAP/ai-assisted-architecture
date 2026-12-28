import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkUnclaim, closedIssues, closingPullRequests, releaseComment, unpushedBranches } from '../src/unclaim.mjs'

const issue = (over = {}) => ({ number: 42, state: 'open', assignees: ['ann'], ...over })

test('the assignee, or the lead architect, may unclaim an open issue (ADR-73)', () => {
    assert.deepEqual(checkUnclaim({ issue: issue(), caller: 'ann', lead: 'lee' }), { ok: true, refusals: [] })
    assert.equal(checkUnclaim({ issue: issue(), caller: 'lee', lead: 'lee' }).ok, true)
    const other = checkUnclaim({ issue: issue(), caller: 'bob', lead: 'lee' })
    assert.equal(other.ok, false)
    assert.match(other.refusals[0], /only the assignee \(@ann\) or the lead architect/)
})

test('a closed issue and an unclaimed issue are refused', () => {
    assert.match(checkUnclaim({ issue: issue({ state: 'closed' }), caller: 'ann', lead: null }).refusals[0], /is closed/)
    assert.match(checkUnclaim({ issue: issue({ assignees: [] }), caller: 'ann', lead: null }).refusals[0], /is not claimed/)
})

test('an open pull request that closes the issue refuses, and is named', () => {
    const prs = [{ number: 7, body: 'Closes #42' }, { number: 8, body: 'Refs #42' }, { number: 9, body: 'closes #420' }]
    assert.deepEqual(closingPullRequests(prs, 42).map((p) => p.number), [7])
    const r = checkUnclaim({ issue: issue(), caller: 'ann', lead: null, openPullRequests: prs })
    assert.equal(r.ok, false)
    assert.match(r.refusals[0], /pull request #7 closes #42 and is open: close it first/)
})

test('the release comment, and the branches with unpushed commits', () => {
    assert.equal(releaseComment({ caller: 'lee', assignees: ['ann'], reason: 'Ann is away.' }), 'Claim released by @lee (claimed by @ann). Ann is away.')
    const branches = [{ name: 'aia/42-x', ahead: 2 }, { name: 'aia/42.1-y', ahead: 0 }, { name: 'aia/420-z', ahead: 1 }, { name: 'aia/42.2-w', ahead: 3 }]
    assert.deepEqual(unpushedBranches(branches, 42), ['aia/42-x', 'aia/42.2-w'])
})

test('the issues a pull request body closes', () => {
    assert.deepEqual(closedIssues('Closes #5\nRefs #6\nfixes #7, resolved #8'), [5, 7, 8])
    assert.deepEqual(closedIssues(null), [])
})
