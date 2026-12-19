const { test } = require('node:test')
const assert = require('node:assert/strict')
const { matchesAgentSearch } = require('../../apps/native/agent-search.cjs')

test('follow-up search finds names, activity types and notes without leaking into lead search', () => {
  const activity = { prospectName: 'Asha Patel', businessName: 'Sunrise Traders', activityType: 'site_visit', notes: 'Discuss steel supply' }
  assert.equal(matchesAgentSearch(activity, 'sunrise asha', true), true)
  assert.equal(matchesAgentSearch(activity, 'site visit', true), true)
  assert.equal(matchesAgentSearch(activity, 'steel supply', true), true)
  assert.equal(matchesAgentSearch(activity, 'steel supply', false), false)
  assert.equal(matchesAgentSearch(activity, 'missing', true), false)
  assert.equal(matchesAgentSearch(activity, '', true), true)
})
