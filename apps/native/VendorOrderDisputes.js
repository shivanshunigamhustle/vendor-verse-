import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

const OUTCOMES = [['replace', 'Replace'], ['credit_note', 'Credit note'], ['partial_refund', 'Partial refund'], ['close', 'Close']]
const Button = ({ title, onPress, disabled }) => <Pressable accessibilityRole="button" accessibilityState={{ disabled:!!disabled }} disabled={disabled} style={[s.button, disabled && s.disabled]} onPress={onPress}><Text style={s.buttonText}>{title}</Text></Pressable>
const canOpen = state => ['delivered', 'completed', 'delivery_exception'].includes(state)

export default function VendorOrderDisputes({ order, token, request, refreshOrder }) {
  const [cases, setCases] = useState([]), [reports, setReports] = useState([]), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [version, setVersion] = useState(0)
  const [reason, setReason] = useState(''), [details, setDetails] = useState(''), [selected, setSelected] = useState(''), [outcomes, setOutcomes] = useState({})
  const inFlight = useRef(false)
  useEffect(() => {
    let active = true
    setLoading(true); setError(''); setCases([]); setReports([])
    Promise.all([request('/me/cases', token), request('/me/reports', token)]).then(([caseData, reportData]) => {
      if (!active) return
      setCases((caseData.items || []).filter(item => item.transactionType === 'purchase_order' && item.transactionId === order.id))
      setReports((reportData.items || []).filter(item => item.targetType === 'purchase_order' && item.targetId === order.id))
    }).catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [order.id, token, version])
  const run = async (path, body, after) => {
    if (inFlight.current) return
    inFlight.current = true; setBusy(true); setError('')
    try {
      await request(path, token, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) })
      after()
    } catch (e) { setError(e.message) } finally { inFlight.current = false; setBusy(false) }
  }
  const submitReport = () => {
    if (!reason.trim()) { setError('Enter a reason for your report.'); return }
    run('/reports', { targetType:'purchase_order', targetId:order.id, reason:reason.trim(), ...(details.trim() ? { details:details.trim() } : {}) }, () => { setReason(''); setDetails(''); setVersion(n => n + 1); Alert.alert('Report submitted', 'Support will review your report before opening a case.') })
  }
  const linkCase = () => run(`/purchase-orders/${encodeURIComponent(order.id)}/disputes`, { supportCaseId:selected }, () => { setSelected(''); refreshOrder() })
  const resolve = (id, outcome) => run(`/purchase-order-disputes/${encodeURIComponent(id)}/resolve`, { outcome }, refreshOrder)
  const linked = new Set((order.disputes || []).map(item => item.supportCaseId).filter(Boolean))
  const available = cases.filter(item => !linked.has(item.id))
  return <View style={s.card}>
    <Text style={s.heading}>Order disputes</Text>
    <Text style={s.text}>Report an issue for support review. A support case must exist before it can be linked to an order dispute.</Text>
    {(order.disputes || []).map(item => <View key={item.id} style={s.section}>
      <Text style={s.heading}>Dispute {item.id.slice(0,8)}</Text>
      <Text style={s.text}>Support case: {item.supportCaseResolved ? 'Resolved' : 'Under review'}</Text>
      {item.outcome ? <Text style={s.text}>Recorded outcome: {OUTCOMES.find(([value]) => value === item.outcome)?.[1] || item.outcome}</Text> : item.supportCaseResolved ? <>
        <Text style={s.text}>Choose the outcome agreed with the buyer. Refunds are settled between the parties.</Text>
        {OUTCOMES.map(([value, title]) => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked:outcomes[item.id] === value, disabled:busy }} disabled={busy} onPress={() => setOutcomes(current => ({ ...current, [item.id]:value }))} style={[s.choice, outcomes[item.id] === value && s.selected]}><Text style={s.text}>{title}</Text></Pressable>)}
        <Button title="Record agreed outcome" disabled={busy || !outcomes[item.id]} onPress={() => Alert.alert('Record this outcome?', 'Confirm that the buyer has agreed. The platform will not move funds.', [{ text:'Go back', style:'cancel' }, { text:'Record outcome', onPress:() => resolve(item.id, outcomes[item.id]) }])}/>
      </> : <Text style={s.text}>An outcome can be recorded after support resolves the case.</Text>}
    </View>)}
    {loading && <ActivityIndicator color="#315f83"/>}
    {!!error && <><Text style={s.error}>{error}</Text><Button title="Retry loading cases" disabled={busy} onPress={() => setVersion(n => n + 1)}/></>}
    {!loading && !error && <>
      {reports.filter(item => !item.caseId).map(item => <Text key={item.id} style={s.text}>Report awaiting support review: {item.reason}</Text>)}
      {canOpen(order.state) && <>
        <Text style={s.heading}>Link a support case</Text>
        {available.length ? available.map(item => <Pressable key={item.id} accessibilityRole="radio" accessibilityState={{ checked:selected === item.id, disabled:busy }} disabled={busy} style={[s.choice, selected === item.id && s.selected]} onPress={() => setSelected(item.id)}><Text style={s.text}>{item.subject} - {item.state}</Text></Pressable>) : <Text style={s.text}>No unlinked cases found for this order.</Text>}
        {!!available.length && <Button title="Link selected case" disabled={busy || !selected} onPress={() => Alert.alert('Link this case?', 'This will open an order dispute linked to the selected support case.', [{ text:'Cancel', style:'cancel' }, { text:'Link case', onPress:linkCase }])}/>}
      </>}
      {!canOpen(order.state) && <Text style={s.text}>A case can be linked to a dispute after delivery or a delivery exception.</Text>}
      <Text style={s.heading}>Report an issue</Text>
      <TextInput accessibilityLabel="Report reason" placeholder="Reason for report" value={reason} onChangeText={setReason} editable={!busy} maxLength={200} style={s.input}/>
      <TextInput accessibilityLabel="Report details" placeholder="Details (optional)" value={details} onChangeText={setDetails} editable={!busy} maxLength={4000} multiline style={s.input}/>
      <Button title="Submit report" disabled={busy} onPress={submitReport}/>
      <Text style={s.text}>Showing your latest 100 cases and reports.</Text>
    </>}
  </View>
}
const s = StyleSheet.create({ card:{backgroundColor:'#fff',padding:16,borderRadius:16,gap:10}, section:{gap:9,borderTopWidth:1,borderTopColor:'#dce3ec',paddingTop:12}, heading:{fontSize:16,fontWeight:'700',color:'#14284b'}, text:{fontSize:14,lineHeight:21,color:'#344b61'}, error:{color:'#a32626',lineHeight:20}, input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'}, choice:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12}, selected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'}, button:{backgroundColor:'#315f83',borderRadius:12,padding:13,alignItems:'center'}, buttonText:{color:'#fff',fontWeight:'800'}, disabled:{opacity:.5} })
