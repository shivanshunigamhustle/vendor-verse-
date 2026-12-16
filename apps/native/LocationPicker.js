import React, { useEffect, useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import MapPin from 'lucide-react-native/icons/map-pin'
import Search from 'lucide-react-native/icons/search'
import X from 'lucide-react-native/icons/x'
import { parseSearchPoint } from '../../packages/shared/search-point.js'

export default function LocationPicker({ visible, cities, citiesError, current, onClose, onSelect, lookupPincode }) {
  const [query, setQuery] = useState('')
  const [lookup, setLookup] = useState(null)
  const [latitude, setLatitude] = useState(''), [longitude, setLongitude] = useState(''), [pointError, setPointError] = useState('')
  useEffect(() => { if (visible) { setQuery(''); setLookup(null); setLatitude(current?.latitude == null ? '' : String(current.latitude)); setLongitude(current?.longitude == null ? '' : String(current.longitude)); setPointError('') } }, [visible])
  useEffect(() => {
    const pin = query.trim()
    setLookup(null)
    if (!visible || !/^\d{6}$/.test(pin)) return
    let active = true
    setLookup({ loading: true })
    const timer = setTimeout(() => lookupPincode(pin).then(place => { if (active) setLookup({ place }) }).catch(() => { if (active) setLookup({ error: 'Could not find this pincode. Check it or search for a city.' }) }), 350)
    return () => { active = false; clearTimeout(timer) }
  }, [query, visible, lookupPincode])
  const filtered = cities.filter(city => city.name.toLowerCase().includes(query.trim().toLowerCase()))
  const numeric = /^\d+$/.test(query.trim())
  const select = value => { onSelect(value); onClose() }
  const applyPoint = () => {
    const point = parseSearchPoint(latitude, longitude)
    if (!point) { setPointError('Enter a latitude from -90 to 90 and a longitude from -180 to 180.'); return }
    select({ ...(current || { name:'All India' }), ...point })
  }
  return <Modal visible={visible} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
    <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={s.scrim} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close location picker" />
      <Pressable accessibilityRole="button" accessibilityLabel="Close location picker" onPress={onClose} style={s.close}><X size={22} color="#fff"/></Pressable>
      <SafeAreaView style={s.sheet} accessibilityViewIsModal>
        <View style={s.headingRow}><Text style={s.title}>Select your location</Text></View>
        <View style={s.search}><Search size={19} color="#67869b"/><TextInput accessibilityLabel="Search city or pincode" placeholder="Search for city or pincode" placeholderTextColor="#8297a5" value={query} onChangeText={setQuery} autoCorrect={false} style={s.input} returnKeyType="search"/>{!!query && <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')}><X size={18} color="#67869b"/></Pressable>}</View>
        <ScrollView keyboardShouldPersistTaps="handled" style={s.results}>
          {!query.trim() && <Text style={s.hint}>Search for a city or enter a 6-digit pincode to find vendors in your area.</Text>}
          {!query.trim() && <Pressable accessibilityRole="button" onPress={() => select(null)} style={s.row}><View style={s.icon}><MapPin size={18} color="#315f83"/></View><View style={s.grow}><Text style={s.name}>All India</Text><Text style={s.detail}>Browse nationwide</Text></View>{!current && <Text style={s.selected}>Selected</Text>}</Pressable>}
          {!query.trim() && <View style={s.row}><View style={s.grow}><Text style={s.name}>Search by exact location (optional)</Text><Text style={s.detail}>Enter coordinates within {current?.name || 'your selected market'} to include nearby radius coverage. Coordinates are sent with your search.</Text><TextInput accessibilityLabel="Search latitude" placeholder="Latitude" keyboardType="numbers-and-punctuation" value={latitude} onChangeText={setLatitude} style={s.pointInput}/><TextInput accessibilityLabel="Search longitude" placeholder="Longitude" keyboardType="numbers-and-punctuation" value={longitude} onChangeText={setLongitude} style={s.pointInput}/>{!!pointError && <Text accessibilityRole="alert" style={s.messageText}>{pointError}</Text>}<Pressable accessibilityRole="button" onPress={applyPoint} style={s.pointButton}><Text style={s.selected}>Apply location</Text></Pressable>{current?.latitude != null && <Pressable accessibilityRole="button" onPress={() => { const { latitude: _latitude, longitude: _longitude, ...place } = current; select(place) }} style={s.pointButton}><Text style={s.selected}>Clear exact location</Text></Pressable>}</View></View>}
          {!query.trim() ? null : numeric ? <View>{lookup?.loading ? <View style={s.message}><ActivityIndicator color="#315f83"/><Text style={s.detail}>Looking up pincode…</Text></View> : lookup?.error ? <Text style={s.messageText}>{lookup.error}</Text> : lookup?.place ? <Pressable accessibilityRole="button" onPress={() => select({ ...(lookup.place.city || {}), name: lookup.place.city?.name || lookup.place.district || lookup.place.postalCode, postalCode: lookup.place.postalCode })} style={s.row}><View style={s.icon}><MapPin size={18} color="#315f83"/></View><View style={s.grow}><Text style={s.name}>{lookup.place.areas?.[0] || lookup.place.district} · {lookup.place.postalCode}</Text><Text style={s.detail}>{[lookup.place.district, lookup.place.state].filter(Boolean).join(', ')}{!lookup.place.city ? ' · City not mapped' : ''}</Text></View></Pressable> : <Text style={s.messageText}>Enter all 6 digits to find a pincode.</Text>}</View> : <><Text style={s.label}>Matching cities</Text>{filtered.map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => select(item)} style={s.row}><View style={s.icon}><MapPin size={18} color="#315f83"/></View><View style={s.grow}><Text style={s.name}>{item.name}</Text>{item.launchStatus !== 'live' && <Text style={s.detail}>Not yet available</Text>}</View>{current?.id === item.id && !current?.postalCode && <Text style={s.selected}>Selected</Text>}</Pressable>)}{!filtered.length && <Text style={s.messageText}>{citiesError || (query.trim() ? 'No matching city. Try another name or a pincode.' : 'No cities are available right now.')}</Text>}</>}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  </Modal>
}
const s = StyleSheet.create({overlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.68)'},scrim:{position:'absolute',top:0,right:0,bottom:0,left:0},sheet:{height:'65%',backgroundColor:'#f5f6f9',borderTopLeftRadius:20,borderTopRightRadius:20,paddingHorizontal:18,paddingTop:22,overflow:'hidden'},headingRow:{flexDirection:'row',alignItems:'center',gap:12},grow:{flex:1},title:{fontSize:19,fontWeight:'800',color:'#20252a'},close:{width:48,height:48,borderRadius:24,backgroundColor:'#1c1d21',alignItems:'center',justifyContent:'center',alignSelf:'center',marginBottom:14},search:{height:52,borderWidth:1,borderColor:'#e1e4e7',borderRadius:10,backgroundColor:'#fff',flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:13,marginTop:20},input:{flex:1,fontSize:16,color:'#1d3a59',padding:0},pointInput:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:10,marginTop:8,color:'#1d3a59'},pointButton:{paddingVertical:10},results:{marginTop:16,flex:1},hint:{fontSize:13,lineHeight:19,color:'#78818b',marginBottom:18},label:{fontSize:11,fontWeight:'800',letterSpacing:.7,textTransform:'uppercase',color:'#7890a0',marginTop:12,marginBottom:5},row:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:14,paddingHorizontal:14,backgroundColor:'#fff',borderRadius:14,marginBottom:8},icon:{width:40,height:40,borderRadius:20,backgroundColor:'#f3f6f8',alignItems:'center',justifyContent:'center'},name:{fontSize:14,fontWeight:'700',color:'#1d3a59'},detail:{fontSize:12,color:'#71899a',marginTop:4},selected:{fontSize:12,fontWeight:'700',color:'#315f83'},message:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:20},messageText:{fontSize:13,lineHeight:20,color:'#71899a',paddingVertical:18}})
