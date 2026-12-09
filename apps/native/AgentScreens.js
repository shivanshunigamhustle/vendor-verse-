import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { parseLocalTime } from './booking-time.cjs'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function request(path, token, method = 'GET', body) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  let response
  try { response = await fetch(API + path, { method, headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${token}` }, ...(body ? { body:JSON.stringify(body) } : {}) }) }
  catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(response.status === 401 ? 'Your session has expired. Please sign in again.' : typeof data.message === 'string' ? data.message : 'Unable to complete this request.')
  return data
}
const Button = ({ title, onPress, disabled = false }) => <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{ disabled }} onPress={onPress} style={[s.button, disabled && s.disabled]}><Text style={s.link}>{title}</Text></Pressable>
const Field = ({ label, ...props }) => <><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor="#8490a5" style={s.input} {...props}/></>
const format = value => value ? new Date(value).toLocaleString() : 'Not provided'

export default function AgentScreens({ session, onProfile }) {
  const [screen, setScreen] = useState('home'), [leadId, setLeadId] = useState(null), [data, setData] = useState(null)
  const [loading, setLoading] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0)
  const [contact, setContact] = useState(''), [business, setBusiness] = useState(''), [phone, setPhone] = useState(''), [email, setEmail] = useState('')
  const [status, setStatus] = useState(''), [type, setType] = useState('call'), [notes, setNotes] = useState(''), [followUp, setFollowUp] = useState('')
  const pending = useRef(false)
  const refresh = () => setVersion(v => v + 1)
  const go = (next, id) => { setError(''); setData(null); if (id !== undefined) setLeadId(id); setScreen(next) }
  useEffect(() => {
    const paths = screen === 'home' ? ['/agent/leads', '/agent/performance'] : ['leads', 'followups'].includes(screen) ? ['/agent/leads'] : screen === 'performance' ? ['/agent/performance'] : screen === 'detail' && leadId ? [`/agent/leads/${encodeURIComponent(leadId)}`] : []
    if (!paths.length) { setLoading(false); return }
    let active = true
    setLoading(true); setError('')
    Promise.all(paths.map(path => request(path, session.accessToken))).then(results => { if (active) setData(screen === 'home' ? { leads:results[0], performance:results[1] } : results[0]) }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [screen, leadId, session.accessToken, version])
  async function save(action) {
    if (pending.current) return
    pending.current = true; setBusy(true); setError('')
    try { await action() } catch (e) { setError(e.message) } finally { pending.current = false; setBusy(false) }
  }
  const create = () => save(async () => {
    if (!contact.trim()) throw new Error('Enter the contact name.')
    const lead = await request('/agent/leads', session.accessToken, 'POST', { prospectName:contact.trim(), ...(business.trim() ? { businessName:business.trim() } : {}), contactDetails:{ ...(phone.trim() ? { phone:phone.trim() } : {}), ...(email.trim() ? { email:email.trim() } : {}) } })
    setContact(''); setBusiness(''); setPhone(''); setEmail(''); go('detail', lead.id)
  })
  const update = () => save(async () => {
    if (!status.trim()) throw new Error('Enter a pipeline status.')
    await request(`/agent/leads/${encodeURIComponent(leadId)}`, session.accessToken, 'PATCH', { status:status.trim() }); setStatus(''); refresh()
  })
  const log = () => save(async () => {
    const date = followUp.trim() ? parseLocalTime(followUp) : null
    if (followUp.trim() && !date) throw new Error('Enter a valid follow-up time as YYYY-MM-DD HH:mm.')
    await request(`/agent/leads/${encodeURIComponent(leadId)}/activities`, session.accessToken, 'POST', { activityType:type, ...(notes.trim() ? { notes:notes.trim() } : {}), ...(date ? { followUpAt:date.toISOString() } : {}) })
    setNotes(''); setFollowUp(''); go('detail')
  })
  const list = items => items?.length ? items.map(lead => <Pressable key={lead.id} accessibilityRole="button" onPress={() => go('detail', lead.id)} style={s.card}><Text style={s.heading}>{lead.businessName || lead.prospectName}</Text><Text style={s.text}>{lead.prospectName} · {lead.status}</Text><Text style={s.link}>View lead ›</Text></Pressable>) : <View style={s.card}><Text style={s.text}>No assigned leads yet.</Text></View>
  const metrics = p => <View style={s.metrics}>{[['Leads', p.totalLeads], ['Converted', p.convertedLeads], ['Elapsed follow-ups', p.followUpActivitiesElapsed]].map(([label,value]) => <View style={s.metric} key={label}><Text style={s.text}>{label}</Text><Text style={s.metricValue}>{value}</Text></View>)}</View>
  const title = {home:'Sales agent',leads:'Assigned leads',new:'Add lead',detail:'Lead detail',activity:'Log activity',followups:'Follow-ups',performance:'Performance',onboarding:'Assisted onboarding',tasks:'Onboarding tasks',permissions:'Agent permissions'}[screen]
  return <View style={s.page}>{screen !== 'home' && <Button title="‹ Agent home" onPress={() => go('home')}/>}<Text style={s.title}>{title}</Text>
    {loading && <ActivityIndicator color="#315f83"/>}{!!error && <View style={s.card}><Text style={s.error}>{error}</Text>{!['new','activity'].includes(screen) && <Button title="Retry" onPress={refresh}/>}</View>}
    {screen === 'home' && data && <>{metrics(data.performance)}<Button title="Add prospective vendor" onPress={() => go('new')}/><Button title="View assigned leads" onPress={() => go('leads')}/><Button title="Follow-ups" onPress={() => go('followups')}/><Button title="Performance" onPress={() => go('performance')}/><Button title="Assisted onboarding" onPress={() => go('onboarding')}/><Button title="Onboarding tasks" onPress={() => go('tasks')}/><Button title="Agent permissions" onPress={() => go('permissions')}/><Button title="Profile" onPress={onProfile}/><Text style={s.heading}>Recent leads</Text>{list(data.leads.items?.slice(0,5))}</>}
    {['leads','followups'].includes(screen) && data && <><Text style={s.text}>{screen === 'followups' ? 'Open a lead to view and log follow-up activity.' : 'Prospective vendors assigned to you.'}</Text><Button title="Add lead" onPress={() => go('new')}/>{list(data.items)}</>}
    {screen === 'performance' && data && <>{metrics(data)}<View style={s.card}><Text style={s.text}>Commission amounts are unavailable while the commission model remains undecided.</Text></View></>}
    {screen === 'new' && <View style={s.card}><Field label="Contact name" value={contact} onChangeText={setContact} maxLength={200}/><Field label="Business name (optional)" value={business} onChangeText={setBusiness} maxLength={200}/><Field label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/><Field label="Email (optional)" value={email} onChangeText={setEmail} autoCapitalize="none"/><Button title={busy ? 'Saving…' : 'Save lead'} disabled={busy} onPress={create}/></View>}
    {screen === 'detail' && data && <><View style={s.card}><Text style={s.heading}>{data.businessName || data.prospectName}</Text><Text style={s.text}>Contact: {data.prospectName}</Text><Text style={s.text}>Status: {data.status}</Text>{Object.entries(data.contactDetails || {}).map(([key,value]) => <Text style={s.text} key={key}>{key}: {String(value)}</Text>)}</View><View style={s.card}><Field label="Update pipeline status" value={status} onChangeText={setStatus} maxLength={100}/><Button title={busy ? 'Saving…' : 'Save status'} disabled={busy} onPress={update}/><Button title="Log activity" onPress={() => go('activity')}/></View><Text style={s.heading}>Activity</Text>{data.activities?.length ? data.activities.map(item => <View key={item.id} style={s.card}><Text style={s.heading}>{item.activityType}</Text>{!!item.notes && <Text style={s.text}>{item.notes}</Text>}<Text style={s.text}>{format(item.createdAt)}{item.followUpAt ? ` · Follow up ${format(item.followUpAt)}` : ''}</Text></View>) : <Text style={s.text}>No activity yet.</Text>}</>}
    {screen === 'activity' && <View style={s.card}><Text style={s.label}>Activity type</Text><ScrollView horizontal contentContainerStyle={s.types}>{['call','message','visit','note'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected:type === value }} onPress={() => setType(value)} style={[s.pill,type === value && s.selected]}><Text style={type === value ? s.selectedText : s.link}>{value}</Text></Pressable>)}</ScrollView><Field label="Notes (optional)" multiline value={notes} onChangeText={setNotes} maxLength={2000}/><Field label="Follow-up (YYYY-MM-DD HH:mm, optional)" value={followUp} onChangeText={setFollowUp}/><Text style={s.text}>Follow-up time uses your device time zone.</Text><Button title={busy ? 'Saving…' : 'Save activity'} disabled={busy} onPress={log}/></View>}
    {['onboarding','tasks','permissions'].includes(screen) && <View style={s.card}><Text style={s.text}>Assisted onboarding and assigned onboarding tasks are not available in the live API yet. Vendor consent is required before acting on a vendor's behalf.</Text></View>}
  </View>
}
const s = StyleSheet.create({page:{padding:16,gap:12},title:{fontSize:26,fontWeight:'800',color:'#14284b'},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},label:{fontSize:14,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#5e6c88'},card:{backgroundColor:'#fff',borderRadius:16,padding:16,gap:10},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b',minHeight:46},button:{backgroundColor:'#eaf3f8',borderRadius:10,padding:12,alignSelf:'flex-start'},link:{color:'#315f83',fontWeight:'700'},disabled:{opacity:.5},metrics:{flexDirection:'row',gap:8},metric:{flex:1,backgroundColor:'#fff',borderRadius:14,padding:10,gap:4},metricValue:{fontSize:21,fontWeight:'800',color:'#14284b'},types:{gap:8},pill:{padding:10,borderRadius:20,backgroundColor:'#eaf3f8'},selected:{backgroundColor:'#315f83'},selectedText:{color:'#fff',fontWeight:'700'},error:{color:'#a32626'}})
