import VendorScreenHeader from './VendorScreenHeader'
import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native'
const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function request(path, token, options = {}) {
  let response
  try { response = await fetch(API + path, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } }) }
  catch { throw new Error('Cannot reach the marketplace. Check your connection and retry.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to complete this request.')
  return data
}
const Button = ({ title, onPress, disabled }) => <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.button, disabled && s.disabled]}><Text style={s.buttonText}>{title}</Text></Pressable>
const date = value => value ? new Date(value).toLocaleDateString() : 'Not provided'
export default function VendorVerification({ session, onBack }) {
  const [vendors, setVendors] = useState([]), [vendor, setVendor] = useState(null), [documents, setDocuments] = useState([]), [history, setHistory] = useState([])
  const [selected, setSelected] = useState([]), [level, setLevel] = useState('L1'), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0)
  const inFlight = useRef(false)
  useEffect(() => { let active = true; setLoading(true); setError(''); request('/vendors/mine', session.accessToken).then(data => { if (active) { setVendors(data.vendors || []); setVendor(current => data.vendors?.find(item => item.id === current?.id) || data.vendors?.[0] || null) } }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [session.accessToken, version])
  useEffect(() => { if (!vendor) return; let active = true; setLoading(true); setError(''); setDocuments([]); setHistory([]); setSelected([]); Promise.all([request(`/vendors/${encodeURIComponent(vendor.id)}/documents`, session.accessToken), request(`/vendors/${encodeURIComponent(vendor.id)}/verifications`, session.accessToken)]).then(([docs, records]) => { if (active) { setDocuments(docs.documents || []); setHistory(records.verifications || []) } }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [vendor, session.accessToken])
  const submit = async () => {
    if (inFlight.current) return
    inFlight.current = true; setBusy(true); setError('')
    try { const item = await request(`/vendors/${encodeURIComponent(vendor.id)}/verifications`, session.accessToken, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ level, documentIds: selected }) }); setHistory(items => [item, ...items]); setSelected([]); Alert.alert('Request submitted', 'Your verification request has been sent for review.') }
    catch (e) { setError(e.message) } finally { inFlight.current = false; setBusy(false) }
  }
  const latest = history[0]
  return <View style={s.page}><VendorScreenHeader title="Verification" onBack={onBack}/><Text style={s.text}>Track business verification and submit registered evidence for review. Role verification is reviewed separately.</Text>
    {loading && <ActivityIndicator color="#315f83"/>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text><Button title="Retry loading" disabled={busy} onPress={() => setVersion(n => n + 1)}/></View>}
    {vendors.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked: item.id === vendor?.id }} disabled={busy} onPress={() => setVendor(item)} style={[s.choice, item.id === vendor?.id && s.selected]}><Text style={s.text}>{item.tradingName || item.legalName}</Text></Pressable>)}
    {!loading && !error && !vendors.length && <Text style={s.text}>Create a business profile first.</Text>}
    {!!vendor && !loading && !error && <><View style={s.card}><Text style={s.heading}>Current status</Text><Text style={s.text}>{latest ? `${latest.level} - ${String(latest.status).replace(/_/g, ' ')}` : 'No verification request yet'}</Text>{!!latest?.reason && <Text style={s.text}>Reviewer note: {latest.reason}</Text>}{!!latest?.expiresAt && <Text style={s.text}>Expires: {date(latest.expiresAt)}</Text>}</View>
      <View style={s.card}><Text style={s.heading}>Evidence documents</Text><Text style={s.text}>Select existing documents to include. Uploading new evidence is not yet available in the native app.</Text>{!documents.length && <Text style={s.text}>No registered documents yet. Evidence can be added through the web verification screen when file storage and scanning are configured.</Text>}{documents.map(doc => <Pressable key={doc.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(doc.id) }} disabled={busy} onPress={() => setSelected(old => old.includes(doc.id) ? old.filter(id => id !== doc.id) : [...old, doc.id])} style={[s.choice, selected.includes(doc.id) && s.selected]}><Text style={s.text}>{doc.documentType}</Text><Text style={s.text}>Added {date(doc.submittedAt)}</Text></Pressable>)}</View>
      <View style={s.card}><Text style={s.heading}>Submit for review</Text><Text style={s.text}>Choose a verification level. The requirements depend on the business and reviewer; selecting a level does not guarantee approval.</Text><View style={s.row}>{['L1','L2','L3'].map(item => <Pressable key={item} accessibilityRole="radio" accessibilityState={{ checked: item === level }} disabled={busy} onPress={() => setLevel(item)} style={[s.choice, item === level && s.selected]}><Text style={s.text}>{item}</Text></Pressable>)}</View><Button title={busy ? 'Submitting...' : `Submit ${level} for review`} disabled={busy} onPress={() => Alert.alert('Submit verification?', `Submit ${level} with ${selected.length} selected document(s)?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Submit', onPress: submit }])}/></View>
      <View style={s.card}><Text style={s.heading}>Submission history</Text>{!history.length && <Text style={s.text}>No submissions yet.</Text>}{history.map(item => <View key={item.id} style={s.history}><Text style={s.heading}>{item.level} - {String(item.status).replace(/_/g, ' ')}</Text><Text style={s.text}>Submitted {date(item.submittedAt)}</Text>{!!item.reason && <Text style={s.text}>{item.reason}</Text>}</View>)}</View></>}
  </View>
}
const s = StyleSheet.create({ page:{padding:16,gap:12}, title:{fontSize:26,fontWeight:'800',color:'#14284b'}, heading:{fontSize:16,fontWeight:'700',color:'#14284b'}, text:{fontSize:14,lineHeight:21,color:'#344b61'}, card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10}, history:{gap:4,paddingVertical:8,borderBottomWidth:1,borderColor:'#e8eff4'}, row:{flexDirection:'row',gap:8}, choice:{backgroundColor:'#fff',borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12}, selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'}, button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'}, disabled:{opacity:.5}, buttonText:{color:'#fff',fontWeight:'800'}, link:{color:'#315f83',fontWeight:'700'}, error:{color:'#a32626',lineHeight:20} })
