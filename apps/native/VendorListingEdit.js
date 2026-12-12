import React, { useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { parsePaymentAmount } from '../../packages/shared/payment-amount.js'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
const displayMinor = amount => amount == null ? '' : (amount / 100).toFixed(2)
export default function VendorListingEdit({ listing, session, onCancel, onSaved }) {
  const priced = listing.priceOnRequest || listing.priceMinMinor != null || listing.priceMaxMinor != null
  const foreign = listing.priceCurrency && listing.priceCurrency !== 'INR' && !listing.priceOnRequest && priced
  const [title, setTitle] = useState(listing.title || ''), [description, setDescription] = useState(listing.description || '')
  const [mode, setMode] = useState(foreign ? 'keep' : listing.priceOnRequest ? 'request' : priced ? 'stated' : 'none')
  const [min, setMin] = useState(displayMinor(listing.priceMinMinor)), [max, setMax] = useState(displayMinor(listing.priceMaxMinor)), [unit, setUnit] = useState(listing.priceUnit || '')
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const inFlight = useRef(false)
  const save = async () => {
    if (inFlight.current) return
    if (title.trim().length < 5 || title.trim().length > 200) { setError('Enter a title of 5 to 200 characters.'); return }
    if (listing.description && !description.trim()) { setError('The current API cannot clear an existing description. Enter a description to continue.'); return }
    let price = {}
    if (mode === 'request') price = { priceOnRequest: true }
    if (mode === 'stated') {
      const low = parsePaymentAmount(min), high = max.trim() ? parsePaymentAmount(max) : low
      if (low === null || high === null || high < low) { setError('Enter valid non-negative prices with up to two decimal places. The maximum cannot be below the minimum.'); return }
      if (unit.trim().length > 60) { setError('The price unit must be 60 characters or fewer.'); return }
      price = { priceOnRequest: false, priceMinMinor: low, priceMaxMinor: high, priceCurrency: 'INR', ...(unit.trim() ? { priceUnit: unit.trim() } : {}) }
    }
    const body = { title: title.trim(), ...(description.trim() ? { description: description.trim() } : {}), ...price }
    inFlight.current = true; setBusy(true); setError('')
    try {
      const response = await fetch(`${API}/listings/${encodeURIComponent(listing.id)}`, { method:'PATCH', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${session.accessToken}` }, body:JSON.stringify(body) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Could not save the listing.')
      onSaved(data)
    } catch (e) { setError(e.message || 'Cannot reach the marketplace. Try again.') } finally { inFlight.current = false; setBusy(false) }
  }
  const choices = [...(!priced ? [['none','No price']] : []), ...(foreign ? [['keep','Keep existing price']] : []), ['stated','Price in INR'], ['request','Price on request']]
  return <View style={s.card}><Text style={s.heading}>Edit listing</Text>{listing.contentState === 'approved' && <Text style={s.warning}>Saving sends this approved listing back for review. It will be hidden until approved again.</Text>}<Text style={s.label}>Title</Text><TextInput accessibilityLabel="Listing title" value={title} onChangeText={setTitle} maxLength={200} style={s.input}/><Text style={s.label}>Description</Text><TextInput accessibilityLabel="Listing description" value={description} onChangeText={setDescription} maxLength={4000} multiline style={s.input}/><Text style={s.label}>Price</Text>{choices.map(([id,label]) => <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: mode === id }} onPress={() => setMode(id)} style={[s.choice, mode === id && s.selected]}><Text style={s.text}>{label}</Text></Pressable>)}{priced && <Text style={s.text}>The API cannot clear an existing price or price unit.</Text>}{mode === 'stated' && <><TextInput accessibilityLabel="Minimum price in rupees" placeholder="From (₹)" keyboardType="decimal-pad" value={min} onChangeText={setMin} style={s.input}/><TextInput accessibilityLabel="Maximum price in rupees" placeholder="To (₹), optional" keyboardType="decimal-pad" value={max} onChangeText={setMax} style={s.input}/><TextInput accessibilityLabel="Price unit" placeholder="Per unit, optional" value={unit} onChangeText={setUnit} maxLength={60} style={s.input}/></>}{!!error && <Text style={s.error}>{error}</Text>}<Pressable accessibilityRole="button" disabled={busy} onPress={save} style={s.button}><Text style={s.buttonText}>{busy ? 'Saving…' : 'Save changes'}</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={onCancel} style={s.choice}><Text style={s.text}>Cancel</Text></Pressable></View>
}
const s=StyleSheet.create({card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10},heading:{fontSize:17,fontWeight:'700',color:'#14284b'},label:{fontSize:14,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#344b61'},warning:{fontSize:14,lineHeight:21,color:'#8a5a14'},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},choice:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800'},error:{color:'#a32626',lineHeight:20}})
