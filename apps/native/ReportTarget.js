import React, { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
export default function ReportTarget({ targetType, targetId, targetLabel, session, onSignIn }) {
  const [reportOpen, setReportOpen] = useState(false), [reportReason, setReportReason] = useState(''), [reportDetails, setReportDetails] = useState(''), [reportError, setReportError] = useState(''), [reportSent, setReportSent] = useState(false), [reportBusy, setReportBusy] = useState(false)
  const reportInFlight = useRef(false)
  useEffect(() => { setReportOpen(false); setReportReason(''); setReportDetails(''); setReportError(''); setReportSent(false) }, [targetType, targetId])
  async function get(path, options) {
    if (!API) throw new Error('Set the marketplace API address to continue.')
    const response = await fetch(API + path, options)
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to submit the report. Please try again.')
    return data
  }
  async function submitReport() {
    if (!session || reportInFlight.current || !reportReason.trim()) return
    reportInFlight.current = true; setReportBusy(true); setReportError('')
    try {
      await get('/reports', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:`Bearer ${session.accessToken}` }, body:JSON.stringify({ targetType, targetId:targetId, reason:reportReason.trim(), ...(reportDetails.trim() ? { details:reportDetails.trim() } : {}) }) })
      setReportOpen(false); setReportSent(true); setReportReason(''); setReportDetails('')
    } catch (e) { setReportError(e.message) } finally { reportInFlight.current = false; setReportBusy(false) }
  }
  return <View style={s.card}><Text style={s.heading}>Report a concern</Text><Text style={s.text}>Reports are reviewed by support. A case appears after triage.</Text>{reportSent && <Text accessibilityRole="alert" style={s.text}>Report submitted. You can follow its progress in Support & cases.</Text>}{!reportOpen ? <Pressable accessibilityRole="button" onPress={() => { if (!session) { onSignIn(); return }; setReportSent(false); setReportError(''); setReportOpen(true) }}><Text style={s.link}>{`Report this ${targetLabel}`}</Text></Pressable> : <><TextInput accessibilityLabel="Reason for report" placeholder="Reason" value={reportReason} onChangeText={setReportReason} editable={!reportBusy} maxLength={200} style={s.reportInput}/><TextInput accessibilityLabel="Report details (optional)" placeholder="What happened? (optional)" value={reportDetails} onChangeText={setReportDetails} editable={!reportBusy} maxLength={4000} multiline style={s.reportInput}/>{!!reportError && <Text accessibilityRole="alert" style={s.error}>{reportError}</Text>}<Pressable accessibilityRole="button" accessibilityState={{disabled:reportBusy || !reportReason.trim()}} disabled={reportBusy || !reportReason.trim()} onPress={submitReport} style={[s.button, (reportBusy || !reportReason.trim()) && {opacity:.5}]}><Text style={s.buttonText}>{reportBusy ? 'Submitting…' : 'Submit report'}</Text></Pressable><Pressable accessibilityRole="button" disabled={reportBusy} onPress={() => { setReportOpen(false); setReportError('') }}><Text style={s.link}>Cancel</Text></Pressable></>}</View>
}
const s = StyleSheet.create({card:{backgroundColor:'#fff',borderRadius:16,padding:18,gap:9,borderWidth:1,borderColor:'#e7eef1'},heading:{fontSize:17,fontWeight:'800',color:'#1e394d'},text:{fontSize:13,lineHeight:20,color:'#718592'},reportInput:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b'},link:{color:'#315f83',fontSize:12,fontWeight:'700'},error:{color:'#a32626',fontSize:13},button:{minHeight:50,backgroundColor:'#315f83',borderRadius:12,alignItems:'center',justifyContent:'center'},buttonText:{color:'#fff',fontSize:14,fontWeight:'800'}})
