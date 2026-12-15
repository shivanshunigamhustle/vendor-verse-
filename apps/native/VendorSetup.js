import VendorScreenHeader from './VendorScreenHeader'
import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import ChevronDown from 'lucide-react-native/icons/chevron-down'
import Check from 'lucide-react-native/icons/check'
import ShieldCheck from 'lucide-react-native/icons/shield-check'
import ArrowRight from 'lucide-react-native/icons/arrow-right'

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
  const [countryOpen, setCountryOpen] = useState(false)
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
  return <View style={s.page}><VendorScreenHeader title="Vendor setup" onBack={onBack} plainBack/>
    {loading ? <ActivityIndicator color="#315f83"/> : created ? <View style={s.successCard}>
      <View style={s.successIcon}><Check size={30} color="#fff" strokeWidth={2.5}/></View>
      <Text accessibilityRole="header" style={s.successTitle}>Business profile created</Text>
      <Text style={s.successDescription}>Your business is set up. Complete verification to take the next step.</Text>
      <View style={s.verificationCard}>
        <View style={s.verificationIcon}><ShieldCheck size={22} color="#315f83"/></View>
        <View style={s.verificationCopy}><Text style={s.verificationTitle}>Verification pending</Text><Text style={s.verificationText}>Your roles are pending review and your profile is not yet public. Open Verification from your profile to review existing evidence and submit a request.</Text></View>
      </View>
      <Text style={s.successNote}>New evidence uploads are not yet available in the app.</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={activated ? onBack : activateVendor} style={({ pressed }) => [s.successButton, (pressed || busy) && s.successButtonDim]}><Text style={s.successButtonText}>{busy ? 'Activating vendor mode…' : activated ? 'Open vendor profile' : 'Retry vendor activation'}</Text>{!busy && <ArrowRight size={18} color="#fff"/>}</Pressable>
    </View> : <>
    {!!vendors.length && <View style={s.card}><Text style={s.heading}>Your existing businesses</Text>{vendors.map(v => <Text key={v.id} style={s.text}>{v.tradingName || v.legalName}</Text>)}<Text style={s.text}>You can create another business profile below.</Text></View>}
    <View style={s.card}><Text style={s.heading}>1. Registration country</Text><Text style={s.text}>Choose the country where your business is registered.</Text><View style={[s.countrySelect, !!country && s.countrySelectSelected, countryOpen && s.countrySelectOpen]}><Pressable accessibilityRole="button" accessibilityLabel={`Registration country, ${countries.find(c => c.code === country)?.name || 'select country'}`} accessibilityState={{ expanded: countryOpen, disabled: locked || !countries.length }} disabled={locked || !countries.length} onPress={() => setCountryOpen(open => !open)} style={s.countryPicker}><View style={s.countryLabel}><Text style={country && !countryOpen ? s.countryName : s.placeholder}>{countryOpen ? 'Country' : countries.find(c => c.code === country)?.name || 'Country'}</Text></View><ChevronDown size={19} color="#60778a" style={countryOpen ? { transform: [{ rotate: '180deg' }] } : undefined}/></Pressable>{countryOpen && <View style={s.countryOptions}>{countries.map(c => <Pressable key={c.code} accessibilityRole="radio" accessibilityLabel={c.name} accessibilityState={{ checked: country === c.code }} onPress={() => { setCountry(c.code); setCountryOpen(false) }} style={({ pressed }) => [s.countryOption, (pressed || country === c.code) && s.countryOptionActive]}><View style={s.countryLabel}><Text style={s.countryName}>{c.name}</Text></View>{country === c.code && <Check size={18} color="#315f83"/>}</Pressable>)}</View>}</View>{!countries.length && <Text style={s.text}>No countries are available.</Text>}</View>
    {!!country && <View style={s.card}><Text style={s.heading}>2. Business details</Text><TextInput accessibilityLabel="Legal business name" placeholder="Legal business name" value={name} onChangeText={setName} editable={!locked} maxLength={200} style={s.input}/><Text style={s.heading}>Select your vendor roles</Text><Text style={s.text}>Choose up to 21 roles. The first selected role is your primary role. Each role starts pending review.</Text>{roles.map(r => { const selected = chosen.includes(r.code); const primary = chosen[0] === r.code; return <Pressable key={r.code} accessibilityRole="checkbox" accessibilityState={{ checked: selected, disabled: locked }} disabled={locked} onPress={() => setChosen(old => old.includes(r.code) ? old.filter(x => x !== r.code) : [...old, r.code])} style={({ pressed }) => [s.roleCard, selected && s.roleCardSelected, pressed && s.roleCardPressed]}><View style={[s.roleCheck, selected && s.roleCheckSelected]}>{selected && <Check size={14} color="#fff" strokeWidth={3}/>}</View><View style={s.roleCopy}><View style={s.roleHeading}><Text style={s.roleTitle}>{r.label}</Text>{primary && <Text style={s.rolePrimary}>PRIMARY</Text>}</View>{!!r.requiredDocuments?.length && <Text style={s.roleDocuments}>Documents: {r.requiredDocuments.join(', ')}</Text>}</View></Pressable> })}{!roles.length && <Text style={s.text}>No vendor roles are available.</Text>}<Text style={s.small}>Verification evidence will need to be completed separately.</Text><Pressable accessibilityRole="button" disabled={busy || !chosen.length} onPress={submit} style={s.button}><Text style={s.buttonText}>{busy ? 'Creating…' : locked ? 'Retry creation' : 'Create business profile'}</Text></Pressable></View>}
    </>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text>{!locked && !countries.length && <Pressable onPress={() => setVersion(v => v + 1)}><Text style={s.link}>Retry loading</Text></Pressable>}</View>}
  </View>
}
const s = StyleSheet.create({page:{padding:16,gap:12},title:{fontSize:26,fontWeight:'800',color:'#14284b'},card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10},successCard:{backgroundColor:'#fff',borderRadius:22,borderWidth:1,borderColor:'#e5eef4',padding:22,alignItems:'center',gap:12},successIcon:{width:64,height:64,borderRadius:22,backgroundColor:'#315f83',alignItems:'center',justifyContent:'center',marginTop:4},successTitle:{fontSize:22,fontWeight:'800',color:'#1d3a59',textAlign:'center'},successDescription:{fontSize:14,lineHeight:21,color:'#647b8f',textAlign:'center'},verificationCard:{alignSelf:'stretch',flexDirection:'row',gap:12,backgroundColor:'#eaf3f8',borderRadius:16,padding:15,marginTop:8},verificationIcon:{width:40,height:40,borderRadius:13,backgroundColor:'#d6e9f4',alignItems:'center',justifyContent:'center'},verificationCopy:{flex:1,gap:5},verificationTitle:{fontSize:14,fontWeight:'800',color:'#1d3a59'},verificationText:{fontSize:13,lineHeight:19,color:'#526e82'},successNote:{alignSelf:'stretch',fontSize:12,lineHeight:18,color:'#758b9d'},successButton:{alignSelf:'stretch',minHeight:50,backgroundColor:'#315f83',borderRadius:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,marginTop:4},successButtonDim:{opacity:.65},successButtonText:{color:'#fff',fontSize:14,fontWeight:'800'},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#344b61'},placeholder:{fontSize:14,lineHeight:21,color:'#758b9d'},countrySelect:{borderWidth:1,borderColor:'#dce3ec',borderRadius:12,overflow:'hidden',backgroundColor:'#fff'},countrySelectSelected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},countrySelectOpen:{borderColor:'#8ab3cc'},countryPicker:{minHeight:52,paddingHorizontal:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},countryLabel:{flexDirection:'row',alignItems:'center',gap:10},countryName:{fontSize:14,fontWeight:'600',color:'#1d3a59'},countryOptions:{borderTopWidth:1,borderTopColor:'#e6eef3'},countryOption:{minHeight:52,paddingHorizontal:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},countryOptionActive:{backgroundColor:'#eaf3f8'},roleCard:{flexDirection:'row',alignItems:'flex-start',gap:12,borderWidth:1,borderColor:'#e1eaf0',borderRadius:14,padding:14,backgroundColor:'#fff'},roleCardSelected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},roleCardPressed:{opacity:.8},roleCheck:{width:22,height:22,borderRadius:7,borderWidth:1.5,borderColor:'#a9bbc8',alignItems:'center',justifyContent:'center'},roleCheckSelected:{backgroundColor:'#315f83',borderColor:'#315f83'},roleCopy:{flex:1,gap:5},roleHeading:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},roleTitle:{fontSize:14,fontWeight:'700',color:'#1d3a59',flexShrink:1},rolePrimary:{fontSize:10,fontWeight:'800',letterSpacing:.5,color:'#315f83',backgroundColor:'#d4e8f4',overflow:'hidden',borderRadius:6,paddingHorizontal:7,paddingVertical:3},roleDocuments:{fontSize:12,lineHeight:18,color:'#60778a'},small:{fontSize:12,lineHeight:18,color:'#60778a'},choice:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626',lineHeight:20}})
