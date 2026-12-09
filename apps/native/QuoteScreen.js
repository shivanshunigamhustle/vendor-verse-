import React, { useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { parseLocalTime } from './booking-time.cjs'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function post(path, token, body) {
  const response = await fetch(API + path, { method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`}, body:JSON.stringify(body) })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to complete the request. Please try again.')
  return data
}

export default function QuoteScreen({ listing, session, onBack, onSignIn }) {
  const [title, setTitle] = useState(''), [scope, setScope] = useState(''), [quantity, setQuantity] = useState(''), [budget, setBudget] = useState(''), [timeline, setTimeline] = useState(''), [deadline, setDeadline] = useState('')
  const [draft, setDraft] = useState(null), [success, setSuccess] = useState(false), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  async function submit() {
    if (inFlight.current) return
    const end = parseLocalTime(deadline)
    if (title.trim().length < 5 || !scope.trim() || !end || end <= new Date()) { setError('Enter a title of at least five characters, a scope and a future deadline.'); return }
    if (!listing.categoryId || !listing.vendor?.id) { setError('This listing does not have the category or vendor information needed to request a quote.'); return }
    inFlight.current = true; setBusy(true); setError('')
    let id = draft
    try {
      if (!id) {
        const requirements = { title:title.trim(), scope:scope.trim(), listingId:listing.id, ...(quantity.trim() ? { quantity:quantity.trim() } : {}), ...(budget.trim() ? { budget:budget.trim() } : {}), ...(timeline.trim() ? { timeline:timeline.trim() } : {}) }
        const data = await post('/rfqs', session.accessToken, { categoryId:listing.categoryId, kind:listing.listingType === 'product' ? 'goods' : 'service', requirements })
        id = data.id
        if (!id) throw new Error('The server did not return the draft request ID. Check Activity before trying again.')
        setDraft(id)
      }
      await post(`/rfqs/${encodeURIComponent(id)}/open`, session.accessToken, { quoteDeadlineAt:end.toISOString(), vendorIds:[listing.vendor.id] })
      setSuccess(true)
    } catch (e) { setError(id ? `${e.message} Check Activity before retrying: the request may have been sent or may remain a draft.` : `${e.message || 'Cannot reach the marketplace.'} Check Activity for a draft before trying again.`) } finally { inFlight.current = false; setBusy(false) }
  }
  return <View style={s.page}><Pressable accessibilityRole="button" onPress={onBack}><Text style={s.link}>‹ Back to listing</Text></Pressable><Text style={s.title}>Request quotation</Text><Text style={s.text}>{listing.title} · {listing.vendor?.name || 'Vendor'}</Text>
    {!session ? <View style={s.card}><Text style={s.text}>Sign in to request a quote.</Text><Pressable accessibilityRole="button" onPress={onSignIn}><Text style={s.link}>Sign in</Text></Pressable></View> : success ? <View style={s.card}><Text style={s.heading}>Quotation request sent</Text><Text style={s.text}>Your request is available in Activity under RFQs.</Text></View> : <View style={s.card}>
      <Text style={s.heading}>What do you need?</Text><TextInput accessibilityLabel="Request title" placeholder="Short title" value={title} onChangeText={setTitle} editable={!draft} style={s.input}/><TextInput accessibilityLabel="Scope" placeholder="Describe the work or items" multiline value={scope} onChangeText={setScope} editable={!draft} style={s.input}/><TextInput accessibilityLabel="Quantity" placeholder="Quantity (optional)" value={quantity} onChangeText={setQuantity} editable={!draft} style={s.input}/><TextInput accessibilityLabel="Budget" placeholder="Budget (optional)" value={budget} onChangeText={setBudget} editable={!draft} style={s.input}/><TextInput accessibilityLabel="Timeline" placeholder="Timeline (optional)" value={timeline} onChangeText={setTimeline} editable={!draft} style={s.input}/><TextInput accessibilityLabel="Quote deadline" placeholder="Quotes needed by: YYYY-MM-DD HH:mm" value={deadline} onChangeText={setDeadline} style={s.input}/><Text style={s.text}>Time is in your device's time zone. Only this listing's vendor receives the request; your contact details stay hidden.</Text>{!!draft && <Text style={s.text}>Your draft is saved. Its details cannot be changed here; update the deadline and retry sending.</Text>}{!!error && <Text style={s.error}>{error}</Text>}<Pressable accessibilityRole="button" accessibilityState={{ disabled:busy }} disabled={busy} onPress={submit} style={s.button}>{busy ? <ActivityIndicator color="#315f83"/> : <Text style={s.link}>{draft ? 'Send draft RFQ' : 'Send RFQ'}</Text>}</Pressable>
    </View>}
  </View>
}
const s = StyleSheet.create({page:{padding:16,gap:12},title:{fontSize:24,fontWeight:'800',color:'#14284b'},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#5e6c88'},card:{backgroundColor:'#fff',borderRadius:16,padding:16,gap:12},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b',minHeight:46},button:{backgroundColor:'#eaf3f8',padding:12,borderRadius:10,alignSelf:'flex-start'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626'}})
