import VendorScreenHeader from './VendorScreenHeader'
import VendorListingEdit from './VendorListingEdit'
import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
const key = () => `native-listing-${Date.now()}-${Math.random().toString(36).slice(2)}`
async function request(path, token, options = {}) {
  let response
  try { response = await fetch(API + path, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } }) }
  catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) { const error = new Error(typeof data.message === 'string' ? data.message : 'Unable to complete this request.'); error.status = response.status; throw error }
  return data
}
const Button = ({ title, onPress, disabled }) => <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.button, disabled && { opacity: .5 }]}><Text style={s.buttonText}>{title}</Text></Pressable>
export default function VendorListings({ session, onBack, onSetup }) {
  const [vendors, setVendors] = useState([]), [vendor, setVendor] = useState(null), [listings, setListings] = useState([]), [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0)
  const [editing, setEditing] = useState(null)
  const [creating, setCreating] = useState(false), [category, setCategory] = useState(''), [type, setType] = useState('service'), [title, setTitle] = useState(''), [description, setDescription] = useState(''), [gates, setGates] = useState(null)
  const submission = useRef(null), inFlight = useRef(false)
  useEffect(() => { let active = true; setLoading(true); setError(''); request('/vendors/mine', session.accessToken).then(data => { if (active) { setVendors(data.vendors || []); setVendor(current => (data.vendors || []).find(v => v.id === current?.id) || data.vendors?.[0] || null) } }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [session.accessToken, version])
  useEffect(() => {
    if (!vendor) return
    let active = true; setLoading(true); setError(''); setGates(null); setListings([]); setCategories([])
    Promise.all([request(`/vendors/${encodeURIComponent(vendor.id)}/listings`, session.accessToken), request(`/taxonomy/categories?countryCode=${encodeURIComponent(vendor.registrationCountry)}`, session.accessToken)])
      .then(([l, c]) => { if (active) { setListings(l.listings || []); setCategories(c.items || []) } }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [vendor, session.accessToken])
  const create = async () => {
    if (inFlight.current) return
    if (!category || title.trim().length < 5 || title.trim().length > 200 || description.trim().length > 4000) { setError('Choose a category and enter a title of 5 to 200 characters.'); return }
    if (!submission.current) submission.current = { key: key(), body: { categoryId: category, listingType: type, title: title.trim(), ...(description.trim() ? { description: description.trim() } : {}) } }
    inFlight.current = true; setBusy(true); setError('')
    try { const listing = await request(`/vendors/${encodeURIComponent(vendor.id)}/listings`, session.accessToken, { method:'POST', headers:{ 'Content-Type':'application/json', 'Idempotency-Key':submission.current.key }, body:JSON.stringify(submission.current.body) }); setListings(old => [listing, ...old]); submission.current = null; setCreating(false); setTitle(''); setDescription(''); setCategory('') }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 409 && e.status !== 429) { submission.current = null; setError(e.message) } else setError(e.message + ' Retry the same request.') }
    finally { inFlight.current = false; setBusy(false) }
  }
  const action = async (listing, kind) => {
    if (inFlight.current) return
    inFlight.current = true; setBusy(true); setError('')
    try { if (kind === 'gates') { const data = await request(`/vendors/${encodeURIComponent(vendor.id)}/publication-gates?listingId=${encodeURIComponent(listing.id)}`, session.accessToken); setGates({ ...data, listingId:listing.id }) } else { const updated = await request(`/listings/${encodeURIComponent(listing.id)}/${kind}`, session.accessToken, { method:'POST' }); setListings(old => old.map(item => item.id === listing.id ? updated : item)); setGates(null) } }
    catch (e) { setError(e.message) } finally { inFlight.current = false; setBusy(false) }
  }
  const locked = !!submission.current
  return <View style={s.page}><VendorScreenHeader title="My listings" onBack={onBack}/>{loading && <ActivityIndicator color="#315f83"/>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text>{!creating && <Button title="Retry" onPress={() => setVersion(v => v + 1)}/>}</View>}
    {!loading && !error && !vendors.length && <View style={s.card}><Text style={s.text}>Create a vendor profile before adding a listing.</Text><Button title="Vendor setup" onPress={onSetup}/></View>}
    {!!vendors.length && <><Text style={s.heading}>Business</Text>{vendors.map(v => <Pressable key={v.id} disabled={busy || locked} accessibilityRole="radio" accessibilityState={{ checked: v.id === vendor?.id }} onPress={() => { setVendor(v); setCreating(false); setEditing(null); setCategory('') }} style={[s.choice,v.id === vendor?.id && s.selected]}><Text style={s.text}>{v.tradingName || v.legalName}</Text></Pressable>)}
      {editing ? <VendorListingEdit listing={editing} session={session} onCancel={() => setEditing(null)} onSaved={updated => { setListings(old => old.map(item => item.id === updated.id ? updated : item)); setEditing(null); setGates(null); setError('') }}/> : !creating ? <><Button title="Add listing" disabled={loading || busy || !!error} onPress={() => setCreating(true)}/>{!loading && !listings.length && <Text style={s.text}>No listings yet. New listings begin as drafts.</Text>}{listings.map(l => <View key={l.id} style={s.card}><Text style={s.heading}>{l.title}</Text><Text style={s.text}>Status: {String(l.contentState || '').replace(/_/g,' ')}</Text>{['draft','changes_requested','approved','paused'].includes(l.contentState) && <Button title="Edit listing" disabled={busy} onPress={() => { setError(''); setEditing(l) }}/>} {['draft','changes_requested'].includes(l.contentState) && <Button title="Submit for review" disabled={busy} onPress={() => action(l, 'submit')}/>}{l.contentState === 'approved' && <Button title="Pause listing" disabled={busy} onPress={() => Alert.alert('Pause listing?', 'Customers cannot find or book it until it is resumed.', [{ text:'Cancel', style:'cancel' }, { text:'Pause', onPress:() => action(l, 'pause') }])}/>} {l.contentState === 'paused' && <Button title="Resume listing" disabled={busy} onPress={() => action(l, 'resume')}/>} {['draft','pending_review','changes_requested','approved','paused'].includes(l.contentState) && <Button title="Unpublish listing" disabled={busy} onPress={() => Alert.alert('Unpublish listing?', 'Customers will no longer see this listing. The server determines whether it can be published again.', [{ text:'Cancel', style:'cancel' }, { text:'Unpublish', style:'destructive', onPress:() => action(l, 'unpublish') }])}/>}<Button title="Publication checklist" disabled={busy} onPress={() => action(l, 'gates')}/>{gates?.listingId === l.id && <><Text style={s.text}>{gates.canPublish ? 'Publication checks met.' : 'Publication checks are not all met.'}</Text>{gates.gates?.map(g => <Text key={g.id} style={s.text}>{g.id.replace(/_/g,' ')}: {g.met === true ? 'Met' : g.met === false ? 'Not met' : 'Cannot be checked yet'}{g.detail ? ` — ${g.detail}` : ''}</Text>)}</>}</View>)}</> : <View style={s.card}><Text style={s.heading}>New draft</Text><Text style={s.text}>Select a category</Text>{categories.map(c => <Pressable key={c.categoryId} disabled={locked} accessibilityRole="radio" accessibilityState={{ checked: category === c.categoryId }} onPress={() => setCategory(c.categoryId)} style={[s.choice,category === c.categoryId && s.selected]}><Text style={s.text}>{c.name}</Text></Pressable>)}{!categories.length && <Text style={s.text}>No categories are available for this business country.</Text>}<Text style={s.text}>Listing type</Text>{['service','product'].map(t => <Pressable key={t} disabled={locked} accessibilityRole="radio" accessibilityState={{ checked: type === t }} onPress={() => setType(t)} style={[s.choice,type === t && s.selected]}><Text style={s.text}>{t === 'service' ? 'Service' : 'Product'}</Text></Pressable>)}<TextInput accessibilityLabel="Listing title" placeholder="Listing title" value={title} onChangeText={setTitle} editable={!locked} maxLength={200} style={s.input}/><TextInput accessibilityLabel="Listing description" placeholder="Description (optional)" value={description} onChangeText={setDescription} editable={!locked} maxLength={4000} multiline style={s.input}/><Text style={s.text}>Price is not provided. A draft is not public.</Text><Button title={locked ? 'Retry saving draft' : 'Save draft'} disabled={busy} onPress={create}/><Button title="Cancel" disabled={busy || locked} onPress={() => setCreating(false)}/></View>}
    </>}
  </View>
}
const s=StyleSheet.create({page:{padding:16,gap:12},title:{fontSize:26,fontWeight:'800',color:'#14284b'},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#344b61'},card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10},choice:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626',lineHeight:20}})
