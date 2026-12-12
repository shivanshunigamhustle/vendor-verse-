import { vendorImage, listingImage } from './marketplaceImages'
import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function get(path, options) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  const response = await fetch(API + path, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to load this information. Please try again.')
  return data
}
export default function VendorProfileScreen({ vendorId, listings = [], onSelectListing, session, onBack, onSignIn, onMessages }) {
  const [vendor, setVendor] = useState(null), [reviews, setReviews] = useState(null), [reviewError, setReviewError] = useState('')
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [version, setVersion] = useState(0), [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setVendor(null); setReviews(null); setReviewError('')
    get(`/vendors/${encodeURIComponent(vendorId)}/public`).then(data => { if (active) setVendor(data) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    get(`/vendors/${encodeURIComponent(vendorId)}/reviews`).then(data => { if (active) setReviews(data) }).catch(() => { if (active) setReviewError('Reviews could not be loaded.') })
    return () => { active = false }
  }, [vendorId, version])
  async function startMessage() {
    if (!session) { onSignIn(); return }
    if (busy) return
    setBusy(true); setError('')
    try { await get('/conversations', { method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.accessToken}`}, body:JSON.stringify({ vendorId }) }); onMessages() }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  return <View style={s.page}><Pressable accessibilityRole="button" onPress={onBack}><Text style={s.link}>‹ Back to listing</Text></Pressable><Text style={s.title}>Vendor profile</Text>{loading && <ActivityIndicator color="#315f83"/>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setVersion(n => n + 1)}><Text style={s.link}>Retry</Text></Pressable></View>}{vendor && <><View style={s.card}>{!!vendorImage(vendor.name) && <Image source={vendorImage(vendor.name)} style={s.vendorImage} resizeMode="cover" accessibilityLabel={`${vendor.name} illustration`} />}<Text style={s.heading}>{vendor.name}</Text>{!!vendor.description && <Text style={s.text}>{vendor.description}</Text>}{!!vendor.roles?.length && <Text style={s.text}>Verified roles: {vendor.roles.map(role => role.label || role.roleCode).join(', ')}</Text>}<Pressable accessibilityRole="button" disabled={busy} onPress={startMessage} style={s.button}><Text style={s.link}>{busy ? 'Opening…' : 'Message vendor'}</Text></Pressable></View><View style={s.card}><Text style={s.heading}>Matching listings</Text><Text style={s.text}>Listings shown match your current search and filters. More may be available in Explore.</Text>{listings.length ? listings.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`View ${item.title}`} onPress={() => onSelectListing(item)} style={s.review}>{!!listingImage(item) && <Image source={listingImage(item)} style={s.listingImage} resizeMode="cover" accessibilityLabel={`${item.categoryName || "Listing"} illustration`} />}<Text style={s.heading}>{item.title}</Text><Text style={s.text}>{item.categoryName || (item.listingType === "service" ? "Service" : "Product")}</Text><Text style={s.link}>View listing ?</Text></Pressable>) : <Text style={s.text}>No matching listings are currently loaded. Return to Explore to browse.</Text>}</View><View style={s.card}><Text style={s.heading}>Reviews</Text>{!!reviewError && <Text style={s.text}>{reviewError}</Text>}{reviews && <><Text style={s.text}>{reviews.ratingCount ? `${reviews.ratingAverage} / 5 · ${reviews.ratingCount} reviews` : 'No reviews yet.'}</Text>{reviews.items?.map(review => <View key={review.id} style={s.review}><Text style={s.heading}>{review.overallRating} / 5</Text>{!!review.comment && <Text style={s.text}>{review.comment}</Text>}{!!review.vendorResponse && <Text style={s.text}>Vendor response: {review.vendorResponse}</Text>}</View>)}</>}</View></>}</View>
}
const s = StyleSheet.create({vendorImage:{width:'100%',height:170,borderRadius:12},listingImage:{width:'100%',height:120,borderRadius:10,marginBottom:4},page:{padding:16,gap:12},title:{fontSize:24,fontWeight:'800',color:'#14284b'},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#5e6c88'},card:{backgroundColor:'#fff',borderRadius:16,padding:16,gap:10},review:{backgroundColor:'#f6f8fb',borderRadius:12,padding:12,gap:5},button:{backgroundColor:'#eaf3f8',padding:12,borderRadius:10,alignSelf:'flex-start'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626'}})
