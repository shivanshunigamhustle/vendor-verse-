const { test } = require('node:test')
const assert = require('node:assert/strict')
const { bookingSourceLabel, bookingActionRequest, canCompleteBooking } = require('../../apps/native/vendor-booking.cjs')
test('routes each booking source to its own action API', () => {
  assert.deepEqual(bookingActionRequest({id:'id',source:'transaction'}, 'start', ''), {path:'/bookings/id/actions',body:{action:'start'}})
  assert.deepEqual(bookingActionRequest({id:'id',source:'direct'}, 'decline', 'Busy'), {path:'/remote-bookings/id/decline',body:{reason:'Busy'}})
})
test('identifies accepted quotes and enforces each completion transition', () => {
  assert.equal(bookingSourceLabel({source:'transaction',acceptedTermsSnapshotId:'snapshot'}), 'Accepted quote')
  assert.equal(bookingSourceLabel({source:'transaction'}), 'Booking')
  assert.equal(canCompleteBooking({source:'transaction',state:'confirmed'}), false)
  assert.equal(canCompleteBooking({source:'transaction',state:'in_progress'}), true)
  assert.equal(canCompleteBooking({source:'direct',state:'confirmed'}), true)
})
