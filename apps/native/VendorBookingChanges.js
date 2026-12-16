import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { bookingDetailPath, bookingModificationDecision, canDecideModification } from './vendor-booking.cjs'

const label = key => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ')
function Terms({ value, prefix = '' }) {
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
    if (!entries.length) return <Text style={s.text}>{prefix || 'Terms'}: None</Text>
    return entries.map(([key, item]) => <Terms key={key} value={item} prefix={prefix ? `${prefix} / ${label(key)}` : label(key)} />)
  }
  return <Text style={s.text}>{prefix}: {value === null ? 'Not specified' : String(value)}</Text>
}

export default function VendorBookingChanges({ booking, token, request, onUpdated }) {
  const [detail, setDetail] = useState(null), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0)
  const inFlight = useRef(false)
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setDetail(null)
    request(bookingDetailPath(booking), token).then(data => { if (active) setDetail(data) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [booking.id, booking.source, booking.state, token, version])
  const decide = async accept => {
    if (inFlight.current || !detail?.openModification) return
    inFlight.current = true; setBusy(true); setError('')
    const { path, body } = bookingModificationDecision(booking, detail.openModification.id, accept)
    try {
      await request(path, token, { method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body) })
      setDetail(null)
      try {
        const updated = await request(bookingDetailPath(booking), token)
        setDetail(updated); onUpdated({ ...updated, source:booking.source })
      } catch (e) { setError(`Decision saved. Could not refresh the booking: ${e.message}`) }
    } catch (e) { setError(e.message) } finally { inFlight.current = false; setBusy(false) }
  }
  const proposal = detail?.openModification
  return <View style={s.card}>
    <Text style={s.heading}>Booking changes</Text>
    {loading && <ActivityIndicator color="#315f83" />}
    {!!error && <><Text style={s.error}>{error}</Text><Pressable accessibilityRole="button" disabled={busy} onPress={() => setVersion(n => n + 1)}><Text style={s.link}>Refresh changes</Text></Pressable></>}
    {!loading && detail && !proposal && <Text style={s.text}>No open change request.</Text>}
    {!!proposal && <>
      <Text style={s.text}>{proposal.proposedBy === 'customer' ? 'Requested by customer' : 'Requested by your business'}</Text>
      <Text style={s.text}>Current terms remain in force until the other party accepts.</Text>
      <Text style={s.heading}>Current terms</Text>
      <Terms value={detail.requestedTerms || {}} />
      <Text style={s.heading}>Proposed terms</Text>
      <Terms value={proposal.proposedTerms} />
      {booking.source === 'transaction' && <Text style={s.text}>Accepting replaces the current terms with the proposed terms shown above.</Text>}
      {proposal.proposedBy === 'customer' && canDecideModification({ ...booking, state:detail.state }) && <>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled:busy }} disabled={busy} style={[s.button, busy && s.disabled]} onPress={() => Alert.alert('Accept these changes?', 'The proposed terms will become effective.', [{ text:'Keep current terms', style:'cancel' }, { text:'Accept changes', onPress:() => decide(true) }])}><Text style={s.buttonText}>Accept changes</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled:busy }} disabled={busy} style={[s.button, busy && s.disabled]} onPress={() => Alert.alert('Decline these changes?', 'The current terms will remain in force.', [{ text:'Go back', style:'cancel' }, { text:'Decline changes', onPress:() => decide(false) }])}><Text style={s.buttonText}>Decline changes</Text></Pressable>
      </>}
      {proposal.proposedBy === 'vendor' && <Text style={s.text}>Waiting for the customer to respond.</Text>}
      {!canDecideModification({ ...booking, state:detail.state }) && <Text style={s.text}>This booking can no longer be changed.</Text>}
    </>}
  </View>
}
const s = StyleSheet.create({ card:{ backgroundColor:'#fff', padding:16, borderRadius:16, gap:10 }, heading:{ fontSize:16, fontWeight:'700', color:'#14284b' }, text:{ fontSize:14, lineHeight:21, color:'#344b61' }, error:{ color:'#a32626', lineHeight:20 }, link:{ color:'#315f83', fontWeight:'700' }, button:{ backgroundColor:'#315f83', borderRadius:12, padding:13, alignItems:'center' }, buttonText:{ color:'#fff', fontWeight:'800' }, disabled:{ opacity:.5 } })
