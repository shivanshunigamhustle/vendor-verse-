import { BackHandler } from 'react-native'
import { parseLocalTime } from './booking-time.cjs'
import Notifications from './Notifications'
import Favorites from './Favorites'
import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Animated, Image, Modal, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import PaymentRecords from './PaymentRecords'
import LoadingSkeleton from './LoadingSkeleton'
import ContractMilestones from './ContractMilestones'
import BookingConflicts from './BookingConflicts'
import { profileMode } from './profile-mode.cjs'
import { parsePaymentAmount } from '../../packages/shared/payment-amount.js'
import UserRound from 'lucide-react-native/icons/user-round'
import MessageCircle from 'lucide-react-native/icons/message-circle'
import ClipboardList from 'lucide-react-native/icons/clipboard-list'
import Mail from 'lucide-react-native/icons/mail'
import Phone from 'lucide-react-native/icons/phone'
import LogOut from 'lucide-react-native/icons/log-out'
import ChevronRight from 'lucide-react-native/icons/chevron-right'
import Send from 'lucide-react-native/icons/send'
import FileText from 'lucide-react-native/icons/file-text'
import BriefcaseBusiness from 'lucide-react-native/icons/briefcase-business'
import Package from 'lucide-react-native/icons/package'
import CalendarDays from 'lucide-react-native/icons/calendar-days'
import ShieldCheck from 'lucide-react-native/icons/shield-check'
import Store from 'lucide-react-native/icons/store'
import BadgeCheck from 'lucide-react-native/icons/badge-check'
import MapPin from 'lucide-react-native/icons/map-pin'
import CalendarClock from 'lucide-react-native/icons/calendar-clock'
import LayoutGrid from 'lucide-react-native/icons/layout-grid'
import UserRoundPlus from 'lucide-react-native/icons/user-round-plus'
import Heart from 'lucide-react-native/icons/heart'
import Bell from 'lucide-react-native/icons/bell'
import Star from 'lucide-react-native/icons/star'
import Settings from 'lucide-react-native/icons/settings'
import BarChart3 from 'lucide-react-native/icons/bar-chart-3'
import AccountBackButton from './AccountBackButton'
import ProfilePicturePicker from './ProfilePicturePicker'
import { uploadProfileImage } from './uploadVendorImage'
import Search from 'lucide-react-native/icons/search'
import X from 'lucide-react-native/icons/x'
import ArrowLeft from 'lucide-react-native/icons/arrow-left'
import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function request(path, token, method = 'GET', body) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  let response
  try { response = await fetch(API + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }) } catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(response.status === 401 ? 'Your session has expired or the code is invalid. Please sign in again.' : (typeof data.message === 'string' ? data.message : 'Unable to complete this request. Please try again.'))
  return data
}
const Button = ({ title, onPress }) => <Pressable accessibilityRole="button" onPress={onPress} style={s.button}><Text style={s.buttonText}>{title}</Text></Pressable>
const Input = props => <TextInput placeholderTextColor="#8490a5" {...props} style={s.input}/>
const groups = { Bookings: ['/me/bookings', 'bookings', '/bookings/'], 'Marketplace bookings': ['/remote-bookings', 'bookings', '/remote-bookings/'], RFQs: ['/me/rfqs', 'rfqs', '/rfqs/'], 'Work orders': ['/me/work-orders', 'workOrders', '/work-orders/'], Orders: ['/me/purchase-orders', 'purchaseOrders', '/purchase-orders/'], Contracts: ['/me/contracts', 'contracts', '/contracts/'] }
const activityGroups = { Bookings: ['Bookings', 'Marketplace bookings'], Requests: ['RFQs', 'Work orders'], Orders: ['Orders', 'Contracts'] }
const activityIcons = { Bookings: CalendarDays, 'Marketplace bookings': Store, RFQs: FileText, 'Work orders': BriefcaseBusiness, Orders: Package, Contracts: ClipboardList }
const label = value => String(value || '').replace(/_/g, ' ')
const date = value => value ? new Date(value).toLocaleString() : 'Not provided'
const money = (minor, currency) => minor == null ? 'Not provided' : `${currency || ''} ${(minor / 100).toFixed(2)}`.trim()
function ActivityDetail({ group, data, token, refresh, act }) {
  const [reason, setReason] = useState(''), [quotes, setQuotes] = useState(null), [quoteError, setQuoteError] = useState(''), [quoteBusy, setQuoteBusy] = useState(false), [reporting, setReporting] = useState(false), [reportSent, setReportSent] = useState(false)
  useEffect(() => { setReason(''); setQuotes(null); setQuoteError(''); setReporting(false); setReportSent(false) }, [data.id, group])
  const send = (path, body) => act(async () => { await request(path, token, 'POST', body); refresh() })
  const confirm = (title, message, action) => Alert.alert(title, message, [{ text: 'Keep current', style: 'cancel' }, { text: 'Continue', onPress: action }])
  const loadQuotes = async () => { setQuoteBusy(true); setQuoteError(''); try { const result = await request('/rfqs/' + encodeURIComponent(data.id) + '/quotes', token); setQuotes(result.quotes || []) } catch (e) { setQuoteError(e.message) } finally { setQuoteBusy(false) } }
  return <View style={s.card}><Text style={s.heading}>{data.requirements?.title || data.title || data.scope?.scope || data.terms?.scope || group.slice(0, -1)}</Text><Text style={s.muted}>Status: {label(data.state || data.status) || 'Not provided'}</Text>
    {(group === 'Bookings' || group === 'Marketplace bookings') && <><Text style={s.muted}>Start: {date(data.slotStart)}</Text><Text style={s.muted}>End: {date(data.slotEnd)}</Text><Text style={s.muted}>Time zone: {data.timeZone || 'Not provided'}</Text>{data.declineReason && <Text style={s.muted}>Decline reason: {data.declineReason}</Text>}{data.cancellationReason && <Text style={s.muted}>Cancellation reason: {data.cancellationReason}</Text>}{['requested', 'confirmed', 'in_progress'].includes(data.state) && <><Input accessibilityLabel="Cancellation reason" placeholder="Reason for cancellation" value={reason} onChangeText={setReason}/><Button title="Cancel booking" onPress={() => { if (!reason.trim()) { Alert.alert('Reason required', 'Enter a reason for cancellation.'); return } confirm('Cancel booking?', 'This will cancel this booking occurrence.', () => send((group === 'Bookings' ? '/bookings/' : '/remote-bookings/') + encodeURIComponent(data.id) + '/cancel', group === 'Bookings' ? { reason: reason.trim(), scope: 'occurrence' } : { reason: reason.trim() })) }}/>{!!data.seriesId && <Button title="Cancel booking series" onPress={() => { if (!reason.trim()) { Alert.alert('Reason required', 'Enter a reason for cancellation.'); return } confirm('Cancel the series?', 'All cancellable occurrences in this series will be cancelled.', () => send((group === 'Bookings' ? '/bookings/' : '/remote-bookings/') + encodeURIComponent(data.id) + '/cancel', group === 'Bookings' ? { reason: reason.trim(), scope: 'series' } : { reason: reason.trim(), cancelSeries: true })) }}/>}</>}{data.state === 'completed_awaiting' && <Button title="Confirm completion" onPress={() => confirm('Confirm completion?', 'Confirm that the work is complete.', () => send((group === 'Bookings' ? '/bookings/' : '/remote-bookings/') + encodeURIComponent(data.id) + (group === 'Bookings' ? '/confirm-completion' : '/confirm')))}/>}</>}
    {(group === 'Bookings' || group === 'Marketplace bookings') && <BookingConflicts booking={data} token={token} request={request} refresh={refresh} styles={s}/>}
    {(group === 'Bookings' || group === 'Marketplace bookings') && ['completed_awaiting', 'closed'].includes(data.state) && (reportSent ? <Text style={s.muted}>Report submitted for support review.</Text> : reporting ? <><Text style={s.muted}>Support reviews reports. Submitting a report does not pause the confirmation window.</Text><Input accessibilityLabel="Describe the booking issue" placeholder="Describe the issue" maxLength={200} value={reason} onChangeText={setReason}/><Button title="Submit report" onPress={() => { if (!reason.trim()) { Alert.alert('Reason required', 'Describe the issue.'); return } confirm('Submit report?', 'Support will review your report. The confirmation window is not paused.', () => act(async () => { await request('/reports', token, 'POST', { targetType: 'booking', targetId: data.id, reason: reason.trim() }); setReportSent(true); setReporting(false); setReason('') })) }}/><Button title="Cancel report" onPress={() => { setReporting(false); setReason('') }}/></> : <Button title="Report an issue" onPress={() => { setReason(''); setReporting(true) }}/>) }
    {group === 'RFQs' && <><Text style={s.muted}>Description: {data.requirements?.description || 'Not provided'}</Text><Text style={s.muted}>Quote deadline: {date(data.quoteDeadlineAt)}</Text><Button title={quoteBusy ? 'Loading quotes…' : 'View quotes'} onPress={loadQuotes}/>{!!quoteError && <Text style={s.error}>{quoteError}</Text>}{quotes && (quotes.length ? quotes.map(quote => <View key={quote.id} style={s.quote}><Text style={s.heading}>{money(quote.totalMinor, quote.currency)}</Text><Text style={s.muted}>Status: {label(quote.state)}</Text><Text style={s.muted}>Scope: {quote.scope || 'Not provided'}</Text><Text style={s.muted}>Valid until: {date(quote.validUntil)}</Text>{quote.inclusions?.length > 0 && <Text style={s.muted}>Includes: {quote.inclusions.join(', ')}</Text>}{quote.exclusions?.length > 0 && <Text style={s.muted}>Excludes: {quote.exclusions.join(', ')}</Text>}{data.state === 'open' && quote.state === 'submitted' && <Button title="Accept quote" onPress={() => confirm('Accept this quote?', 'The accepted terms will be recorded and the other quotes can no longer be accepted.', () => send('/rfqs/' + encodeURIComponent(data.id) + '/quotes/' + encodeURIComponent(quote.id) + '/accept'))}/>}</View>) : <Text style={s.muted}>No quotes received yet.</Text>)}</>}
    {group === 'Work orders' && <><Text style={s.muted}>Scope: {data.scope?.scope || 'Not provided'}</Text><Text style={s.muted}>Confirm by: {date(data.confirmation_due_at)}</Text>{data.state === 'completed_awaiting' && <Button title="Confirm completion" onPress={() => confirm('Confirm completion?', 'Confirm that the work is complete.', () => send('/work-orders/' + encodeURIComponent(data.id) + '/actions', { action: 'confirm' }))}/>}{['created', 'in_progress'].includes(data.state) && <Button title="Cancel work order" onPress={() => confirm('Cancel work order?', 'This will cancel the work order.', () => send('/work-orders/' + encodeURIComponent(data.id) + '/actions', { action: 'cancel' }))}/>}</>}
    {group === 'Orders' && <><Text style={s.muted}>Total: {money(data.terms?.totalMinor, data.terms?.currency)}</Text>{data.lines?.map((line, index) => <Text key={index} style={s.muted}>{line.description}: {line.quantity} {line.unit || ''}</Text>)}{data.shipments?.map(shipment => <Text key={shipment.id} style={s.muted}>Shipment: {label(shipment.status)}{shipment.tracking_reference ? ` · ${shipment.tracking_reference}` : ''}</Text>)}{(data.state === 'created' ? [['Cancel order', 'cancel']] : data.state === 'shipped' ? [['Mark delivered', 'deliver'], ['Report delivery problem', 'delivery_exception']] : data.state === 'delivered' ? [['Confirm and complete', 'complete']] : []).map(([title, action]) => <Button key={action} title={title} onPress={() => confirm(title + '?', 'This updates the order status.', () => send('/purchase-orders/' + encodeURIComponent(data.id) + '/actions', { action }))}/>)}</>}
    {group === 'Contracts' && <><Text style={s.muted}>Version: {data.currentVersion || 'Not provided'}</Text><Text style={s.muted}>Scope: {typeof data.version?.scope === 'string' ? data.version.scope : data.version?.scope?.description || 'Not provided'}</Text><Text style={s.muted}>Created: {date(data.createdAt)}</Text></>}
    {group === 'Contracts' && <ContractMilestones milestones={data.milestones} token={token} request={request} refresh={refresh}/>}
    {(group === 'Orders' || group === 'Contracts' || group === 'Bookings' || group === 'Marketplace bookings') && <PaymentRecords key={data.id} parentType={group === 'Orders' ? 'purchase_order' : group === 'Contracts' ? 'contract' : 'booking'} parentId={data.id} state={data.state} token={token} request={request}/>}
  </View>
}
export function SaveVendor({ vendorId, session, onSignIn, variant }) {
  const [saved, setSaved] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('')
  useEffect(() => { let active = true; setSaved(false); setError(''); if (session && vendorId) request('/me/favorites', session.accessToken).then(data => { if (active) setSaved((data.favorites || []).some(v => v.vendorId === vendorId)) }).catch(e => { if (active) setError(e.message) }); return () => { active = false } }, [session, vendorId])
  if (!vendorId) return null
  const toggle = async () => { if (!session) { onSignIn(); return } setBusy(true); setError(''); try { await request('/me/favorites/' + encodeURIComponent(vendorId), session.accessToken, saved ? 'DELETE' : 'PUT'); setSaved(!saved) } catch (e) { setError(e.message) } finally { setBusy(false) } }
  return <View style={{ gap: 8 }}><Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, selected: saved }} disabled={busy} onPress={toggle} style={variant === 'listing' ? { minHeight: 48, borderWidth: 1, borderColor: '#dce8ee', borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#fff' } : s.button}>{variant === 'listing' && <Heart size={17} color="#315f83" fill={saved ? '#315f83' : 'none'}/>}<Text style={s.buttonText}>{busy ? 'Please wait...' : saved ? 'Remove from favorites' : 'Save vendor'}</Text></Pressable>{!!error && <Text style={s.error}>{error}</Text>}</View>
}
function VendorOption({ label, detail, icon: Icon, action, last, compact, highlighted }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={action} style={({ pressed }) => [s.optionRow, compact && { minHeight: 56, paddingVertical: 7 }, !last && s.optionDivider, highlighted && { backgroundColor: pressed ? '#244e6c' : '#315f83' }, pressed && !highlighted && s.optionPressed]}>
    <View style={[s.optionIcon, highlighted && { backgroundColor: '#507b9b' }]}><Icon size={19} color={highlighted ? '#fff' : '#315f83'} strokeWidth={1.9}/></View>
    <View style={s.optionCopy}><Text style={[s.optionTitle, highlighted && { color: '#fff' }]}>{label}</Text><Text style={[s.optionDetail, highlighted && { color: '#e1eff8' }]}>{detail}</Text></View>
    <ChevronRight size={19} color={highlighted ? '#fff' : '#91a5b4'}/>
  </Pressable>
}
const signInContent = {
  Activity: { icon: ClipboardList, title: 'Your activity starts here', description: 'Sign in to keep track of your marketplace activity in one place.', features: [[CalendarDays, 'Track bookings'], [FileText, 'Review quotes and orders']] },
  Messages: { icon: MessageCircle, title: 'Keep the conversation going', description: 'Sign in to see your conversations and connect with vendors.', features: [[MessageCircle, 'View your conversations'], [Send, 'Send and receive messages']] },
  Profile: { icon: UserRound, title: 'Make VendorVerse yours', description: 'Sign in to access your account and manage your details.', features: [[UserRound, 'Manage your profile'], [Heart, 'Find your saved vendors']] },
}
const promptStyles = StyleSheet.create({
  eyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1, color: '#6b889e', textAlign: 'center' },
  features: { alignSelf: 'stretch', backgroundColor: '#f4f8fb', borderRadius: 16, padding: 14, gap: 12, marginVertical: 4 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  featureIcon: { height: 34, width: 34, borderRadius: 11, backgroundColor: '#e3eff6', alignItems: 'center', justifyContent: 'center' },
  featureText: { flex: 1, fontSize: 13, fontWeight: '700', color: '#36546b' },
  button: { minHeight: 52, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  explore: { minHeight: 44, justifyContent: 'center', alignItems: 'center', alignSelf: 'stretch' },
})
function SignInPrompt({ tab, onSignIn, goExplore }) {
  const content = signInContent[tab] || { icon: UserRound, title: 'Sign in to continue', description: 'Sign in to access your saved information.', features: [] }
  const Icon = content.icon
  return <View style={s.welcomeCard}>
    <View style={s.welcomeIcon}><Icon size={30} color="#315f83"/></View>
    <Text style={promptStyles.eyebrow}>YOUR VENDORVERSE ACCOUNT</Text>
    <Text style={s.welcomeTitle}>{content.title}</Text>
    <Text style={s.welcomeDescription}>{content.description}</Text>
    {content.features.length > 0 && <View style={promptStyles.features}>{content.features.map(([FeatureIcon, text]) => <View key={text} style={promptStyles.feature}><View style={promptStyles.featureIcon}><FeatureIcon size={18} color="#315f83"/></View><Text style={promptStyles.featureText}>{text}</Text></View>)}</View>}
    <Pressable accessibilityRole="button" onPress={onSignIn} style={[s.welcomeButton, promptStyles.button]}><Text style={s.welcomeButtonText}>Sign in or create account</Text><ChevronRight size={18} color="#fff"/></Pressable>
    <Pressable accessibilityRole="button" onPress={goExplore} style={promptStyles.explore}><Text style={s.welcomeExplore}>Explore vendors</Text></Pressable>
  </View>
}
function ActivitySegment({ choices, selected, onSelect }) {
  const [width, setWidth] = useState(0)
  const position = useRef(new Animated.Value(choices.indexOf(selected))).current
  const current = useRef({ choices, selected, onSelect })
  current.current = { choices, selected, onSelect }
  useEffect(() => { Animated.spring(position, { toValue: Math.max(0, choices.indexOf(selected)), useNativeDriver: true, speed: 22, bounciness: 0 }).start() }, [selected, choices, position])
  const gestures = useRef(PanResponder.create({ onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dx) > 12 && Math.abs(gesture.dx) > Math.abs(gesture.dy), onPanResponderRelease: (_, gesture) => { if (Math.abs(gesture.dx) > 20) { const { choices: options, selected: value, onSelect: select } = current.current; const next = Math.max(0, Math.min(options.length - 1, options.indexOf(value) + (gesture.dx > 0 ? 1 : -1))); select(options[next]) } } })).current
  const segmentWidth = Math.max(0, (width - 8) / choices.length)
  return <View style={s.activitySubtabs} onLayout={event => setWidth(event.nativeEvent.layout.width)} {...gestures.panHandlers}>{width > 0 && <Animated.View pointerEvents="none" style={[s.activitySegmentIndicator, { width: segmentWidth, transform: [{ translateX: position.interpolate({ inputRange: [0, 1], outputRange: [0, segmentWidth] }) }] }]}/>}{choices.map(choice => <Pressable key={choice} accessibilityRole="button" accessibilityState={{ selected: selected === choice }} onPress={() => onSelect(choice)} style={s.activitySubtab}><Text style={[s.activitySubtabText, selected === choice && s.activitySubtabTextActive]}>{choice}</Text></Pressable>)}</View>
}
function ConversationActionSheet({ action, onClose, thread, session, refresh, initialRequirement, rfqListing }) {
  const [details, setDetails] = useState('')
  const [amount, setAmount] = useState('')
  const [quoteKind, setQuoteKind] = useState('service')
  const [quoteItem, setQuoteItem] = useState('')
  const [quoteQuantity, setQuoteQuantity] = useState('1')
  const [inclusions, setInclusions] = useState('')
  const [exclusions, setExclusions] = useState('')
  const [requirement, setRequirement] = useState(initialRequirement || '')
  const [deadline, setDeadline] = useState('')
  const [draftRfq, setDraftRfq] = useState(null)
  const [openedRfq, setOpenedRfq] = useState(false)
  const [quantity, setQuantity] = useState('')
  const [unit, setUnit] = useState('')
  const [budgetMin, setBudgetMin] = useState('')
  const [budgetMax, setBudgetMax] = useState('')
  const [timeline, setTimeline] = useState('')
  const [location, setLocation] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const sharing = action === 'Share phone number'
  const quote = action === 'Send a quote'
  const submit = async () => {
    const quoteDeadline = rfqListing ? parseLocalTime(deadline) : null
    if (rfqListing && (!quoteDeadline || quoteDeadline <= new Date())) { setError('Enter a future quote deadline in YYYY-MM-DD HH:mm format.'); return }
    if (rfqListing && (!rfqListing.categoryId || !rfqListing.vendor?.id)) { setError('This listing is missing the category or vendor needed to create an RFQ.'); return }
    if (!sharing && !quote && !requirement.trim()) { setError('Please enter what you need.'); return }
    if (quote && (parsePaymentAmount(amount) === null || (quoteKind === 'goods' && (!quoteItem.trim() || !Number.isSafeInteger(Number(quoteQuantity)) || Number(quoteQuantity) < 1 || !Number.isSafeInteger(parsePaymentAmount(amount) * Number(quoteQuantity)))))) { setError(quoteKind === 'goods' ? 'Enter an item, a whole quantity and a valid unit price.' : 'Enter a valid total price with up to two decimal places.'); return }
    if (!quote && !sharing && budgetMin && budgetMax && Number(budgetMin) > Number(budgetMax)) { setError('The minimum budget cannot exceed the maximum.'); return }
    setSending(true); setError('')
    let rfqWasOpened = openedRfq
    let savedRfqId = draftRfq
    try {
      if (rfqListing && !openedRfq) {
        let rfqId = draftRfq
        if (!rfqId) {
          const requirements = { title: requirement.trim(), scope: details.trim() || requirement.trim(), description: details.trim() || requirement.trim(), listingId: rfqListing.id, ...(quantity.trim() ? { quantity: quantity.trim(), unit: unit.trim() } : {}), ...(budgetMin.trim() || budgetMax.trim() ? { budget: [budgetMin.trim() || 'Not specified', budgetMax.trim() || 'Not specified'].join(' - ') + ' INR', budgetMin: budgetMin.trim(), budgetMax: budgetMax.trim(), currency: 'INR' } : {}), ...(timeline.trim() ? { timeline: timeline.trim() } : {}), ...(location.trim() ? { location: location.trim() } : {}) }
          const draft = await request('/rfqs', session.accessToken, 'POST', { categoryId: rfqListing.categoryId, kind: rfqListing.listingType === 'product' ? 'goods' : 'service', requirements })
          if (!draft.id) throw new Error('The RFQ draft could not be confirmed. Check Activity before retrying.')
          rfqId = draft.id; savedRfqId = rfqId; setDraftRfq(rfqId)
        }
        await request('/rfqs/' + encodeURIComponent(rfqId) + '/open', session.accessToken, 'POST', { quoteDeadlineAt: quoteDeadline.toISOString(), vendorIds: [rfqListing.vendor.id] })
        rfqWasOpened = true; setOpenedRfq(true)
      }
      if (sharing) await request('/conversations/' + encodeURIComponent(thread.id) + '/contact-consents', session.accessToken, 'POST', { scope: 'phone' })
      else {
        const body = quote ? ['Quote details (' + (quoteKind === 'goods' ? 'goods' : 'service') + ')', quoteKind === 'goods' ? 'Item: ' + quoteItem.trim() : '', quoteKind === 'goods' ? 'Quantity: ' + quoteQuantity.trim() : '', (quoteKind === 'goods' ? 'Unit price (INR): ' : 'Total price (INR): ') + amount.trim(), quoteKind === 'goods' ? 'Total (INR): ' + ((parsePaymentAmount(amount) * Number(quoteQuantity)) / 100).toFixed(2) : '', details.trim() ? 'Scope: ' + details.trim() : '', inclusions.trim() ? 'Includes: ' + inclusions.trim() : '', exclusions.trim() ? 'Excludes: ' + exclusions.trim() : ''].filter(Boolean).join('\n') : [rfqListing ? 'RFQ submitted' : 'Requirements', 'Item or service: ' + requirement.trim(), quantity.trim() ? 'Quantity: ' + quantity.trim() + (unit.trim() ? ' ' + unit.trim() : '') : '', budgetMin.trim() || budgetMax.trim() ? 'Budget (INR): ' + (budgetMin.trim() || 'Not specified') + ' - ' + (budgetMax.trim() || 'Not specified') : '', timeline.trim() ? 'Needed by: ' + timeline.trim() : '', location.trim() ? 'Location: ' + location.trim() : '', details.trim() ? 'Additional details: ' + details.trim() : '', rfqListing && savedRfqId ? 'Request ID: ' + savedRfqId : ''].filter(Boolean).join('\n')
        await request('/conversations/' + encodeURIComponent(thread.id) + '/messages', session.accessToken, 'POST', { body })
      }
      onClose(); if (!sharing) refresh()
      if (sharing) Alert.alert('Phone sharing enabled', 'Your phone number can now be shared in this conversation.')
    } catch (e) { setError(rfqListing ? (rfqWasOpened ? 'The RFQ was sent, but the chat message could not be sent. Retry to send the message.' : savedRfqId ? `${e.message} The RFQ may already be sent or remain a draft. Check Activity before retrying.` : `${e.message} Check Activity for a draft before retrying.`) : e.message) } finally { setSending(false) }
  }
  return <Modal transparent visible animationType="fade" onRequestClose={onClose}><View style={actionStyles.overlay}><View style={actionStyles.sheet}><View style={actionStyles.heading}><Text style={actionStyles.title}>{action}</Text><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={actionStyles.close}><X size={20} color="#315f83"/></Pressable></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={actionStyles.form}><Text style={actionStyles.description}>{sharing ? 'Allow your phone number to be shared in this conversation.' : quote ? 'Share quote details as a message in this conversation.' : 'Share your requirements as a message in this conversation.'}</Text>{!sharing && <>{!quote && <><Text style={actionStyles.label}>What do you need? *</Text><TextInput accessibilityLabel="Item or service" value={requirement} editable={!draftRfq} onChangeText={setRequirement} placeholder="e.g. Office chairs or electrical work" placeholderTextColor="#8a9eac" style={actionStyles.input}/><Text style={actionStyles.label}>Quantity and unit</Text><View style={actionStyles.row}><TextInput accessibilityLabel="Quantity" value={quantity} editable={!draftRfq} onChangeText={setQuantity} keyboardType="decimal-pad" placeholder="Quantity" placeholderTextColor="#8a9eac" style={[actionStyles.input, actionStyles.field]}/><TextInput accessibilityLabel="Unit" value={unit} editable={!draftRfq} onChangeText={setUnit} placeholder="e.g. pieces" placeholderTextColor="#8a9eac" style={[actionStyles.input, actionStyles.field]}/></View><Text style={actionStyles.label}>Budget range (INR)</Text><View style={actionStyles.row}><TextInput accessibilityLabel="Minimum budget in rupees" value={budgetMin} editable={!draftRfq} onChangeText={setBudgetMin} keyboardType="decimal-pad" placeholder="Minimum" placeholderTextColor="#8a9eac" style={[actionStyles.input, actionStyles.field]}/><TextInput accessibilityLabel="Maximum budget in rupees" value={budgetMax} editable={!draftRfq} onChangeText={setBudgetMax} keyboardType="decimal-pad" placeholder="Maximum" placeholderTextColor="#8a9eac" style={[actionStyles.input, actionStyles.field]}/></View><Text style={actionStyles.label}>When do you need it?</Text><TextInput accessibilityLabel="Needed by" value={timeline} editable={!draftRfq} onChangeText={setTimeline} placeholder="e.g. Within 2 weeks" placeholderTextColor="#8a9eac" style={actionStyles.input}/><Text style={actionStyles.label}>Location</Text><TextInput accessibilityLabel="Location" value={location} editable={!draftRfq} onChangeText={setLocation} placeholder="City or delivery location" placeholderTextColor="#8a9eac" style={actionStyles.input}/>{rfqListing && <>{!!draftRfq && <Text style={actionStyles.description}>Your RFQ details are saved. Check Activity before retrying.</Text>}<Text style={actionStyles.label}>Quotes needed by *</Text><TextInput accessibilityLabel="Quote deadline" value={deadline} onChangeText={setDeadline} placeholder="YYYY-MM-DD HH:mm" placeholderTextColor="#8a9eac" style={actionStyles.input}/><Text style={actionStyles.description}>Time is in your device time zone. This request will appear in your RFQs and be sent to this vendor.</Text></>}</>}{quote && <><Text style={actionStyles.label}>Quote type</Text><View style={actionStyles.row}>{[['service', 'Service'], ['goods', 'Goods']].map(([value, label]) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: quoteKind === value }} onPress={() => setQuoteKind(value)} style={[actionStyles.choice, quoteKind === value && actionStyles.choiceSelected]}><Text style={[actionStyles.choiceText, quoteKind === value && actionStyles.choiceTextSelected]}>{label}</Text></Pressable>)}</View>{quoteKind === 'goods' && <><Text style={actionStyles.label}>Item description *</Text><TextInput accessibilityLabel="Item description" value={quoteItem} onChangeText={setQuoteItem} placeholder="Describe the item" placeholderTextColor="#8a9eac" style={actionStyles.input}/><Text style={actionStyles.label}>Quantity *</Text><TextInput accessibilityLabel="Quote quantity" value={quoteQuantity} onChangeText={setQuoteQuantity} keyboardType="number-pad" placeholder="Quantity" placeholderTextColor="#8a9eac" style={actionStyles.input}/></>}<Text style={actionStyles.label}>{quoteKind === 'goods' ? 'Unit price in INR *' : 'Total price in INR *'}</Text><TextInput accessibilityLabel={quoteKind === 'goods' ? 'Unit price in rupees' : 'Total price in rupees'} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor="#8a9eac" style={actionStyles.input}/></>}<Text style={actionStyles.label}>{quote ? 'Scope (optional)' : 'Additional details'}</Text><TextInput accessibilityLabel={quote ? 'Quote details' : 'Additional details'} value={details} editable={!draftRfq} onChangeText={setDetails} placeholder={quote ? 'Describe the scope and terms' : 'Specifications, preferences or other details'} placeholderTextColor="#8a9eac" multiline textAlignVertical="top" style={[actionStyles.input, actionStyles.multiline]}/>{quote && <><Text style={actionStyles.label}>Includes (optional)</Text><TextInput accessibilityLabel="Quote inclusions" value={inclusions} onChangeText={setInclusions} placeholder="Items included, separated by commas" placeholderTextColor="#8a9eac" style={actionStyles.input}/><Text style={actionStyles.label}>Excludes (optional)</Text><TextInput accessibilityLabel="Quote exclusions" value={exclusions} onChangeText={setExclusions} placeholder="Items excluded, separated by commas" placeholderTextColor="#8a9eac" style={actionStyles.input}/></>}</>}{!!error && <Text style={actionStyles.error}>{error}</Text>}</ScrollView><View style={actionStyles.actions}><Pressable accessibilityRole="button" onPress={onClose} disabled={sending} style={actionStyles.cancel}><Text style={actionStyles.cancelText}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={submit} disabled={sending} style={[actionStyles.submit, sending && { opacity: .5 }]}><Text style={actionStyles.submitText}>{sending ? 'Please wait...' : sharing ? 'Allow sharing' : rfqListing ? 'Send RFQ' : 'Send message'}</Text></Pressable></View></View></View></Modal>
}
const actionStyles = StyleSheet.create({ overlay: { flex: 1, backgroundColor: 'rgba(20,40,60,.45)', justifyContent: 'center', padding: 20 }, sheet: { backgroundColor: '#fff', borderRadius: 22, padding: 20, gap: 12, maxHeight: '90%' }, form: { gap: 10, paddingBottom: 8 }, row: { flexDirection: 'row', gap: 10 }, field: { flex: 1, minWidth: 0 }, choice: { flex: 1, alignItems: 'center', padding: 11, borderRadius: 12, borderWidth: 1, borderColor: '#dce8f0' }, choiceSelected: { backgroundColor: '#eaf3f8', borderColor: '#8fb6ce' }, choiceText: { color: '#647b8f', fontWeight: '700' }, choiceTextSelected: { color: '#315f83' }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, title: { flex: 1, fontSize: 20, fontWeight: '800', color: '#1d3a59' }, close: { padding: 6 }, description: { color: '#647b8f', fontSize: 13, lineHeight: 20 }, label: { color: '#31506b', fontSize: 13, fontWeight: '700' }, input: { borderWidth: 1, borderColor: '#dce8f0', borderRadius: 12, padding: 12, color: '#1d3a59', fontSize: 14 }, multiline: { minHeight: 105 }, error: { color: '#a32626', fontSize: 13 }, actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 }, cancel: { paddingVertical: 12, paddingHorizontal: 16 }, cancelText: { color: '#315f83', fontWeight: '700' }, submit: { backgroundColor: '#315f83', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 17 }, submitText: { color: '#fff', fontWeight: '700' } })
export default function AccountScreens({ notificationIntent, bookingIntent, rfqIntent, onNotificationHandled, onBookingHandled, onRfqHandled, onOpenNotification, quoteChatIntent, onQuoteChatHandled, isAgent, onAgentScreen, onComposerFocus, onComposerBlur, tab, session, setSession, goExplore, onSignIn, onVendorSetup, onVendorListings, onVendorBookings, onVendorAreas, onVendorAccount, onVendorVerification, onVendorAvailability, onVendorRfqs, onVendorOrders, onVendorWorkOrders, onVendorContracts, onFavorites, onNotifications, onActivity, onOrders, activityStartGroup, onMessages, onCustomerExtra, onVendorInsight, onViewVendor }) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [version, setVersion] = useState(0)
  const [group, setGroup] = useState('Bookings'), [data, setData] = useState(null), [item, setItem] = useState(null), [thread, setThread] = useState(null), [message, setMessage] = useState('')
  const [requirementPrefill, setRequirementPrefill] = useState('')
  const [rfqListing, setRfqListing] = useState(null)
  const [intentVersion, setIntentVersion] = useState(0)
  const [intentError, setIntentError] = useState('')
  const [supplierPrompt, setSupplierPrompt] = useState(false)
  const [conversationQuery, setConversationQuery] = useState('')
  const [conversationMenuOpen, setConversationMenuOpen] = useState(false)
  const [conversationAction, setConversationAction] = useState('')
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [editing, setEditing] = useState(false)
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoAsset, setPhotoAsset] = useState(null)
  const [photoUrl, setPhotoUrl] = useState('')
  useEffect(() => {
    if (!(tab === 'Messages' && (conversationMenuOpen || thread)) && !(tab === 'Activity' && item) && !(tab === 'Profile' && editing)) return
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'Messages' && conversationMenuOpen) setConversationMenuOpen(false)
      else if (tab === 'Messages' && thread) { setThread(null); setMessage(''); setError('') }
      else if (tab === 'Activity' && item) setItem(null)
      else if (tab === 'Profile' && editing) { setEditing(false); setError('') }
      return true
    })
    return () => sub.remove()
  }, [tab, conversationMenuOpen, thread, item, editing])
  const [accountContext, setAccountContext] = useState(null), [contextLoading, setContextLoading] = useState(false), [contextError, setContextError] = useState(''), [contextVersion, setContextVersion] = useState(0), [switchingMode, setSwitchingMode] = useState(false)
  useEffect(() => {
    let active = true
    setAccountContext(null); setContextError('')
    if (!session?.accessToken || tab !== 'Profile') { setContextLoading(false); return () => { active = false } }
    setContextLoading(true)
    request('/me', session.accessToken).then(context => { if (!active) return; if (!profileMode(context)) throw new Error('Your account mode could not be determined.'); setAccountContext(context) }).catch(e => { if (active) setContextError(e.message) }).finally(() => { if (active) setContextLoading(false) })
    return () => { active = false }
  }, [session?.accessToken, tab, contextVersion])
  const switchMode = async mode => {
    if (switchingMode) return
    setSwitchingMode(true); setContextError('')
    try { const context = await request('/me/mode', session.accessToken, 'POST', { mode }); if (!profileMode(context)) throw new Error('Your account mode could not be determined.'); setAccountContext(context); return true } catch (e) { setContextError(e.message); return false } finally { setSwitchingMode(false) }
  }
  useEffect(() => { setItem(null); setThread(null); setConversationMenuOpen(false); setConversationAction(''); setError(''); setData(null); setEditing(false); if (tab === 'Activity' && groups[activityStartGroup]) setGroup(activityStartGroup) }, [tab, activityStartGroup])
  useEffect(() => {
    if (tab !== 'Activity' || !bookingIntent || !session) return
    setGroup('Marketplace bookings'); setItem({ id: bookingIntent.id }); onBookingHandled()
  }, [tab, bookingIntent, session])
  useEffect(() => {
    if (tab !== 'Activity' || !rfqIntent || !session) return
    setGroup('RFQs'); setItem({ id: rfqIntent.id }); onRfqHandled()
  }, [tab, rfqIntent, session])
  useEffect(() => {
    if (tab !== 'Messages' || !notificationIntent || !session) return
    setThread({ id: notificationIntent }); onNotificationHandled()
  }, [tab, notificationIntent, session])
  useEffect(() => {
    if (tab !== 'Messages' || !session || !quoteChatIntent) return
    let active = true
    setIntentError(''); setBusy(true)
    request('/conversations', session.accessToken, 'POST', { vendorId: quoteChatIntent.vendor.id, listingId: quoteChatIntent.id }).then(conversation => {
      if (!active) return
      setThread(conversation); setRequirementPrefill(quoteChatIntent.title || ''); setRfqListing(quoteChatIntent); setConversationAction('Requirements'); onQuoteChatHandled()
    }).catch(e => { if (active) setIntentError(e.message) }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [tab, session, quoteChatIntent, intentVersion])
  useEffect(() => {
    if (!session || (tab === 'Messages' && quoteChatIntent)) return
    let active = true
    const path = tab === 'Activity' ? (item ? groups[group][2] + encodeURIComponent(item.id) : groups[group][0]) : tab === 'Messages' ? (thread ? '/conversations/' + encodeURIComponent(thread.id) : '/conversations') : tab === 'Favorites' ? '/me/favorites' : tab === 'Notifications' ? '/me/notifications?limit=50' : '/me/profile'
    setBusy(true); setError(''); setData(null)
    request(path, session.accessToken).then(result => { if (active) { setData(result); if (tab === 'Profile') { setName(result.displayName || ''); setEmail(result.email || ''); if(result.photoFileId)request(`/files/${encodeURIComponent(result.photoFileId)}/download-url`,session.accessToken).then(link=>{if(active)setPhotoUrl(link.url||'')}).catch(()=>{if(active)setPhotoUrl('')}); else setPhotoUrl('') } } }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setBusy(false) })
    return () => { active = false }
  }, [session, tab, group, item, thread, version, quoteChatIntent])
  useEffect(() => {
    if (!session?.accessToken || tab !== 'Messages') return undefined
    let active = true
    const path = thread ? '/conversations/' + encodeURIComponent(thread.id) : '/conversations'
    const timer = setInterval(() => {
      request(path, session.accessToken).then(result => {
        if (active) setData(result)
      }).catch(() => {})
    }, 5000)
    return () => { active = false; clearInterval(timer) }
  }, [session?.accessToken, tab, thread?.id])
  async function act(fn) { setBusy(true); setError(''); try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) } }
  const refresh = () => setVersion(v => v + 1)
  const rows = tab === 'Activity' ? data?.[groups[group][1]] : data?.conversations
  const conversationName = row => row.viewerRole === 'vendor' ? (row.customerName || 'Customer conversation') : (row.vendorName || 'Vendor')
  const filteredConversations = (rows || []).filter(row => conversationName(row).toLowerCase().includes(conversationQuery.trim().toLowerCase()))
  const cancelEdit = () => { setName(data?.displayName || ''); setEmail(data?.email || ''); setPhotoPreview(''); setPhotoAsset(null); setError(''); setEditing(false) }
  return <View style={[s.page, tab === 'Messages' && thread && s.threadPage]}>{!!intentError && <View style={s.card}><Text style={s.error}>{intentError}</Text><Button title="Try again" onPress={() => setIntentVersion(n => n + 1)}/><Button title="Cancel" onPress={() => { setIntentError(''); onQuoteChatHandled() }}/></View>}{conversationAction && thread && <ConversationActionSheet key={conversationAction} initialRequirement={requirementPrefill} rfqListing={rfqListing} action={conversationAction} onClose={() => { setConversationAction(''); setRequirementPrefill(''); setRfqListing(null) }} thread={thread} session={session} refresh={refresh}/>}{tab === 'Messages' && thread ? <><View style={chatStyles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back to conversations" onPress={() => { setThread(null); setMessage(''); setError('') }} style={({ pressed }) => [chatStyles.backButton, pressed && chatStyles.backPressed]}><ArrowLeft size={18} color="#315f83" strokeWidth={2}/></Pressable><View style={s.conversationAvatar}><Text style={s.conversationInitial}>{conversationName(data || thread).slice(0, 1).toUpperCase()}</Text></View><View style={s.conversationContent}><Text style={s.conversationName} numberOfLines={1}>{conversationName(data || thread)}</Text><Text style={s.conversationMeta}>Conversation</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Conversation options" accessibilityState={{ expanded: conversationMenuOpen }} onPress={() => setConversationMenuOpen(open => !open)} style={chatStyles.headerButton}><EllipsisVertical size={21} color="#315f83"/></Pressable>{conversationMenuOpen && <View style={chatStyles.menu}>{['Requirements', ...((data?.viewerRole || thread.viewerRole) === 'vendor' ? ['Send a quote'] : []), 'Share phone number', 'Report', 'Block'].map(option => <Pressable key={option} accessibilityRole="button" style={chatStyles.menuItem} onPress={() => {
      setConversationMenuOpen(false)
      if (option === 'Send a quote') {
        const rfqId = (data?.messages || []).map(message => message.body.match(/Request ID: ([0-9a-f-]{36})/i)?.[1]).filter(Boolean).at(-1)
        onVendorRfqs(rfqId || null)
      } else if (option === 'Requirements' || option === 'Share phone number') {
        setRequirementPrefill(''); setRfqListing(null); setConversationAction(option)
      } else if (option === 'Report') {
        Alert.alert('Report conversation', 'Choose a reason for your report.', ['Spam', 'Harassment', 'Other concern'].map(reason => ({ text: reason, onPress: () => act(async () => { await request('/reports', session.accessToken, 'POST', { targetType: 'conversation', targetId: thread.id, reason }); Alert.alert('Report submitted', 'Thank you. Your report has been submitted for review.') }) })).concat([{ text: 'Cancel', style: 'cancel' }]))
      } else Alert.alert('Block unavailable', 'Blocking is not available yet.')
      }}><Text style={[chatStyles.menuText, (option === 'Report' || option === 'Block') && chatStyles.menuDanger]}>{option}</Text></Pressable>)}</View>}</View></> : tab === 'Profile' && editing ? <><AccountBackButton accessibilityLabel="Back to profile" onPress={cancelEdit}/><Text style={s.title}>Edit personal details</Text><Text style={s.muted}>Update your name and email address.</Text></> : <Text style={s.title}>{tab}</Text>}
    {!session ? <SignInPrompt tab={tab} onSignIn={onSignIn} goExplore={goExplore}/> : <>
      {tab === 'Activity' && !item && <><View style={s.activityTabs}>{Object.entries(activityGroups).map(([section, choices]) => { const active = choices.includes(group); return <Pressable key={section} accessibilityRole="button" accessibilityState={{ selected: active }} onPress={() => { if (!active) { setData(null); setBusy(true); setGroup(choices[0]) } }} style={[s.activityTab, active && s.activityTabActive]}><Text style={[s.activityTabText, active && s.activityTabTextActive]}>{section}</Text></Pressable> })}</View><ActivitySegment choices={Object.values(activityGroups).find(choices => choices.includes(group)) || []} selected={group} onSelect={choice => { if (group !== choice) { setData(null); setBusy(true); setGroup(choice) } }}/></>}
      {item && <Button title="‹ Back" onPress={() => setItem(null)}/>} 
      {!busy && data && tab === 'Activity' && !item && <>{!rows?.length ? <View style={s.activityEmpty}><View style={s.activityEmptyIcon}>{React.createElement(activityIcons[group], { size: 30, color: '#315f83' })}</View><Text style={s.activityEmptyTitle}>No {group.toLowerCase()} yet</Text><Text style={s.activityEmptyText}>Your {group.toLowerCase()} will appear here when you get started.</Text><Pressable accessibilityRole="button" onPress={goExplore} style={s.activityEmptyButton}><Text style={s.activityEmptyButtonText}>Explore vendors</Text><ChevronRight size={17} color="#fff"/></Pressable></View> : rows.map(row => <Pressable key={row.id} style={s.card} onPress={() => setItem(row)}><Text style={s.heading}>{row.requirements?.title || row.title || row.listingTitle || row.scope?.scope || row.terms?.scope || `${group.slice(0, -1)} · ${row.id.slice(0, 8)}`}</Text><Text style={s.muted}>{label(row.state || row.status)}</Text><Text style={s.link}>View details ›</Text></Pressable>)}</>}
      {!busy && data && tab === 'Activity' && item && <ActivityDetail group={group} data={data} token={session.accessToken} refresh={refresh} act={act}/>}
      {!busy && data && tab === 'Messages' && !thread && <><View style={s.conversationSearch}><Search size={18} color="#7890a5"/><TextInput accessibilityLabel="Search conversations" placeholder="Search conversations" placeholderTextColor="#8799a9" value={conversationQuery} onChangeText={setConversationQuery} style={s.conversationSearchInput}/>{!!conversationQuery && <Pressable accessibilityRole="button" accessibilityLabel="Clear conversation search" onPress={() => setConversationQuery('')}><X size={18} color="#71899a"/></Pressable>}</View>{!rows?.length ? <View style={s.messageEmpty}><View style={s.messageEmptyIcon}><MessageCircle size={29} color="#315f83"/></View><Text style={s.messageEmptyTitle}>Start a conversation</Text><Text style={s.messageEmptyText}>Your messages with vendors will appear here. Explore vendors and contact one to get started.</Text><Pressable accessibilityRole="button" onPress={goExplore} style={s.messageExplore}><Text style={s.messageExploreText}>Explore vendors</Text></Pressable></View> : <><Text style={s.messagesSection}>CONVERSATIONS</Text>{!filteredConversations.length && <Text style={s.muted}>No conversations match your search.</Text>}{filteredConversations.map(row => { const displayName = conversationName(row); return <Pressable accessibilityRole="button" key={row.id} style={s.conversationCard} onPress={() => setThread(row)}><View style={s.conversationAvatar}><Text style={s.conversationInitial}>{displayName.slice(0,1).toUpperCase()}</Text></View><View style={s.conversationContent}><Text style={s.conversationName} numberOfLines={1}>{displayName}</Text><Text style={s.conversationMeta} numberOfLines={1}>{row.lastMessageAt ? new Date(row.lastMessageAt).toLocaleString() : 'Start the conversation'}</Text></View><ChevronRight size={18} color="#91a5b4"/></Pressable> })}</>}</>}
      {!busy && data && tab === 'Messages' && thread && <><View style={[s.threadContent, chatStyles.messages]}>{!data.messages?.length && <Text style={s.threadEmpty}>No messages yet. Say hello to start the conversation.</Text>}{data.messages?.map(m => <View key={m.id} style={[s.messageBubble, m.mine ? s.messageMine : s.messageTheirs]}><Text style={[s.messageBody, m.mine && s.messageBodyMine]}>{m.body}</Text>{!!m.contactFiltered && <Text style={[s.messageFiltered, m.mine && s.messageBodyMine]}>Contact details hidden</Text>}</View>)}</View><Text style={s.privacyNote}>Contact details are hidden unless sharing has been allowed.</Text><View style={s.composer}><TextInput accessibilityLabel="Message" onFocus={onComposerFocus} onBlur={onComposerBlur} placeholder="Write a message..." placeholderTextColor="#91a2b2" value={message} onChangeText={setMessage} multiline style={s.composerInput}/><Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!message.trim() || busy} style={[s.sendButton, (!message.trim() || busy) && s.sendDisabled]} onPress={() => act(async () => { if (!message.trim()) return; await request('/conversations/' + encodeURIComponent(thread.id) + '/messages', session.accessToken, 'POST', { body: message.trim() }); setMessage(''); refresh() })}><Send size={18} color="#fff"/></Pressable></View></>}
      {!busy && data && tab === 'Favorites' && <Favorites items={data.favorites || []} token={session.accessToken} request={request} setData={setData} onViewVendor={onViewVendor} goExplore={goExplore}/>}
      {!busy && data && tab === 'Notifications' && <Notifications items={data.notifications || []} token={session.accessToken} request={request} setData={setData} onOpenResource={onOpenNotification}/>}
      {!busy && data && tab === 'Profile' && <>
        {!editing && <View style={s.profileHero}><View style={s.profileAvatar}>{photoUrl ? <Image source={{uri:photoUrl}} style={{width:'100%',height:'100%'}}/> : <Text style={s.profileInitial}>{(data.displayName || 'U').trim().slice(0, 1).toUpperCase()}</Text>}</View><Text style={s.profileName}>{data.displayName || 'Your profile'}</Text><Text style={s.profileSubtitle}>{isAgent ? 'Sales agent workspace' : profileMode(accountContext) === 'VENDOR' ? 'Vendor workspace' : profileMode(accountContext) === 'CUSTOMER' ? 'Customer account' : 'Your VendorVerse account'}</Text></View>}
        {!editing && <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Account details</Text></View>}
        {!editing && !isAgent && profileMode(accountContext) === 'CUSTOMER' && accountContext.availableModes.includes('VENDOR') && <View style={s.optionGroup}><VendorOption label="Switch to vendor" detail="Manage your business and requests" icon={Store} action={() => switchMode('VENDOR')} last /></View>}
        {!editing && !isAgent && profileMode(accountContext) === 'VENDOR' && <View style={s.optionGroup}><VendorOption label="Switch to customer" detail="Browse and manage your purchases" icon={UserRound} action={() => switchMode('CUSTOMER')} highlighted last /></View>}
        {!editing ? <View style={s.optionGroup}><VendorOption label="Personal details" detail="Name, phone and email" icon={UserRound} action={() => { setError(''); setPhotoPreview(''); setEditing(true) }} compact last /></View> : <View style={s.profileCard}><ProfilePicturePicker name={name} uri={photoPreview || photoUrl} onChange={(uri,asset)=>{setPhotoPreview(uri);setPhotoAsset(asset)}} hint="Choose a JPEG, PNG or WebP image, then save your profile." allowRemove={false}/><Text style={s.profileLabel}>FULL NAME</Text><Input accessibilityLabel="Name" placeholder="Your name" value={name} onChangeText={setName}/><Text style={s.profileLabel}>EMAIL</Text><Input accessibilityLabel="Email" placeholder="Email address" value={email} onChangeText={setEmail} autoCapitalize="none"/><Pressable accessibilityRole="button" style={s.profilePrimary} onPress={() => act(async () => { const changes = { email: email.trim() || null }; if (name.trim()) changes.displayName = name.trim(); if(photoAsset)changes.photoFileId=await uploadProfileImage(photoAsset,session.accessToken); await request('/me/profile', session.accessToken, 'PATCH', changes); setPhotoPreview(''); setPhotoAsset(null); setEditing(false); refresh() })}><Text style={s.profilePrimaryText}>Save changes</Text></Pressable><Pressable accessibilityRole="button" onPress={cancelEdit} style={s.profileCancel}><Text style={s.profileEditText}>Cancel</Text></Pressable></View>}
        {!editing && isAgent && <>
          <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Sales agent workspace</Text></View>
          <View style={s.optionGroup}>{[
            { label: 'Permissions', detail: 'Agent access and boundaries', icon: ShieldCheck, action: () => onAgentScreen('permissions') },
            { label: 'Onboarding tasks', detail: 'Assigned onboarding tasks', icon: ClipboardList, action: () => onAgentScreen('tasks') },
            { label: 'Commissions', detail: 'Commission model is not decided', icon: BriefcaseBusiness, action: () => onAgentScreen('commissions') },
            { label: 'Account settings', detail: 'Sessions and account requests', icon: Settings, action: () => onCustomerExtra('settings') },
          ].map((option, index, all) => <VendorOption key={option.label} {...option} last={index === all.length - 1} />)}</View>
        </>}
        {!editing && !isAgent && profileMode(accountContext) === 'CUSTOMER' && <>
          <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Your activity</Text></View>
          <View style={s.optionGroup}>{[
            { label: 'Purchase orders', detail: 'Orders you placed', icon: Package, action: onOrders },
            { label: 'Saved & compare', detail: 'Saved vendors; comparison coming later', icon: Heart, action: onFavorites },
            { label: 'Notifications', detail: 'Your latest updates', icon: Bell, action: onNotifications },
          ].map((option, index, all) => <VendorOption key={option.label} {...option} last={index === all.length - 1} />)}</View>
          <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Support & account</Text></View>
          <View style={s.optionGroup}>{[
            { label: 'Reviews', detail: 'Reviews for completed transactions', icon: Star, action: () => onCustomerExtra('reviews') },
            { label: 'Cases', detail: 'Support cases and reports', icon: ShieldCheck, action: () => onCustomerExtra('cases') },
            { label: 'Account settings', detail: 'Sessions and account requests', icon: Settings, action: () => onCustomerExtra('settings') },
          ].map((option, index, all) => <VendorOption key={option.label} {...option} last={index === all.length - 1} />)}</View>
          {!accountContext.availableModes.includes('VENDOR') && <><View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Selling on VendorVerse</Text></View>
          <View style={s.optionGroup}><VendorOption label="Become a vendor" detail="Create a business profile" icon={UserRoundPlus} action={onVendorSetup} highlighted last /></View></>}
        </>}
        {!editing && !isAgent && contextLoading && <LoadingSkeleton variant="profile-options" label="Loading account options"/>}
        {!editing && switchingMode && <ActivityIndicator color="#315f83"/>}
        {!editing && !!contextError && <View style={s.card}><Text style={s.error}>{contextError}</Text><Button title="Retry account options" onPress={() => setContextVersion(n => n + 1)}/></View>}
        <Modal transparent visible={supplierPrompt} animationType="fade" onRequestClose={() => setSupplierPrompt(false)}>
          <View style={supplierStyles.overlay}><Pressable accessibilityRole="button" accessibilityLabel="Close confirmation" onPress={() => setSupplierPrompt(false)} style={StyleSheet.absoluteFill}/><View accessibilityViewIsModal style={supplierStyles.card}>
            <View style={supplierStyles.top}><View style={supplierStyles.icon}><Store size={25} color="#315f83"/></View><Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={8} onPress={() => setSupplierPrompt(false)} style={supplierStyles.close}><X size={19} color="#7890a1"/></Pressable></View>
            <Text style={supplierStyles.eyebrow}>SUPPLIER SHOP</Text><Text accessibilityRole="header" style={supplierStyles.title}>Switch to customer mode?</Text><Text style={supplierStyles.copy}>Browse suppliers and products from your customer account.</Text>
            <View style={supplierStyles.info}><UserRound size={18} color="#527d99"/><Text style={supplierStyles.infoText}>You can switch back to your vendor account from your profile.</Text></View>
            <Pressable accessibilityRole="button" disabled={switchingMode} onPress={async () => { setSupplierPrompt(false); if (await switchMode('CUSTOMER')) goExplore() }} style={supplierStyles.primary}><Text style={supplierStyles.primaryText}>Switch and continue</Text><ChevronRight size={18} color="#fff"/></Pressable>
            <Pressable accessibilityRole="button" onPress={() => setSupplierPrompt(false)} style={supplierStyles.cancel}><Text style={supplierStyles.cancelText}>Not now</Text></Pressable>
          </View></View>
        </Modal>
        {!editing && !isAgent && profileMode(accountContext) === 'VENDOR' && <>
          <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Overview</Text></View>
          <View style={s.optionGroup}>{[
            { label: 'Analytics', detail: 'Business activity and metrics', icon: BarChart3, action: () => onVendorInsight('analytics') },
            { label: 'Reviews & ratings', detail: 'Customer feedback', icon: Star, action: () => onVendorInsight('reviews') },
            { label: 'Subscription & plans', detail: 'View your plan and available options', icon: Package, action: () => onVendorInsight('subscription') },
            { label: 'Messages', detail: 'Conversations with customers', icon: MessageCircle, action: onMessages },
          ].map((option, index, all) => <VendorOption key={option.label} {...option} last={index === all.length - 1} />)}</View>
          <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Work & orders</Text></View>
          <View style={s.optionGroup}>
            {[
              { label: 'Contracts', detail: 'Agreements and milestones', icon: FileText, action: onVendorContracts },
              { label: 'Work orders', detail: 'Track work from accepted quotes', icon: BriefcaseBusiness, action: onVendorWorkOrders },
              { label: 'Purchase orders', detail: 'Manage orders and shipments', icon: Package, action: onVendorOrders },
              { label: 'Quote requests', detail: 'View requests and send quotes', icon: ClipboardList, action: onVendorRfqs },
              { label: 'Booking requests', detail: 'Manage service bookings', icon: CalendarDays, action: onVendorBookings },
            ].map((option, index, all) => <VendorOption key={option.label} {...option} last={index === all.length - 1} />)}
          </View>
          <View style={s.profileSectionHeader}><Text style={s.profileSectionTitle}>Your business</Text></View>
          <View style={s.optionGroup}>
            {[
              { label: 'My listings', detail: 'Manage products and services', icon: LayoutGrid, action: onVendorListings },
              { label: 'Supplier shop', detail: 'Switch to customer mode to browse', icon: Store, action: () => setSupplierPrompt(true) },
              { label: 'Availability', detail: 'Set hours and capacity', icon: CalendarClock, action: onVendorAvailability },
              { label: 'Service areas', detail: 'Choose where you work', icon: MapPin, action: onVendorAreas },
              { label: 'Business profile', detail: 'Edit your business details', icon: Store, action: () => onVendorAccount('profile') },
              { label: 'Vendor roles', detail: 'Manage your business roles', icon: BadgeCheck, action: () => onVendorAccount('roles') },
              { label: 'Verification', detail: 'Review your verification status', icon: ShieldCheck, action: onVendorVerification },
              { label: 'Account settings', detail: 'Sessions and account requests', icon: Settings, action: () => onCustomerExtra('settings') },
            ].map((option, index, all) => <VendorOption key={option.label} {...option} last={index === all.length - 1} />)}
          </View>
        </>}
        {!editing && <Pressable accessibilityRole="button" onPress={() => act(async () => { try { await request('/auth/logout', session.accessToken, 'POST', { refreshToken: session.refreshToken }) } finally { setSession(null) } })} style={s.profileSignOut}><LogOut size={18} color="#a34242"/><Text style={s.profileSignOutText}>Sign out</Text></Pressable>}
      </>}
    </>}
    {busy && (tab === 'Messages' && !data ? <LoadingSkeleton variant={thread ? 'chat' : 'messages'} label={thread ? 'Loading conversation' : 'Loading conversations'}/> : tab === 'Notifications' && !data ? <LoadingSkeleton variant="notifications" label="Loading notifications"/> : tab === 'Favorites' && !data ? <LoadingSkeleton variant="favorites" label="Loading saved businesses"/> : tab === 'Profile' && !data ? <LoadingSkeleton variant="profile" label="Loading profile"/> : tab === 'Activity' && !item ? <LoadingSkeleton label={`Loading ${group.toLowerCase()}`}/> : <ActivityIndicator color="#315f83"/>)}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text>{!!session && <><Button title="Try again" onPress={refresh}/>{error.includes("session has expired") && <Button title="Sign in again" onPress={() => setSession(null)}/>}</>}</View>}
  </View>
}
const chatStyles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, marginLeft: -8, zIndex: 10 }, backButton: { width: 32, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, backPressed: { opacity: 0.55 }, headerButton: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#eef5f9' }, menu: { position: 'absolute', right: 0, top: 52, width: 210, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#e1ebf2', paddingVertical: 5, elevation: 8, shadowColor: '#14284b', shadowOpacity: .15, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } }, menuItem: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }, menuText: { color: '#1d3a59', fontSize: 14, fontWeight: '600' }, menuDanger: { color: '#a34242' }, messages: { justifyContent: 'flex-end', paddingTop: 20, paddingBottom: 12 } })
const s = StyleSheet.create({conversationSearch:{minHeight:48,backgroundColor:'#fff',borderWidth:1,borderColor:'#dcebf3',borderRadius:14,flexDirection:'row',alignItems:'center',paddingHorizontal:14,gap:9},conversationSearchInput:{flex:1,color:'#1d3a59',fontSize:14,paddingVertical:10},optionGroup:{backgroundColor:'#fff',borderRadius:20,borderWidth:1,borderColor:'#e7eef4',overflow:'hidden'},optionRow:{minHeight:70,paddingHorizontal:15,paddingVertical:12,flexDirection:'row',alignItems:'center',gap:12},optionDivider:{borderBottomWidth:1,borderBottomColor:'#edf2f5'},optionPressed:{backgroundColor:'#f2f8fb'},optionIcon:{width:40,height:40,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:'#eaf3f8'},optionCopy:{flex:1,gap:3},optionTitle:{fontSize:14,fontWeight:'700',color:'#1d3a59'},optionDetail:{fontSize:12,lineHeight:17,color:'#758b9d'},messagesSection:{fontSize:10,fontWeight:'800',letterSpacing:1.1,color:'#8295a5',marginTop:6},messageEmpty:{backgroundColor:'#fff',borderRadius:22,padding:26,alignItems:'center',gap:12,borderWidth:1,borderColor:'#e5eef4',marginTop:6},messageEmptyIcon:{height:66,width:66,borderRadius:23,backgroundColor:'#eaf3f8',alignItems:'center',justifyContent:'center'},messageEmptyTitle:{fontSize:19,fontWeight:'800',color:'#1d3a59'},messageEmptyText:{fontSize:13,lineHeight:20,color:'#73899a',textAlign:'center'},messageExplore:{backgroundColor:'#315f83',borderRadius:13,paddingVertical:12,paddingHorizontal:22,marginTop:4},messageExploreText:{color:'#fff',fontWeight:'800'},conversationCard:{backgroundColor:'#fff',borderRadius:18,borderWidth:1,borderColor:'#e8eff4',padding:14,flexDirection:'row',alignItems:'center',gap:12},conversationAvatar:{height:48,width:48,borderRadius:16,backgroundColor:'#eaf3f8',alignItems:'center',justifyContent:'center'},conversationInitial:{fontSize:18,fontWeight:'800',color:'#315f83'},conversationContent:{flex:1,gap:5},conversationName:{fontSize:15,fontWeight:'800',color:'#1d3a59'},conversationMeta:{fontSize:12,color:'#8295a5'},threadHeader:{backgroundColor:'#fff',borderRadius:18,padding:13,flexDirection:'row',alignItems:'center',gap:12},threadPage:{flexGrow:1,paddingBottom:4},threadContent:{flexGrow:1,minHeight:150,gap:10,paddingVertical:10},threadEmpty:{color:'#8295a5',fontSize:13,textAlign:'center',padding:25},messageBubble:{maxWidth:'85%',paddingHorizontal:14,paddingVertical:10,borderRadius:16},messageMine:{alignSelf:'flex-end',backgroundColor:'#315f83',borderBottomRightRadius:5},messageTheirs:{alignSelf:'flex-start',backgroundColor:'#fff',borderWidth:1,borderColor:'#e8eff4',borderBottomLeftRadius:5},messageBody:{color:'#233f5a',fontSize:14,lineHeight:20},messageBodyMine:{color:'#fff'},messageFiltered:{color:'#73899a',fontSize:11,marginTop:5},composer:{backgroundColor:'#fff',borderRadius:18,borderWidth:1,borderColor:'#e1ebf2',padding:6,paddingLeft:14,flexDirection:'row',alignItems:'flex-end',gap:8},composerInput:{flex:1,minHeight:40,maxHeight:110,paddingVertical:10,color:'#1d3a59',fontSize:14},sendButton:{width:40,height:40,borderRadius:13,backgroundColor:'#315f83',alignItems:'center',justifyContent:'center'},sendDisabled:{opacity:.45},privacyNote:{color:'#8a9dab',fontSize:11,lineHeight:16,textAlign:'center'},profileHero:{alignItems:'center',backgroundColor:'#eaf3f8',borderRadius:22,paddingVertical:24,paddingHorizontal:18,gap:5},profileAvatar:{height:70,width:70,borderRadius:24,alignItems:'center',justifyContent:'center',backgroundColor:'#315f83',marginBottom:5},profileInitial:{color:'#fff',fontSize:28,fontWeight:'800'},profileName:{color:'#1d3a59',fontSize:21,fontWeight:'800'},profileSubtitle:{color:'#71869a',fontSize:13},profileSectionHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:10},profileSectionTitle:{fontWeight:'800',fontSize:16,color:'#1d3a59'},profileEdit:{flexDirection:'row',alignItems:'center',gap:6,padding:7},profileEditText:{color:'#315f83',fontWeight:'800',fontSize:13},profileCard:{backgroundColor:'#fff',borderRadius:20,padding:16,gap:10,borderWidth:1,borderColor:'#e7eef4'},profileRow:{flexDirection:'row',alignItems:'center',gap:12,paddingVertical:3},profileRowIcon:{height:42,width:42,alignItems:'center',justifyContent:'center',borderRadius:14,backgroundColor:'#edf5fa'},profileRowText:{flex:1,gap:4},profileLabel:{fontSize:10,fontWeight:'800',letterSpacing:.6,color:'#8a9aaa'},profileValue:{fontSize:14,fontWeight:'700',color:'#233f5a'},profileUnverified:{fontSize:11,color:'#9d6e28'},profileDivider:{height:1,backgroundColor:'#eff3f6'},profilePrimary:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center',marginTop:5},profilePrimaryText:{color:'#fff',fontWeight:'800'},profileCancel:{alignItems:'center',padding:8},profileSignOut:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,padding:15,marginTop:5,backgroundColor:'#fff',borderWidth:1,borderColor:'#f0e1e1',borderRadius:16},profileSignOutText:{color:'#a34242',fontWeight:'800'}, welcomeCard:{backgroundColor:'#fff',borderRadius:22,padding:26,marginTop:12,alignItems:'center',gap:14,borderWidth:1,borderColor:'#e5eef4'},welcomeIcon:{height:64,width:64,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:'#eaf3f8'},welcomeIconText:{fontSize:30,color:'#315f83'},welcomeTitle:{fontSize:20,fontWeight:'800',color:'#1d3a59',textAlign:'center'},welcomeDescription:{fontSize:14,lineHeight:21,textAlign:'center',color:'#647b8f'},welcomeButton:{backgroundColor:'#315f83',borderRadius:14,paddingVertical:14,paddingHorizontal:22,alignSelf:'stretch',alignItems:'center'},welcomeButtonText:{color:'#fff',fontWeight:'800'},welcomeExplore:{color:'#315f83',fontWeight:'700',padding:6}, page:{padding:16,gap:12},title:{fontSize:26,fontWeight:'800',color:'#14284b',marginBottom:8},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},muted:{fontSize:14,lineHeight:21,color:'#5e6c88'},card:{backgroundColor:'white',borderRadius:16,padding:16,gap:10},quote:{backgroundColor:'#f6f8fb',borderRadius:12,padding:12,gap:8},input:{backgroundColor:'white',borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b',minHeight:46},button:{backgroundColor:'#eaf3f8',borderRadius:10,padding:12,alignSelf:'flex-start'},buttonText:{color:'#315f83',fontWeight:'700'},activitySubtabs:{alignSelf:'center',flexDirection:'row',backgroundColor:'#e4edf3',borderRadius:22,padding:4,width:'100%',maxWidth:340,position:'relative'},activitySegmentIndicator:{position:'absolute',left:4,top:4,bottom:4,borderRadius:18,backgroundColor:'#315f83'},activitySubtab:{flex:1,paddingHorizontal:6,paddingVertical:9,alignItems:'center',justifyContent:'center'},activitySubtabText:{fontSize:12,fontWeight:'700',textAlign:'center',color:'#647b8c'},activitySubtabTextActive:{color:'#fff'},activityTabs:{flexDirection:'row',gap:8,paddingBottom:2},activityTab:{flex:1,minWidth:0,minHeight:42,paddingHorizontal:4,paddingVertical:6,borderRadius:12,backgroundColor:'#fff',borderWidth:1,borderColor:'#e5edf3',alignItems:'center',justifyContent:'center',gap:5},activityTabActive:{backgroundColor:'#e8f2f8',borderColor:'#b9d3e3'},activityTabIcon:{width:26,height:26,borderRadius:8,backgroundColor:'#eef5f8',alignItems:'center',justifyContent:'center'},activityTabIconActive:{backgroundColor:'#315f83'},activityTabText:{fontSize:12,lineHeight:16,fontWeight:'700',textAlign:'center',color:'#647b8c'},activityTabTextActive:{color:'#244e6c'},activityEmpty:{backgroundColor:'#fff',borderRadius:22,paddingVertical:32,paddingHorizontal:24,alignItems:'center',gap:10,borderWidth:1,borderColor:'#e6eef3',marginTop:4},activityEmptyIcon:{width:64,height:64,borderRadius:21,backgroundColor:'#eaf3f8',alignItems:'center',justifyContent:'center',marginBottom:5},activityEmptyTitle:{fontSize:19,fontWeight:'800',color:'#1d3a59',textAlign:'center'},activityEmptyText:{fontSize:13,lineHeight:20,color:'#73899a',textAlign:'center'},activityEmptyButton:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#315f83',borderRadius:13,paddingVertical:12,paddingHorizontal:17,marginTop:8},activityEmptyButtonText:{fontSize:13,fontWeight:'800',color:'#fff'},tabs:{gap:8,paddingBottom:4},pill:{padding:10,borderRadius:20,backgroundColor:'#fff'},selected:{backgroundColor:'#315f83'},selectedText:{color:'white',fontWeight:'700'},link:{color:'#315f83',fontWeight:'700'},error:{color:'#a32626',lineHeight:20} })

const supplierStyles = StyleSheet.create({overlay:{flex:1,backgroundColor:'rgba(15,32,48,0.52)',justifyContent:'center',padding:22},card:{width:'100%',maxWidth:420,alignSelf:'center',backgroundColor:'#fff',borderRadius:24,padding:22,gap:10},top:{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',marginBottom:5},icon:{width:54,height:54,borderRadius:18,alignItems:'center',justifyContent:'center',backgroundColor:'#eaf3f8'},close:{width:34,height:34,borderRadius:12,alignItems:'center',justifyContent:'center',backgroundColor:'#f3f7f9'},eyebrow:{fontSize:10,fontWeight:'800',letterSpacing:1.1,color:'#7892a3'},title:{fontSize:21,lineHeight:27,fontWeight:'800',color:'#14284b'},copy:{fontSize:14,lineHeight:21,color:'#647b8f'},info:{flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#f2f7fa',borderRadius:13,padding:12,marginVertical:5},infoText:{flex:1,fontSize:12,lineHeight:18,color:'#617e91'},primary:{minHeight:50,borderRadius:14,backgroundColor:'#315f83',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},primaryText:{color:'#fff',fontSize:14,fontWeight:'800'},cancel:{alignItems:'center',padding:10},cancelText:{color:'#647f91',fontWeight:'700',fontSize:13}})
