import React, { useEffect, useState } from 'react'
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native'
import VendorScreenHeader from './VendorScreenHeader'
import VendorBusinessSelector from './VendorBusinessSelector'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')

async function request(path, token) {
  let response
  try { response = await fetch(API + path, { headers: { Authorization: `Bearer ${token}` } }) }
  catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to load subscription information.')
  return data
}

export default function VendorSubscription({ session, onBack }) {
  const [vendors, setVendors] = useState([])
  const [vendor, setVendor] = useState(null)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [version, setVersion] = useState(0)
  const [page, setPage] = useState('subscription')
  const [selectedPlan, setSelectedPlan] = useState(null)
  useEffect(() => {
    if (page === 'subscription') return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { setPage(page === 'checkout' ? 'plans' : 'subscription'); return true })
    return () => listener.remove()
  }, [page])
  useEffect(() => {
    let active = true
    setCatalogLoading(true); setError('')
    Promise.all([request('/vendors/mine', session.accessToken), request('/plans', session.accessToken)])
      .then(([owned, plans]) => { if (active) { setVendors(owned.vendors || []); setVendor(old => owned.vendors?.find(item => item.id === old?.id) || owned.vendors?.[0] || null); setData(old => ({ ...old, plans: plans.items || [] })) } })
      .catch(e => { if (active) setError(e.message) })
      .finally(() => { if (active) setCatalogLoading(false) })
    return () => { active = false }
  }, [session.accessToken, version])
  useEffect(() => {
    if (!vendor) return
    let active = true
    setDetailsLoading(true); setError(''); setData(old => ({ ...old, subscription: null, usage: [] }))
    Promise.all([request(`/vendors/${encodeURIComponent(vendor.id)}/subscription`, session.accessToken), request(`/vendors/${encodeURIComponent(vendor.id)}/lead-usage`, session.accessToken)])
      .then(([subscription, usage]) => { if (active) setData(old => ({ ...old, vendorId: vendor.id, subscription: subscription.subscription, usage: usage.items || [] })) })
      .catch(e => { if (active) setError(e.message) })
      .finally(() => { if (active) setDetailsLoading(false) })
    return () => { active = false }
  }, [vendor, session.accessToken])
  const current = data?.subscription
  const loading = catalogLoading || detailsLoading || (!!vendor && data?.vendorId !== vendor.id && !error)
  return <View style={s.page}>
    <VendorScreenHeader title={page === 'plans' ? 'Available plans' : page === 'checkout' ? 'Plan checkout' : 'My subscription'} onBack={page === 'subscription' ? onBack : () => setPage(page === 'checkout' ? 'plans' : 'subscription')}/>
    {page === 'checkout' ? <View style={s.card}><Text style={s.heading}>{selectedPlan?.name || 'Plan checkout'}</Text><Text style={s.text}>Plan activation is being set up. No subscription has been changed.</Text><Pressable accessibilityRole="button" onPress={() => setPage('plans')}><Text style={s.link}>Back to plans</Text></Pressable></View> : <>
    <VendorBusinessSelector vendors={vendors} vendor={vendor} onSelect={setVendor}/>
    {loading && <ActivityIndicator color="#315f83"/>}
    {!!error && <View style={s.card}><Text style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setVersion(n => n + 1)}><Text style={s.link}>Try again</Text></Pressable></View>}
    {!loading && !error && <>
      {page === 'subscription' ? <>{!vendor ? <Text style={s.text}>Create a business profile to see subscription details.</Text> : <View style={s.card}><Text style={s.heading}>Your subscription</Text>{current ? <><Text style={s.text}>{current.planName}</Text><Text style={s.text}>Status: {current.state}</Text>{current.currentPeriodEnd && <Text style={s.text}>Period ends: {new Date(current.currentPeriodEnd).toLocaleDateString()}</Text>}</> : <Text style={s.text}>No subscription is recorded. Free access is available.</Text>}<Text style={s.text}>Paid checkout is not available yet.</Text></View>}
      {vendor && <View style={s.card}><Text style={s.heading}>Lead usage</Text>{data?.usage?.length ? data.usage.map(item => <Text key={item.periodStart} style={s.text}>{item.leadCount} leads · {new Date(item.periodStart).toLocaleDateString()} – {new Date(item.periodEnd).toLocaleDateString()}</Text>) : <Text style={s.text}>No usage periods recorded.</Text>}</View>}
      <Pressable accessibilityRole="button" onPress={() => setPage('plans')} style={s.button}><Text style={s.buttonText}>View plans</Text></Pressable></> : <><View style={s.card}><Text style={s.heading}>Available plans</Text><Text style={s.text}>Free access is available. Paid plans are optional.</Text>{data?.plans?.length ? data.plans.map(plan => <View key={plan.id} style={s.entry}><Text style={s.heading}>{plan.name}</Text><Text style={s.text}>{plan.priceMinor == null || !plan.currency ? 'Price not configured' : `${plan.currency} ${(Number(plan.priceMinor) / 100).toFixed(2)}${plan.billingInterval ? ` / ${plan.billingInterval}` : ''}`}</Text>{Object.entries(plan.entitlements || {}).map(([key, value]) => <Text key={key} style={s.text}>{key}: {JSON.stringify(value)}</Text>)}<Pressable accessibilityRole="button" onPress={() => { setSelectedPlan(plan); setPage('checkout') }} style={s.button}><Text style={s.buttonText}>Choose {plan.name}</Text></Pressable></View>) : <Text style={s.text}>No plans are available yet.</Text>}</View></>}
    </>}
    </>}
  </View>
}

const s = StyleSheet.create({ page: { padding: 16, gap: 12 }, card: { backgroundColor: '#fff', padding: 16, borderRadius: 16, gap: 9 }, heading: { fontSize: 16, fontWeight: '700', color: '#14284b' }, text: { fontSize: 14, lineHeight: 21, color: '#344b61' }, entry: { paddingVertical: 8, gap: 5, borderBottomWidth: 1, borderColor: '#e8eff4' }, error: { color: '#a32626' }, link: { color: '#315f83', fontWeight: '700' }, button: { backgroundColor: '#315f83', borderRadius: 12, padding: 14, alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700' } })
