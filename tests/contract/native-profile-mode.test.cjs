const { test } = require('node:test')
const assert = require('node:assert/strict')
const { profileMode, isSalesAgent } = require('../../apps/native/profile-mode.cjs')

test('shows customer mode until an eligible vendor switches', () => {
  assert.equal(profileMode({ currentMode: 'CUSTOMER', availableModes: ['CUSTOMER'] }), 'CUSTOMER')
  assert.equal(profileMode({ currentMode: 'CUSTOMER', availableModes: ['CUSTOMER', 'VENDOR'] }), 'CUSTOMER')
  assert.equal(profileMode({ currentMode: 'VENDOR', availableModes: ['CUSTOMER', 'VENDOR'] }), 'VENDOR')
})

test('does not expose a mode from incomplete or inconsistent account data', () => {
  assert.equal(profileMode(null), null)
  assert.equal(profileMode({ currentMode: 'VENDOR', availableModes: ['CUSTOMER'] }), null)
  assert.equal(profileMode({ currentMode: 'VENDOR' }), null)
  assert.equal(profileMode({ currentMode: 'BUSINESS', availableModes: ['BUSINESS'] }), null)
})

test('sales agent routing follows the authenticated role, not customer mode', () => {
  assert.equal(isSalesAgent(['SALES_AGENT']), true)
  assert.equal(isSalesAgent(['CUSTOMER', 'VENDOR']), false)
  assert.equal(isSalesAgent([]), false)
  assert.equal(isSalesAgent(null), false)
})
