const { test } = require('node:test')
const assert = require('node:assert/strict')
const { bookingSourceLabel, bookingActionRequest, canCompleteBooking, canCancelBooking, bookingCancelRequest, bookingDetailPath, bookingModificationDecision, canDecideModification } = require('../../apps/native/vendor-booking.cjs')
test('routes each booking source to its own action API', () => {
  assert.deepEqual(bookingActionRequest({id:'id',source:'transaction'}, 'start', ''), {path:'/bookings/id/actions',body:{action:'start'}})
  assert.deepEqual(bookingActionRequest({id:'id',source:'direct'}, 'decline', 'Busy'), {path:'/remote-bookings/id/decline',body:{reason:'Busy'}})
})
test('cancellation uses the source endpoint and respects each source lifecycle', () => {
  assert.deepEqual(bookingCancelRequest({id:'id/1',source:'transaction'}, 'Unavailable'), {path:'/bookings/id%2F1/cancel',body:{reason:'Unavailable'}})
  assert.deepEqual(bookingCancelRequest({id:'id',source:'direct'}, 'Unavailable'), {path:'/remote-bookings/id/cancel',body:{reason:'Unavailable'}})
  for (const source of ['direct', 'transaction']) {
    assert.equal(canCancelBooking({source,state:'requested'}), true)
    assert.equal(canCancelBooking({source,state:'confirmed'}), true)
    assert.equal(canCancelBooking({source,state:'closed'}), false)
  }
  assert.equal(canCancelBooking({source:'direct',state:'in_progress'}), false)
  assert.equal(canCancelBooking({source:'transaction',state:'in_progress'}), true)
})
test('routes change decisions and eligibility according to booking source', () => {
  const direct = { id:'booking/1', source:'direct' }, transaction = { id:'booking/1', source:'transaction' }
  assert.equal(bookingDetailPath(direct), '/remote-bookings/booking%2F1')
  assert.equal(bookingDetailPath(transaction), '/bookings/booking%2F1')
  assert.deepEqual(bookingModificationDecision(direct, 'mod/1', true), { path:'/remote-bookings/booking%2F1/modifications/mod%2F1/accept', body:{} })
  assert.deepEqual(bookingModificationDecision(direct, 'mod/1', false), { path:'/remote-bookings/booking%2F1/modifications/mod%2F1/decline', body:{} })
  assert.deepEqual(bookingModificationDecision(transaction, 'mod/1', false), { path:'/booking-modifications/mod%2F1/decision', body:{accept:false} })
  assert.equal(canDecideModification({source:'direct',state:'in_progress'}), false)
  assert.equal(canDecideModification({source:'transaction',state:'in_progress'}), true)
  assert.equal(canDecideModification({source:'transaction',state:'closed'}), false)
})
test('identifies accepted quotes and enforces each completion transition', () => {
  assert.equal(bookingSourceLabel({source:'transaction',acceptedTermsSnapshotId:'snapshot'}), 'Accepted quote')
  assert.equal(bookingSourceLabel({source:'transaction'}), 'Booking')
  assert.equal(canCompleteBooking({source:'transaction',state:'confirmed'}), false)
  assert.equal(canCompleteBooking({source:'transaction',state:'in_progress'}), true)
  assert.equal(canCompleteBooking({source:'direct',state:'confirmed'}), true)
})
