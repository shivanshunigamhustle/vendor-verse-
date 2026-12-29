import React, { useEffect, useState } from 'react'
import { toggleComparedVendor } from '../../packages/shared/vendor-comparison.js'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

export default function VendorComparison({ items, token, request }) {
  const [selected, setSelected] = useState([]), [profiles, setProfiles] = useState([]), [loading, setLoading] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0)
  const toggle = id => setSelected(current => toggleComparedVendor(current, id))
  useEffect(() => {
    let active = true
    if (selected.length < 2) { setProfiles([]); setLoading(false); setError(''); return () => { active = false } }
    setLoading(true); setError('')
    Promise.all(selected.map(id => request(`/vendors/${encodeURIComponent(id)}/public`, token))).then(results => { if (active) setProfiles(results) }).catch(e => { if (active) { setProfiles([]); setError(e.message || 'Could not load vendor profiles.') } }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [selected, token, request, version])
  return <View style={s.panel}><Text style={s.title}>Compare saved vendors</Text><Text style={s.text}>Select two or three vendors to compare public business details. Listing and price comparison is not available yet.</Text><View style={s.choices}>{items.map(item => { const chosen = selected.includes(item.vendorId), disabled = !chosen && selected.length >= 3; return <Pressable key={item.vendorId} accessibilityRole="checkbox" accessibilityState={{ checked: chosen, disabled }} disabled={disabled} onPress={() => toggle(item.vendorId)} style={[s.choice, chosen && s.selected, disabled && s.disabled]}><Text style={s.choiceText}>{item.name || 'Vendor'}</Text></Pressable> })}</View>{selected.length < 2 && <Text style={s.text}>Choose at least two vendors.</Text>}{loading && <ActivityIndicator color="#315f83"/>}{!!error && <><Text accessibilityRole="alert" style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setVersion(value => value + 1)}><Text style={s.link}>Try again</Text></Pressable></>}{!loading && profiles.map(profile => <View key={profile.id} style={s.card}><Text style={s.name}>{profile.name || 'Vendor'}</Text><Text style={s.text}>Verified roles: {profile.roles?.map(role => role.label || role.roleCode).filter(Boolean).join(', ') || 'Not provided'}</Text><Text style={s.text}>Country: {profile.registrationCountry || 'Not provided'}</Text><Text style={s.text}>Established: {profile.yearEstablished ?? 'Not provided'}</Text><Text style={s.text}>Languages: {profile.languages?.join(', ') || 'Not provided'}</Text></View>)}</View>
}
const s = StyleSheet.create({panel:{backgroundColor:'#fff',borderRadius:18,padding:16,gap:12,borderWidth:1,borderColor:'#e5eef4'},title:{fontSize:16,fontWeight:'800',color:'#1d3a59'},text:{fontSize:13,lineHeight:20,color:'#60798c'},choices:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{borderWidth:1,borderColor:'#dcebf3',borderRadius:10,padding:10},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},disabled:{opacity:.4},choiceText:{color:'#315f83',fontWeight:'700'},card:{borderTopWidth:1,borderColor:'#e5eef4',paddingTop:10,gap:4},name:{fontSize:15,fontWeight:'800',color:'#1d3a59'},error:{color:'#a32626'},link:{color:'#315f83',fontWeight:'700'}})
