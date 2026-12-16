const bookingSourceLabel = booking => booking.source === 'transaction' ? (booking.acceptedTermsSnapshotId ? 'Accepted quote' : 'Booking') : 'Service listing'
const bookingActionRequest = (booking, action, reason) => booking.source === 'transaction'
  ? { path: `/bookings/${encodeURIComponent(booking.id)}/actions`, body: { action, ...(action === 'decline' ? { reason } : {}) } }
  : { path: `/remote-bookings/${encodeURIComponent(booking.id)}/${action}`, body: action === 'decline' ? { reason } : {} }
const canCompleteBooking = booking => booking.state === 'in_progress' || (booking.source === 'direct' && booking.state === 'confirmed')
const canCancelBooking = booking => ['requested', 'confirmed'].includes(booking.state) || (booking.source === 'transaction' && booking.state === 'in_progress')
const bookingCancelRequest = (booking, reason) => ({ path: `/${booking.source === 'transaction' ? 'bookings' : 'remote-bookings'}/${encodeURIComponent(booking.id)}/cancel`, body: { reason } })
const bookingDetailPath = booking => `/${booking.source === 'transaction' ? 'bookings' : 'remote-bookings'}/${encodeURIComponent(booking.id)}`
const bookingModificationDecision = (booking, modificationId, accept) => booking.source === 'transaction'
  ? { path: `/booking-modifications/${encodeURIComponent(modificationId)}/decision`, body: { accept } }
  : { path: `${bookingDetailPath(booking)}/modifications/${encodeURIComponent(modificationId)}/${accept ? 'accept' : 'decline'}`, body: {} }
const canDecideModification = booking => ['requested', 'confirmed'].includes(booking.state) || (booking.source === 'transaction' && booking.state === 'in_progress')
module.exports = { bookingSourceLabel, bookingActionRequest, canCompleteBooking, canCancelBooking, bookingCancelRequest, bookingDetailPath, bookingModificationDecision, canDecideModification }
