import React, { useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { parseLocalTime } from './booking-time.cjs'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')

export default function BookingScreen({ listing, session, onBack, onSignIn }) {
  const [start, setStart] = useState(''), [end, setEnd] = useState(''), [notes, setNotes] = useState('')
  const [mode, setMode] = useState('scheduled'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [created, setCreated] = useState(null)
  const key = useRef(`native-booking-${Date.now()}-${Math.random().toString(36).slice(2)}`)
  const inFlight = useRef(false)
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
  const submit = async () => {
    if (inFlight.current) return
    const from = parseLocalTime(start), to = parseLocalTime(end)
    if (!from || !to || to <= from || from <= new Date()) { setError('Enter a future start and a later end using YYYY-MM-DD HH:mm.'); return }
    if (!tz) { setError('Your device time zone is unavailable. Check your device settings.'); return }
    inFlight.current = true; setBusy(true); setError('')
    try {
      const response = await fetch(`${API}/remote-bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.accessToken}`, 'Idempotency-Key': key.current }, body: JSON.stringify({ listingId: listing.id, mode, slotStart: from.toISOString(), slotEnd: to.toISOString(), timeZone: tz, requestedTerms: notes.trim() ? { notes: notes.trim() } : {} }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) { if (response.status === 409) key.current = `native-booking-${Date.now()}-${Math.random().toString(36).slice(2)}`; throw new Error(typeof data.message === 'string' ? data.message : 'Could not create the booking. Please try again.') }
      setCreated(data.bookings?.[0] || data)
    } catch (e) { setError(e.message || 'Cannot reach the marketplace. Please try again.') } finally { inFlight.current = false; setBusy(false) }
  }
  return <View style={s.page}><Pressable accessibilityRole="button" onPress={onBack}><Text style={s.link}>‹ Back to listing</Text></Pressable><Text style={s.title}>Request a booking</Text><Text style={s.text}>{listing.title}</Text>
    {!session ? <View style={s.card}><Text style={s.text}>Sign in to request a booking.</Text><Pressable accessibilityRole="button" onPress={onSignIn}><Text style={s.link}>Sign in</Text></Pressable></View> : created ? <View style={s.card}><Text style={s.heading}>{created.state === 'confirmed' ? 'Booking confirmed' : 'Request sent to the vendor'}</Text><Text style={s.text}>Status: {String(created.state || '').replace(/_/g, ' ')}</Text></View> : <View style={s.card}>
      <Text style={s.text}>Cancellation policy details are not available here. Contact the vendor before booking if you need the terms.</Text>
      {listing.instantBooking && <View style={s.modes}>{['scheduled', 'instant'].map(value => <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === value }} key={value} onPress={() => setMode(value)} style={[s.pill, mode === value && s.selected]}><Text style={mode === value ? s.selectedText : s.link}>{value === 'scheduled' ? 'Request' : 'Instant'}</Text></Pressable>)}</View>}
      <Text style={s.text}>Enter times in your device time zone{tz ? ` (${tz})` : ''}.</Text><TextInput accessibilityLabel="Start date and time" placeholder="Start: YYYY-MM-DD HH:mm" value={start} onChangeText={setStart} style={s.input}/><TextInput accessibilityLabel="End date and time" placeholder="End: YYYY-MM-DD HH:mm" value={end} onChangeText={setEnd} style={s.input}/><TextInput accessibilityLabel="Notes for the vendor" placeholder="Notes for the vendor (optional)" multiline value={notes} onChangeText={setNotes} style={s.input}/><Text style={s.text}>{mode === 'instant' ? 'The slot is reserved when confirmed, subject to availability.' : 'The vendor must accept your request.'}</Text>{!!error && <Text style={s.error}>{error}</Text>}<Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={submit} style={s.button}>{busy ? <ActivityIndicator color="#315f83"/> : <Text style={s.link}>{mode === 'instant' ? 'Confirm booking' : 'Send request'}</Text>}</Pressable>
    </View>}
  </View>
}
const s = StyleSheet.create({page:{padding:16,gap:12},title:{fontSize:24,fontWeight:'800',color:'#14284b'},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#5e6c88'},card:{backgroundColor:'#fff',borderRadius:16,padding:16,gap:12},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b',minHeight:46},modes:{flexDirection:'row',gap:8},pill:{padding:10,borderRadius:20,backgroundColor:'#eaf3f8'},selected:{backgroundColor:'#315f83'},selectedText:{color:'#fff',fontWeight:'700'},button:{backgroundColor:'#eaf3f8',padding:12,borderRadius:10,alignSelf:'flex-start'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626'}})
