import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import VendorScreenHeader from './VendorScreenHeader'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
const enc = encodeURIComponent
const queues = { listings: '/admin/listings', duplicates: '/admin/listing-duplicates', images: '/admin/vendor-profile-images' }

export default function AdminReview({ session, onBack }) {
  const [queue, setQueue] = useState('listings'), [cursors, setCursors] = useState([]), [data, setData] = useState(null)
  const [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0), [reasons, setReasons] = useState({})
  const request = async (path, options = {}) => {
    if (!API) throw new Error('Configure the marketplace API before reviewing listings.')
    const response = await fetch(API + path, { ...options, headers: { Authorization: `Bearer ${session.accessToken}`, ...(options.body ? { 'Content-Type': 'application/json' } : {}) } })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(typeof body.message === 'string' ? body.message : 'Unable to complete the request.')
    return body
  }
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setData(null)
    const cursor = cursors[cursors.length - 1]
    request(`${queues[queue]}?limit=50${cursor ? `&cursor=${enc(cursor)}` : ''}`).then(result => { if (active) setData(result) }).catch(e => { if (active) setError(e.message || 'Unable to load the queue.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [queue, cursors, version, session.accessToken])
  const decide = async (path, key, body) => {
    const reason = (reasons[key] || '').trim()
    if (!reason || busy) return
    setBusy(true); setError('')
    try { await request(path, { method: 'POST', body: JSON.stringify({ ...body, reason }) }); setReasons(current => ({ ...current, [key]: '' })); setVersion(n => n + 1) }
    catch (e) { setError(e.message || 'Unable to save the decision.') } finally { setBusy(false) }
  }
  const openFile = async path => {
    if (busy) return
    setBusy(true); setError('')
    try { const result = await request(path); await Linking.openURL(result.url) } catch (e) { setError(e.message || 'Unable to open the file.') } finally { setBusy(false) }
  }
  const button = (label, action, disabled = false) => <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || disabled }} disabled={busy || disabled} onPress={action} style={[s.button, (busy || disabled) && s.disabled]}><Text style={s.buttonText}>{label}</Text></Pressable>
  const reasonInput = key => <TextInput accessibilityLabel="Decision reason" placeholder="Decision reason" value={reasons[key] || ''} onChangeText={value => setReasons(current => ({ ...current, [key]: value }))} maxLength={2000} multiline style={s.input}/>
  const decisions = (path, key, choices, extra = {}, blocked = false) => <>{reasonInput(key)}<View style={s.row}>{choices.map(([label, status]) => <React.Fragment key={status}>{button(label, () => decide(path, key, { ...extra, status }), !(reasons[key] || '').trim() || (status === 'approved' && blocked))}</React.Fragment>)}</View></>
  const items = data?.[queue] || []
  return <View style={s.page}><VendorScreenHeader title="Listing review" onBack={onBack}/><Text style={s.muted}>Review marketplace content and record a reason for every decision.</Text>
    <View style={s.row}>{Object.keys(queues).map(key => <React.Fragment key={key}>{button(key === 'images' ? 'Profile images' : key === 'duplicates' ? 'Duplicates' : 'Listings', () => { setQueue(key); setCursors([]); setError('') }, queue === key)}</React.Fragment>)}</View>
    {loading && <ActivityIndicator color="#315f83"/>}{!!error && <View><Text accessibilityRole="alert" style={s.error}>{error}</Text>{button('Retry', () => setVersion(n => n + 1))}</View>}
    {!loading && data && !items.length && <Text style={s.muted}>No items on this page.</Text>}
    {queue === 'listings' && items.map(item => <View key={item.id} style={s.card}><Text style={s.title}>{item.title}</Text><Text style={s.muted}>{item.vendorName || item.vendorId} · {item.categoryName} · {item.listingType}</Text><Text>{item.description}</Text><Text selectable style={s.muted}>Attributes: {JSON.stringify(item.attributes || {})}</Text>
      {(item.media || []).map(media => <View key={media.id} style={s.subcard}><Text style={s.title}>{media.mediaType} · {media.moderationState}</Text><Text>{media.caption || media.fileId}</Text>{button('Open file', () => openFile(`/admin/listings/${enc(item.id)}/media/${enc(media.id)}/download-url`))}{media.moderationState === 'pending' && decisions(`/admin/listings/${enc(item.id)}/media/${enc(media.id)}/decision`, `media:${media.id}`, [['Approve media', 'approved'], ['Reject media', 'rejected']])}</View>)}
      {(item.media?.some(m => m.moderationState === 'pending') || item.duplicateFlags?.some(f => f.reviewStatus === 'pending')) && <Text style={s.muted}>Review pending media and duplicate flags before approval.</Text>}
      {decisions(`/admin/listings/${enc(item.id)}/decision`, `listing:${item.id}`, [['Approve', 'approved'], ['Request changes', 'changes_requested'], ['Reject', 'rejected']], {}, item.media?.some(m => m.moderationState === 'pending') || item.duplicateFlags?.some(f => f.reviewStatus === 'pending'))}</View>)}
    {queue === 'duplicates' && items.map(item => <View key={item.id} style={s.card}><Text style={s.title}>{item.listing?.title} ↔ {item.possibleDuplicate?.title}</Text><Text style={s.muted}>{item.listing?.vendorName || 'Unknown vendor'} · {item.possibleDuplicate?.vendorName || 'Unknown vendor'}</Text><Text selectable style={s.muted}>Matching details: {JSON.stringify(item.signals || {})}</Text>{decisions(`/admin/listing-duplicates/${enc(item.id)}/decision`, `duplicate:${item.id}`, [['Confirm duplicate', 'confirmed_duplicate'], ['Not a duplicate', 'not_duplicate']])}</View>)}
    {queue === 'images' && items.map(item => <View key={`${item.vendorId}:${item.imageType}:${item.fileId}`} style={s.card}><Text style={s.title}>{item.vendorName || item.vendorId} · {item.imageType}</Text>{button('Open image', () => openFile(`/admin/vendors/${enc(item.vendorId)}/profile-images/${enc(item.imageType)}/${enc(item.fileId)}/download-url`))}{decisions(`/admin/vendors/${enc(item.vendorId)}/profile-images/decision`, `image:${item.vendorId}:${item.imageType}:${item.fileId}`, [['Approve', 'approved'], ['Reject', 'rejected']], { fileId: item.fileId, imageType: item.imageType })}</View>)}
    <View style={s.row}>{button('Previous page', () => setCursors(current => current.slice(0, -1)), !cursors.length || loading)}{button('Next page', () => setCursors(current => [...current, data.nextCursor]), !data?.nextCursor || loading)}</View>
  </View>
}

const s = StyleSheet.create({ page: { padding: 16, gap: 12 }, card: { backgroundColor: '#fff', borderRadius: 14, padding: 15, gap: 10 }, subcard: { backgroundColor: '#f2f7fa', borderRadius: 10, padding: 10, gap: 8 }, title: { color: '#14284b', fontSize: 15, fontWeight: '700' }, muted: { color: '#5e6c88', lineHeight: 20 }, error: { color: '#a32626', marginBottom: 8 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, button: { backgroundColor: '#315f83', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 9, alignSelf: 'flex-start' }, disabled: { opacity: 0.45 }, buttonText: { color: '#fff', fontWeight: '700' }, input: { borderWidth: 1, borderColor: '#cad8e0', borderRadius: 9, padding: 10, minHeight: 44, color: '#14284b' } })
