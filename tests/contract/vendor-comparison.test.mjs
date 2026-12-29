import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { toggleComparedVendor } from '../../packages/shared/vendor-comparison.js'

test('comparison supports selection, removal, and a maximum of three vendors', () => {
  let selected = []
  for (const id of ['a', 'b', 'c', 'd']) selected = toggleComparedVendor(selected, id)
  assert.deepEqual(selected, ['a', 'b', 'c'])
  selected = toggleComparedVendor(selected, 'b')
  assert.deepEqual(toggleComparedVendor(selected, 'd'), ['a', 'c', 'd'])
})
