const { test } = require('node:test')
const assert = require('node:assert/strict')
const { parseLocalTime } = require('../../apps/native/booking-time.cjs')

test('accepts valid local dates and rejects invalid or normalized dates', () => {
  assert.ok(parseLocalTime('2028-02-29 09:30') instanceof Date)
  for (const value of ['', '2027-02-29 09:30', '2028-13-01 09:30', '2028-01-01 24:00', '2028-01-01T09:30']) {
    assert.equal(parseLocalTime(value), null, value)
  }
})
