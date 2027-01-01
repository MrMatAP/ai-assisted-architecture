import { test } from 'node:test'
import assert from 'node:assert/strict'
import { propose, proposedLabel } from '../src/label.mjs'
import { PROPOSED } from '../src/sync/sync.mjs'

test('a proposed label takes the brand colour and the description the build adopts (#103)', () => {
    assert.deepEqual(proposedLabel('component::late-fees', { proposed: 'abcdef' }).label, { name: 'component::late-fees', color: 'abcdef', description: PROPOSED })
    assert.equal(proposedLabel('flow::renewal').label.color, 'fbca04')
    assert.match(proposedLabel('team::x').error, /not <component\|flow\|external\|actor>::/)
    assert.match(proposedLabel('component::Late_Fees').error, /kebab-case/)
    assert.match(proposedLabel(`component::${'a'.repeat(50)}`).error, /longer than 50/)

    const labels = []
    const gh = { listLabels: () => labels.map((l) => ({ ...l })), createLabel: (l) => labels.push(l) }
    const { label } = proposedLabel('component::late-fees')
    assert.equal(propose(gh, label), 'created component::late-fees')
    assert.equal(propose(gh, label), 'component::late-fees exists (proposed); unchanged')
    assert.equal(labels.length, 1)
})
