import VendorScreenHeader from './VendorScreenHeader'
import PaymentRecords from './PaymentRecords'
import VendorBookingChanges from './VendorBookingChanges'
import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { bookingSourceLabel, bookingActionRequest, canCompleteBooking, canCancelBooking, bookingCancelRequest } from './vendor-booking.cjs'
const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function request(path, token, options = {}) {
  let response
  try { response = await fetch(API + path, { ...options, headers:{ Authorization:`Bearer ${token}`, ...options.headers } }) } catch { throw new Error('Cannot reach the marketplace. Try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to complete this request.')
  return data
}
const paymentRequest = (path, token, method = 'GET', body) => request(path, token, { method, ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) })
const Button = ({ title, onPress, disabled }) => <Pressable accessibilityRole="button" accessibilityState={{ disabled:!!disabled }} disabled={disabled} onPress={onPress} style={[s.button, disabled && { opacity:.5 }]}><Text style={s.buttonText}>{title}</Text></Pressable>
const titleFor = booking => booking.listingTitle || (booking.acceptedTermsSnapshotId ? 'Accepted quote booking' : 'Booking')
export default function VendorBookings({ session, onBack, initialBooking }) {
  const [vendors, setVendors] = useState([]), [vendorId, setVendorId] = useState(initialBooking?.vendorId || ''), [bookings, setBookings] = useState([]), [booking, setBooking] = useState(initialBooking ? { ...initialBooking, source: 'direct' } : null)
  const [vendorLoading, setVendorLoading] = useState(true), [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [vendorError, setVendorError] = useState(''), [sourceErrors, setSourceErrors] = useState([]), [error, setError] = useState(''), [vendorVersion, setVendorVersion] = useState(0), [version, setVersion] = useState(0), [reason, setReason] = useState(''), [declining, setDeclining] = useState(false)
  const inFlight = useRef(false)
  const [cancelling, setCancelling] = useState(false)
  useEffect(() => { let active=true; setVendorLoading(true); setVendorError(''); request('/vendors/mine', session.accessToken).then(data => { if (active) { setVendors(data.vendors || []); setVendorId(id => data.vendors?.some(v => v.id === id) ? id : data.vendors?.[0]?.id || '') } }).catch(e => { if (active) setVendorError(e.message) }).finally(() => { if (active) setVendorLoading(false) }); return () => { active=false } }, [session.accessToken, vendorVersion])
  useEffect(() => {
    if (!vendorId) { setBookings([]); return }
    let active=true; setLoading(true); setSourceErrors([]); setBookings([])
    const base = `/vendors/${encodeURIComponent(vendorId)}`
    Promise.allSettled([request(`${base}/remote-bookings`, session.accessToken), request(`${base}/bookings`, session.accessToken)]).then(results => {
      if (!active) return
      const sources = ['direct', 'transaction'], labels = ['Service listing bookings', 'Quote and other bookings']
      const rows = [], errors = []
      results.forEach((result, index) => { if (result.status === 'fulfilled') rows.push(...(result.value.bookings || []).map(item => ({ ...item, source:sources[index] }))); else errors.push(`${labels[index]}: ${result.reason.message}`) })
      rows.sort ( (a,b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) )
      setBookings(rows); setSourceErrors(errors)
    }).finally(() => { if (active) setLoading(false) })
    return () => { active=false }
  }, [vendorId, session.accessToken, version])
  const act = async action => {
    if (inFlight.current) return
    if (action === 'decline' && !reason.trim()) { setError('Enter a reason for declining.'); return }
    inFlight.current=true; setBusy(true); setError('')
    const { path, body } = bookingActionRequest(booking, action, reason.trim())
    try { const updated = await request(path, session.accessToken, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) }); const item = { ...updated, source:booking.source }; setBooking(item); setBookings(items => items.map(row => row.id === item.id && row.source === item.source ? item : row)); setDeclining(false); setReason('') }
    catch (e) { setError(e.message) } finally { inFlight.current=false; setBusy(false) }
  }
  const cancelBooking = async () => {
    if (inFlight.current) return
    if (!reason.trim()) { setError('Enter a reason for cancellation.'); return }
    inFlight.current=true; setBusy(true); setError('')
    const { path, body } = bookingCancelRequest(booking, reason.trim())
    try {
      await request(path, session.accessToken, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) })
      setBooking(null); setCancelling(false); setReason(''); setVersion(n => n + 1)
    } catch (e) { setError(e.message) } finally { inFlight.current=false; setBusy(false) }
  }
  return <View style={s.page}><VendorScreenHeader title="Booking requests" onBack={booking ? () => { if (!inFlight.current) { setBooking(null); setDeclining(false); setCancelling(false); setReason(''); setError('') } } : onBack} backLabel={booking ? 'Back to bookings' : 'Back to profile'}/><Text style={s.text}>Bookings from service listings and accepted quotes appear here.</Text>{(loading || vendorLoading) && <ActivityIndicator color="#315f83"/>}{!!vendorError && <View style={s.card}><Text style={s.error}>{vendorError}</Text><Button title="Retry" onPress={() => setVendorVersion(n => n + 1)}/></View>}{!booking && sourceErrors.length > 0 && <View style={s.card}>{sourceErrors.map(message => <Text key={message} style={s.error}>{message}</Text>)}<Button title="Retry loading bookings" onPress={() => setVersion(n => n + 1)}/></View>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text></View>}
    {!booking && <>{vendors.map(v => <Pressable key={v.id} accessibilityRole="radio" accessibilityState={{ checked:vendorId === v.id }} onPress={() => { setBooking(null); setVendorId(v.id) }} style={[s.choice,vendorId === v.id && s.selected]}><Text style={s.text}>{v.tradingName || v.legalName}</Text></Pressable>)}{!vendorLoading && !vendorError && !vendors.length && <Text style={s.text}>Create a business profile first.</Text>}{!loading && !vendorLoading && !sourceErrors.length && !vendorError && !!vendorId && !bookings.length && <Text style={s.text}>No booking requests yet.</Text>}{bookings.map(b => <Pressable key={`${b.source}:${b.id}`} accessibilityRole="button" style={s.card} onPress={() => { setBooking(b); setDeclining(false); setCancelling(false); setReason(''); setError('') }}><Text style={s.heading}>{titleFor(b)}</Text><Text style={s.text}>{bookingSourceLabel(b)} · {String(b.state).replace(/_/g, ' ')}</Text>{!!b.customerName && <Text style={s.text}>{b.customerName}</Text>}<Text style={s.link}>View request</Text></Pressable>)}</>}
    {booking && <View style={s.card}><Text style={s.heading}>{titleFor(booking)}</Text><Text style={s.text}>Source: {bookingSourceLabel(booking)}</Text><Text style={s.text}>Status: {String(booking.state).replace(/_/g,' ')}</Text><Text style={s.text}>Customer: {booking.customerName || (booking.customerUserId ? `Reference ${booking.customerUserId}` : 'Not provided')}</Text><Text style={s.text}>When: {booking.slotStart && booking.slotEnd ? `${new Date(booking.slotStart).toLocaleString()} – ${new Date(booking.slotEnd).toLocaleString()}` : 'Not provided'} (your device time)</Text>{typeof booking.requestedTerms?.scope === 'string' && !!booking.requestedTerms.scope && <Text style={s.text}>Scope: {booking.requestedTerms.scope}</Text>}{booking.requestedTerms?.totalMinor != null && !!booking.requestedTerms?.currency && <Text style={s.text}>Agreed amount: {booking.requestedTerms.currency} {(Number(booking.requestedTerms.totalMinor) / 100).toFixed(2)}</Text>}{!!booking.requestedTerms?.notes && <Text style={s.text}>Notes: {booking.requestedTerms.notes}</Text>}{booking.state === 'requested' && <><Button title="Accept request" disabled={busy} onPress={() => act('accept')}/>{declining ? <><TextInput accessibilityLabel="Reason for declining" placeholder="Reason for declining" value={reason} onChangeText={setReason} maxLength={1000} multiline style={s.input}/><Button title="Confirm decline" disabled={busy} onPress={() => act('decline')}/><Button title="Keep request" disabled={busy} onPress={() => setDeclining(false)}/></> : <Button title="Decline request" disabled={busy} onPress={() => { setCancelling(false); setReason(''); setError(''); setDeclining(true) }}/>}</>}{booking.state === 'confirmed' && <Button title="Start work" disabled={busy} onPress={() => act('start')}/>} {canCompleteBooking(booking) && <Button title="Mark work complete" disabled={busy} onPress={() => Alert.alert('Mark work complete?', 'The customer will be asked to confirm completion.', [{ text:'Cancel', style:'cancel' }, { text:'Complete', onPress:() => act('complete') }])}/>} {booking.state === 'completed_awaiting' && <Text style={s.text}>Waiting for customer confirmation.</Text>}{canCancelBooking(booking) && (cancelling ? <><TextInput accessibilityLabel="Reason for cancellation" placeholder="Reason for cancellation" value={reason} onChangeText={setReason} maxLength={1000} multiline style={s.input}/><Button title="Confirm cancellation" disabled={busy} onPress={cancelBooking}/><Button title="Keep booking" disabled={busy} onPress={() => { setCancelling(false); setReason(''); setError('') }}/></> : <Button title="Cancel booking" disabled={busy} onPress={() => { setDeclining(false); setReason(''); setError(''); setCancelling(true) }}/>) }</View>}
    {!!booking && <VendorBookingChanges key={`${booking.source}:${booking.id}`} booking={booking} token={session.accessToken} request={request} onUpdated={item => { setBooking(previous => previous && previous.id === item.id && previous.source === item.source ? { ...previous, ...item } : previous); setBookings(items => items.map(row => row.id === item.id && row.source === item.source ? { ...row, ...item } : row)) }}/> }
    {!!booking && <View style={s.card}><PaymentRecords key={`${booking.source}:${booking.id}`} parentType="booking" parentId={booking.id} state={booking.state} token={session.accessToken} request={paymentRequest} vendor/></View>}
  </View>
}
const s=StyleSheet.create({page:{padding:16,gap:12},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#344b61'},card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10},choice:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626',lineHeight:20}})
