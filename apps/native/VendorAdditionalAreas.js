import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { radiusCoverage } from './service-area.cjs'

const Button = ({ title, onPress, disabled }) => <Pressable accessibilityRole="button" accessibilityState={{ disabled:!!disabled }} disabled={disabled} onPress={onPress} style={[s.button, disabled && s.disabled]}><Text style={s.buttonText}>{title}</Text></Pressable>
export default function VendorAdditionalAreas({ vendor, token, request, add, busy, locked }) {
  const [countries, setCountries] = useState([]), [regions, setRegions] = useState([]), [country, setCountry] = useState(vendor.registrationCountry || ''), [region, setRegion] = useState('')
  const [loadingCountries, setLoadingCountries] = useState(true), [loadingRegions, setLoadingRegions] = useState(false), [countryError, setCountryError] = useState(''), [regionError, setRegionError] = useState(''), [version, setVersion] = useState(0)
  const [countryOpen, setCountryOpen] = useState(false), [query, setQuery] = useState(''), [regionOpen, setRegionOpen] = useState(false), [radiusOpen, setRadiusOpen] = useState(false), [radius, setRadius] = useState(''), [latitude, setLatitude] = useState(''), [longitude, setLongitude] = useState(''), [validation, setValidation] = useState('')
  useEffect(() => {
    let active = true
    setLoadingCountries(true); setCountryError('')
    request('/geo/countries', token).then(data => { if (active) setCountries(data.countries || []) }).catch(e => { if (active) setCountryError(e.message) }).finally(() => { if (active) setLoadingCountries(false) })
    return () => { active = false }
  }, [token, version])
  useEffect(() => {
    if (!country) { setRegions([]); return }
    let active = true
    setLoadingRegions(true); setRegionError(''); setRegions([]); setRegion('')
    request(`/geo/regions?countryCode=${encodeURIComponent(country)}`, token).then(data => { if (active) setRegions(data.regions || []) }).catch(e => { if (active) setRegionError(e.message) }).finally(() => { if (active) setLoadingRegions(false) })
    return () => { active = false }
  }, [country, token, version])
  const submitRadius = () => {
    const result = radiusCoverage(radius, latitude, longitude)
    if (result.error) { setValidation(result.error); return }
    setValidation(''); add(result.body)
  }
  const disabled = busy || locked
  return <>
    <View style={s.card}>
      <Text style={s.heading}>Country or state / region</Text>
      <Text style={s.text}>Choose a country, then add the whole country or one of its states or regions.</Text>
      {loadingCountries && <ActivityIndicator color="#315f83"/>}
      {!!countryError && <><Text style={s.error}>{countryError}</Text><Button title="Retry countries" disabled={disabled} onPress={() => setVersion(n => n + 1)}/></>}
      {!loadingCountries && !countryError && <>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded:countryOpen, disabled }} disabled={disabled} onPress={() => setCountryOpen(open => !open)} style={s.choice}><Text style={s.text}>{countries.find(item => item.code === country)?.name || 'Choose a country'}</Text></Pressable>
        {countryOpen && <><TextInput accessibilityLabel="Search countries" placeholder="Search countries" value={query} onChangeText={setQuery} editable={!disabled} style={s.input}/>{countries.filter(item => `${item.name} ${item.code}`.toLowerCase().includes(query.trim().toLowerCase())).map(item => <Pressable key={item.code} accessibilityRole="radio" accessibilityState={{ checked:country === item.code, disabled }} disabled={disabled} onPress={() => { if (item.code !== country) { setRegion(''); setRegions([]); setCountry(item.code) } setCountryOpen(false); setQuery('') }} style={[s.choice,country === item.code && s.selected]}><Text style={s.text}>{item.name} ({item.code})</Text></Pressable>)}</>}
        <Button title="Add country" disabled={disabled || !countries.some(item => item.code === country)} onPress={() => add({ coverageType:'country', countryCode:country })}/>
        {loadingRegions && <ActivityIndicator color="#315f83"/>}
        {!!regionError && <><Text style={s.error}>{regionError}</Text><Button title="Retry regions" disabled={disabled} onPress={() => setVersion(n => n + 1)}/></>}
        {!loadingRegions && !regionError && !!country && <>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded:regionOpen, disabled }} disabled={disabled} onPress={() => setRegionOpen(open => !open)} style={s.choice}><Text style={s.text}>{regions.find(item => item.id === region)?.name || 'Choose a state or region'}</Text></Pressable>
          {regionOpen && (regions.length ? regions.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked:region === item.id, disabled }} disabled={disabled} onPress={() => { setRegion(item.id); setRegionOpen(false) }} style={[s.choice,region === item.id && s.selected]}><Text style={s.text}>{item.name}</Text></Pressable>) : <Text style={s.text}>No states or regions are available for this country.</Text>)}
          <Button title="Add state / region" disabled={disabled || !region || !regions.some(item => item.id === region)} onPress={() => add({ coverageType:'region', regionId:region })}/>
        </>}
      </>}
    </View>
    <View style={s.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded:radiusOpen }} onPress={() => setRadiusOpen(open => !open)}><Text style={s.heading}>Radius</Text><Text style={s.text}>Set a distance around a coordinate.</Text></Pressable>
      {radiusOpen && <>
        <Text style={s.text}>Customers can include radius coverage by entering an exact search location.</Text>
        <TextInput accessibilityLabel="Radius in kilometres" placeholder="Radius in kilometres" keyboardType="decimal-pad" value={radius} onChangeText={setRadius} editable={!disabled} style={s.input}/>
        <TextInput accessibilityLabel="Centre latitude" placeholder="Centre latitude" keyboardType="numbers-and-punctuation" value={latitude} onChangeText={setLatitude} editable={!disabled} style={s.input}/>
        <TextInput accessibilityLabel="Centre longitude" placeholder="Centre longitude" keyboardType="numbers-and-punctuation" value={longitude} onChangeText={setLongitude} editable={!disabled} style={s.input}/>
        {!!validation && <Text style={s.error}>{validation}</Text>}
        <Button title="Add radius" disabled={disabled} onPress={submitRadius}/>
      </>}
    </View>
    <View style={s.card}><Text style={s.heading}>Remote</Text><Text style={s.text}>Offer services remotely without a physical service area.</Text><Button title="Add remote coverage" disabled={disabled} onPress={() => add({ coverageType:'remote' })}/></View>
  </>
}
const s = StyleSheet.create({card:{backgroundColor:'#fff',padding:16,borderRadius:18,borderWidth:1,borderColor:'#e1ebf2',gap:12},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#344b61'},error:{color:'#a32626',lineHeight:20},choice:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12},selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'800'},disabled:{opacity:.5}})
