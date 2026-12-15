const bookingSourceLabel = booking => booking.source === 'transaction' ? (booking.acceptedTermsSnapshotId ? 'Accepted quote' : 'Booking') : 'Service listing'
const bookingActionRequest = (booking, action, reason) => booking.source === 'transaction'
  ? { path: `/bookings/${encodeURIComponent(booking.id)}/actions`, body: { action, ...(action === 'decline' ? { reason } : {}) } }
  : { path: `/remote-bookings/${encodeURIComponent(booking.id)}/${action}`, body: action === 'decline' ? { reason } : {} }
const canCompleteBooking = booking => booking.state === 'in_progress' || (booking.source === 'direct' && booking.state === 'confirmed')
module.exports = { bookingSourceLabel, bookingActionRequest, canCompleteBooking }
