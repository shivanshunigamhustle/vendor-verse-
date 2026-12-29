import React, { useEffect, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'

export default function BookingConflicts({ booking, token, request, refresh, styles }) {
  const [others, setOthers] = useState([]), [error, setError] = useState(''), [busy, setBusy] = useState(false), [version, setVersion] = useState(0)
  useEffect(() => {
    let active = true
    setOthers([]); setError('')
    if (booking.state !== 'confirmed') return () => { active = false }
    request(`/remote-bookings/${encodeURIComponent(booking.id)}`, token).then(detail =>
      Promise.all((detail.conflictingBookingIds || []).map(id => request(`/remote-bookings/${encodeURIComponent(id)}`, token)))
    ).then(rows => { if (active) setOthers(rows.filter(row => row.state === 'confirmed')) }).catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [booking.id, booking.state, token, version])
  const resolve = other => Alert.alert('Resolve overlap?', `Keep this booking and cancel ${other.listingTitle || 'the overlapping booking'}?`, [
    { text: 'Keep both', style: 'cancel' },
    { text: 'Cancel other booking', style: 'destructive', onPress: async () => {
      if (busy) return
      setBusy(true); setError('')
      try { await request('/bookings/conflicts/resolve', token, 'POST', { keepBookingId: booking.id, cancelBookingIds: [other.id] }); setVersion(n => n + 1); refresh() }
      catch (e) { setError(e.message) }
      finally { setBusy(false) }
    } },
  ])
  return <View>{!!error && <><Text style={styles.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setVersion(n => n + 1)}><Text style={styles.link}>Retry loading overlaps</Text></Pressable></>}{others.map(other => <View key={other.id} style={styles.quote}><Text style={styles.heading}>Overlapping booking</Text><Text style={styles.muted}>{other.listingTitle || 'Booking'} · {other.vendorName || 'Vendor'}</Text><Text style={styles.muted}>{other.slotStart ? new Date(other.slotStart).toLocaleString() : 'Time not provided'}</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => resolve(other)} style={styles.button}><Text style={styles.buttonText}>Keep this booking and cancel the other</Text></Pressable></View>)}</View>
}
