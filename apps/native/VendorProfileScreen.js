import { SaveVendor } from './AccountScreens'
import ArrowLeft from 'lucide-react-native/icons/arrow-left'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import MessageCircle from 'lucide-react-native/icons/message-circle'
import Store from 'lucide-react-native/icons/store'
import Package from 'lucide-react-native/icons/package'
import { vendorImage, listingImage } from './marketplaceImages'
import React, { useEffect, useState } from 'react'
import ReportTarget from './ReportTarget'
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native'

const displayName = (code, type) => { try { return new Intl.DisplayNames(['en'], { type }).of(code) || code } catch { return code } }
const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function get(path, options) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  const response = await fetch(API + path, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to load this information. Please try again.')
  return data
}
export default function VendorProfileScreen({ vendorId, listings = [], onSelectListing, session, onBack, onSignIn, onMessages, backLabel = 'Back to listing' }) {
  const [vendor, setVendor] = useState(null), [reviews, setReviews] = useState(null), [reviewError, setReviewError] = useState('')
  const [messageError, setMessageError] = useState('')
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [version, setVersion] = useState(0), [busy, setBusy] = useState(false)
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setMessageError(''); setVendor(null); setReviews(null); setReviewError('')
    get(`/vendors/${encodeURIComponent(vendorId)}/public`).then(data => { if (active) setVendor(data) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    get(`/vendors/${encodeURIComponent(vendorId)}/reviews`).then(data => { if (active) setReviews(data) }).catch(() => { if (active) setReviewError('Reviews could not be loaded.') })
    return () => { active = false }
  }, [vendorId, version])
  async function startMessage() {
    if (!session) { onSignIn(); return }
    if (busy) return
    setBusy(true); setMessageError('')
    try { await get('/conversations', { method:'POST', headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.accessToken}`}, body:JSON.stringify({ vendorId }) }); onMessages() }
    catch (e) { setMessageError(e.message) } finally { setBusy(false) }
  }
  const roles = vendor?.roles?.map(role => role.label || role.roleCode).filter(Boolean) || []
  const facts = vendor ? [['Based in', vendor.registrationCountry && displayName(vendor.registrationCountry, 'region')], ['Established', vendor.yearEstablished], ['Languages', vendor.languages?.map(code => displayName(code, 'language')).join(', ')], ['Business roles', roles.join(', ')]].filter(([, value]) => value) : []
  return <View style={s.page}>
    <Pressable accessibilityRole="button" onPress={onBack} style={s.back}><ArrowLeft size={19} color="#24455b"/><Text style={s.backText}>{backLabel}</Text></Pressable>
    {loading && <ActivityIndicator color="#315f83"/>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setVersion(n => n + 1)}><Text style={s.link}>Retry</Text></Pressable></View>}
    {vendor && <>
      <View style={s.hero}>{vendorImage(vendor.name) ? <Image source={vendorImage(vendor.name)} style={s.heroImage} resizeMode="cover" accessibilityLabel={`${vendor.name} illustration`}/> : <View style={s.placeholder}><Store size={38} color="#86a7b5"/></View>}<View style={s.heroBody}><Text style={s.eyebrow}>MARKETPLACE VENDOR</Text><Text style={s.title}>{vendor.name}</Text>{roles.length > 0 && <View style={s.roleWrap}>{roles.map(role => <Text key={role} style={s.role}>{role}</Text>)}</View>}{!!reviews?.ratingCount && <Text style={s.rating}>{reviews.ratingAverage} / 5  ({reviews.ratingCount} reviews)</Text>}</View></View>
      <View style={s.contact}><Text style={s.heading}>Connect with this vendor</Text><Text style={s.text}>Ask a question or share your requirements directly.</Text><Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={startMessage} style={s.button}><MessageCircle size={18} color="#fff"/><Text style={s.buttonText}>{busy ? 'Opening...' : 'Message vendor'}</Text></Pressable><SaveVendor variant="listing" vendorId={vendorId} session={session} onSignIn={onSignIn}/>{!!messageError && <Text style={s.error}>{messageError}</Text>}</View>
      <ReportTarget key={vendorId} targetType="vendor" targetId={vendorId} targetLabel="vendor" session={session} onSignIn={onSignIn}/>
      <View style={s.card}><Text style={s.eyebrow}>THE BUSINESS</Text><Text style={s.heading}>About {vendor.name}</Text><Text style={s.text}>{vendor.description || 'This vendor has not provided a business description yet.'}</Text>{facts.map(([label, value]) => <View key={label} style={s.fact}><Text style={s.factLabel}>{label}</Text><Text style={s.factValue}>{value}</Text></View>)}</View>
      <View style={s.card}><View style={s.sectionHeader}><View style={s.flex}><Text style={s.eyebrow}>EXPLORE</Text><Text style={s.heading}>Products & services</Text></View><Text style={s.count}>{listings.length} shown</Text></View><Text style={s.text}>Listings matching your current search and filters. More may be available in Explore.</Text>{listings.length ? listings.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`View ${item.title}`} onPress={() => onSelectListing(item)} style={s.listing}>{listingImage(item) ? <Image source={listingImage(item)} style={s.listingImage} resizeMode="cover" accessibilityLabel={`${item.categoryName || 'Listing'} illustration`}/> : <View style={s.listingPlaceholder}><Package size={23} color="#6e96a7"/></View>}<View style={s.flex}><Text style={s.listingType}>{item.categoryName || (item.listingType === 'service' ? 'Service' : 'Product')}</Text><Text style={s.listingTitle}>{item.title}</Text><Text style={s.link}>View listing</Text></View><ChevronRight size={18} color="#8aa3ae"/></Pressable>) : <Text style={s.empty}>No matching listings are currently loaded. Return to Explore to browse.</Text>}</View>
      <View style={s.card}><Text style={s.eyebrow}>CUSTOMER FEEDBACK</Text><Text style={s.heading}>Reviews</Text>{!!reviewError && <Text style={s.text}>{reviewError}</Text>}{!reviews && !reviewError && <ActivityIndicator color="#315f83"/>}{reviews && <><Text style={s.text}>{reviews.ratingCount ? `${reviews.ratingAverage} / 5 - ${reviews.ratingCount} reviews` : 'No reviews yet.'}</Text>{reviews.items?.map(review => <View key={review.id} style={s.review}><Text style={s.listingTitle}>{review.overallRating} / 5</Text>{!!review.comment && <Text style={s.text}>{review.comment}</Text>}{!!review.vendorResponse && <Text style={s.response}>Vendor response: {review.vendorResponse}</Text>}</View>)}</>}</View>
    </>}
  </View>
}
const s = StyleSheet.create({
 page:{padding:16,gap:14},back:{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:5},backText:{color:'#24455b',fontSize:14,fontWeight:'700'},hero:{overflow:'hidden',borderRadius:18,backgroundColor:'#fff',borderWidth:1,borderColor:'#e5edef'},heroImage:{width:'100%',height:160},placeholder:{height:120,alignItems:'center',justifyContent:'center',backgroundColor:'#e6f0f3'},heroBody:{padding:19},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1,color:'#7294a2'},title:{fontSize:25,lineHeight:31,fontWeight:'800',letterSpacing:-.5,color:'#17324a',marginTop:6},roleWrap:{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:12},role:{overflow:'hidden',borderRadius:7,paddingHorizontal:9,paddingVertical:6,backgroundColor:'#eaf3f5',fontSize:11,fontWeight:'700',color:'#477586'},rating:{fontSize:13,fontWeight:'700',color:'#587481',marginTop:12},card:{backgroundColor:'#fff',borderRadius:16,padding:18,gap:9,borderWidth:1,borderColor:'#e7eef1'},contact:{backgroundColor:'#eff6f8',borderRadius:16,padding:18,gap:9,borderWidth:1,borderColor:'#dceaf0'},heading:{fontSize:17,fontWeight:'800',color:'#1e394d'},text:{fontSize:13,lineHeight:20,color:'#718592'},button:{minHeight:50,backgroundColor:'#315f83',borderRadius:12,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,marginTop:5},buttonText:{color:'#fff',fontSize:14,fontWeight:'800'},fact:{flexDirection:'row',justifyContent:'space-between',gap:16,paddingTop:11,borderTopWidth:1,borderTopColor:'#edf2f3'},factLabel:{color:'#899ba5',fontSize:12},factValue:{flex:1,textAlign:'right',color:'#3f5967',fontSize:12,fontWeight:'700'},sectionHeader:{flexDirection:'row',alignItems:'center',gap:10},flex:{flex:1},count:{overflow:'hidden',paddingHorizontal:10,paddingVertical:6,borderRadius:20,backgroundColor:'#eff5f6',color:'#6d909b',fontSize:11,fontWeight:'700'},listing:{flexDirection:'row',alignItems:'center',gap:12,padding:10,backgroundColor:'#f8fafb',borderRadius:12,borderWidth:1,borderColor:'#edf2f3'},listingImage:{width:65,height:65,borderRadius:9},listingPlaceholder:{width:65,height:65,borderRadius:9,backgroundColor:'#eaf2f5',alignItems:'center',justifyContent:'center'},listingType:{fontSize:10,color:'#7b99a5',fontWeight:'700'},listingTitle:{fontSize:13,lineHeight:18,color:'#2b4757',fontWeight:'800',marginTop:3},empty:{fontSize:12,lineHeight:18,color:'#82959e',padding:14,backgroundColor:'#f7fafb',borderRadius:12},review:{borderTopWidth:1,borderTopColor:'#edf2f3',paddingTop:12,gap:6},response:{fontSize:12,lineHeight:18,color:'#63808e',backgroundColor:'#f2f7f8',padding:10,borderRadius:9},link:{color:'#315f83',fontSize:12,fontWeight:'700'},error:{color:'#a32626',fontSize:13}
})
