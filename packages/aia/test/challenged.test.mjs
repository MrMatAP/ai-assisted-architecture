import { test } from 'node:test'
import assert from 'node:assert/strict'
import { updateChallenged } from '../src/challenged.mjs'

function fake(issues) {
    const state = issues.map((i) => ({ state: 'open', labels: [], body: '', ...i }))
    const find = (n) => state.find((i) => i.number === n)
    return {
        state,
        listIssues: (label) => state.filter((i) => i.labels.includes(label)).map((i) => ({ ...i })),
        getIssue: (n) => (find(n) ? { ...find(n), labels: [...find(n).labels] } : null),
        addLabels: (n, ls) => find(n).labels.push(...ls),
        removeLabel: (n, l) => {
            find(n).labels = find(n).labels.filter((x) => x !== l)
        }
    }
}
const labels = (gh, n) => gh.state.find((i) => i.number === n).labels

test('aia:challenged follows the open challenges when a challenge opens, is edited or closes (ADR-98)', () => {
    const gh = fake([
        { number: 12, labels: ['eng-spec'] },
        { number: 13, labels: ['eng-spec', 'aia:challenged'] },
        { number: 14, labels: [] },
        { number: 50, labels: ['aia:challenge'], body: 'Why\n\nChallenges: #12, #14' }
    ])
    assert.deepEqual(updateChallenged(gh, ['Challenges: #12, #14']), ['#12: labelled aia:challenged'])
    assert.deepEqual(labels(gh, 14), [], 'not a spec issue')

    // An edit moves the challenge from #12 to #13: both are looked at, #13 is not open-challenged before the edit.
    gh.state.find((i) => i.number === 50).body = 'Challenges: #13'
    assert.deepEqual(updateChallenged(gh, ['Challenges: #13', 'Challenges: #12, #14']), ['#12: removed aia:challenged'])
    assert.ok(labels(gh, 13).includes('aia:challenged'))

    gh.state.find((i) => i.number === 50).state = 'closed'
    assert.deepEqual(updateChallenged(gh, ['Challenges: #13']), ['#13: removed aia:challenged'])
    assert.deepEqual(updateChallenged(gh, ['Challenges: #13']), [], 'a second run changes nothing')
    assert.deepEqual(updateChallenged(gh, ['no challenge lines']), [])
})
