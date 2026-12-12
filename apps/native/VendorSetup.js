import VendorScreenHeader from './VendorScreenHeader'
import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
const newKey = () => `native-vendor-${Date.now()}-${Math.random().toString(36).slice(2)}`
async function request(path, token, options = {}) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  let response
  try { response = await fetch(API + path, { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } }) }
  catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) { const error = new Error(typeof data.message === 'string' ? data.message : 'Unable to complete this request. Please try again.'); error.status = response.status; throw error }
  return data
}
export default function VendorSetup({ session, initialName = '', onBack }) {
  const [countries, setCountries] = useState([]), [roles, setRoles] = useState([]), [vendors, setVendors] = useState([])
  const [country, setCountry] = useState(''), [name, setName] = useState(initialName), [chosen, setChosen] = useState([])
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0), [created, setCreated] = useState(null), [activated, setActivated] = useState(false)
  const submission = useRef(null), inFlight = useRef(false)
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    Promise.all([request('/geo/countries', session.accessToken), request('/vendor-roles', session.accessToken), request('/vendors/mine', session.accessToken)])
      .then(([c, r, v]) => { if (active) { setCountries(c.countries || []); setRoles(r.roles || []); setVendors(v.vendors || []) } })
      .catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [session.accessToken, version])
  const activateVendor = async () => {
    setBusy(true); setError('')
    try { const context = await request('/me/mode', session.accessToken, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'VENDOR' }) }); if (context.currentMode !== 'VENDOR') throw new Error('Could not activate vendor mode.'); setActivated(true) }
    catch (e) { setError(e.message + ' Your business profile was created. Try activating vendor mode again.') }
    finally { setBusy(false) }
  }
  const submit = async () => {
    if (inFlight.current) return
    if (!country || !name.trim() || name.trim().length > 200 || !chosen.length || chosen.length > 21) { setError('Choose a country, enter your business name, and select at least one role.'); return }
    const body = { registrationCountry: country, legalName: name.trim(), businessType: chosen[0], roleCodes: chosen.slice(1) }
    if (!submission.current) submission.current = { key: newKey(), body }
    inFlight.current = true; setBusy(true); setError('')
    try { const vendor = await request('/vendors', session.accessToken, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': submission.current.key }, body: JSON.stringify(submission.current.body) }); setCreated(vendor); await activateVendor() }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 409 && e.status !== 429) { submission.current = null; setError(e.message) } else setError(e.message + ' Retry to check the same request.') }
    finally { inFlight.current = false; setBusy(false) }
  }
  const locked = !!submission.current
  return <View style={s.page}><VendorScreenHeader title="Vendor setup" onBack={onBack}/>
    {loading ? <ActivityIndicator color="#315f83"/> : created ? <View style={s.card}><Text style={s.heading}>Business profile created</Text><Text style={s.text}>Your roles are pending verification. Your profile is not yet public; you can open Verification from Profile to review existing evidence and submit a request. New evidence uploads are not yet available in the native app.</Text><Pressable accessibilityRole="button" disabled={busy} onPress={activated ? onBack : activateVendor}><Text style={s.link}>{busy ? 'Activating vendor mode...' : activated ? 'Open vendor profile' : 'Retry vendor activation'}</Text></Pressable></View> : <>
    {!!vendors.length && <View style={s.card}><Text style={s.heading}>Your existing businesses</Text>{vendors.map(v => <Text key={v.id} style={s.text}>{v.tradingName || v.legalName}</Text>)}<Text style={s.text}>You can create another business profile below.</Text></View>}
    <View style={s.card}><Text style={s.heading}>1. Registration country</Text><Text style={s.text}>Choose the country where your business is registered.</Text>{countries.map(c => <Pressable key={c.code} accessibilityRole="radio" accessibilityState={{ checked: country === c.code, disabled: locked }} disabled={locked} onPress={() => setCountry(c.code)} style={[s.choice, country === c.code && s.selected]}><Text style={s.text}>{c.name}</Text></Pressable>)}{!countries.length && <Text style={s.text}>No countries are available.</Text>}</View>
    {!!country && <View style={s.card}><Text style={s.heading}>2. Business details</Text><TextInput accessibilityLabel="Legal business name" placeholder="Legal business name" value={name} onChangeText={setName} editable={!locked} maxLength={200} style={s.input}/><Text style={s.heading}>Select your vendor roles</Text><Text style={s.text}>Choose up to 21 roles. The first selected role is your primary role. Each role starts pending review.</Text>{roles.map(r => <Pressable key={r.code} accessibilityRole="checkbox" accessibilityState={{ checked: chosen.includes(r.code), disabled: locked }} disabled={locked} onPress={() => setChosen(old => old.includes(r.code) ? old.filter(x => x !== r.code) : [...old, r.code])} style={[s.choice, chosen.includes(r.code) && s.selected]}><Text style={s.text}>{chosen.includes(r.code) ? '✓ ' : ''}{r.label}</Text>{!!r.requiredDocuments?.length && <Text style={s.small}>Documents: {r.requiredDocuments.join(', ')}</Text>}</Pressable>)}{!roles.length && <Text style={s.text}>No vendor roles are available.</Text>}<Text style={s.small}>Verification evidence will need to be completed separately.</Text><Pressable accessibilityRole="button" disabled={busy || !chosen.length} onPress={submit} style={s.button}><Text style={s.buttonText}>{busy ? 'Creating…' : locked ? 'Retry creation' : 'Create business profile'}</Text></Pressable></View>}
    </>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text>{!locked && !countries.length && <Pressable onPress={() => setVersion(v => v + 1)}><Text style={s.link}>Retry loading</Text></Pressable>}</View>}
  </View>
}
const s = StyleSheet.create({page:{padding:16,gap:12},title:{fontSize:26,fontWeight:'800',color:'#14284b'},card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#344b61'},small:{fontSize:12,lineHeight:18,color:'#60778a'},choice:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626',lineHeight:20}})
