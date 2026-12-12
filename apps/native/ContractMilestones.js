import React, { useEffect, useRef, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

export default function ContractMilestones({ milestones, token, request, refresh }) {
  const [reports, setReports] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const [reason, setReason] = useState(''), [selected, setSelected] = useState(null), [revision, setRevision] = useState(0)
  const pending = useRef(false)
  useEffect(() => {
    let active = true
    request('/me/reports', token).then(result => { if (active) { setReports(result.items || []); setError('') } }).catch(e => { if (active) setError(e.message) })
    return () => { active = false }
  }, [token, revision])
  const run = async (path, body) => {
    if (pending.current) return
    pending.current = true; setBusy(true); setError('')
    try { await request(path, token, 'POST', body); setSelected(null); setReason(''); setRevision(n => n + 1); refresh() }
    catch (e) { setError(e.message) }
    finally { pending.current = false; setBusy(false) }
  }
  const button = (title, action, disabled = false) => <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy }} disabled={disabled || busy} onPress={action} style={[s.button, (disabled || busy) && s.disabled]}><Text style={s.buttonText}>{title}</Text></Pressable>
  const confirm = (title, message, action) => Alert.alert(title, message, [{ text: 'Cancel', style: 'cancel' }, { text: 'Continue', onPress: action }])
  return <View style={s.section}><Text style={s.heading}>Milestones</Text>{!!error && <><Text style={s.error}>{error}</Text>{button('Reload reports', () => setRevision(n => n + 1))}</>}{!milestones?.length && <Text style={s.text}>No milestones yet.</Text>}{milestones?.map(m => {
    const report = reports?.find(r => r.targetType === 'contract_milestone' && r.targetId === m.id)
    return <View key={m.id} style={s.item}><Text style={s.heading}>{m.title}</Text><Text style={s.text}>Status: {String(m.state).replace(/_/g, ' ')}</Text><Text style={s.text}>Due: {m.due_at ? new Date(m.due_at).toLocaleString() : 'Not provided'}</Text>{m.state === 'completed_awaiting' && <>{button('Confirm completion', () => confirm('Confirm completion?', 'Confirm that this milestone is complete.', () => run(`/milestones/${encodeURIComponent(m.id)}/actions`, { action: 'confirm' })))}{reports && !report && (selected === m.id ? <><TextInput accessibilityLabel="Reason for reporting milestone" placeholder="Describe the issue" value={reason} onChangeText={setReason} maxLength={200} multiline style={s.input}/>{button('Submit report', () => confirm('Submit report?', 'Support must open a case before you can link a dispute. Submitting a report does not pause the confirmation window.', () => run('/reports', { targetType: 'contract_milestone', targetId: m.id, reason: reason.trim() })), !reason.trim())}{button('Cancel', () => setSelected(null))}</> : button('Report an issue', () => { setReason(''); setSelected(m.id) }))}{report && !report.caseId && <Text style={s.text}>Report submitted. Support must open a case before you can link a dispute. The confirmation window is not paused.</Text>}{report?.caseId && <>{<Text style={s.text}>Support case ready. Link it to dispute this milestone.</Text>}{button('Dispute milestone', () => confirm('Dispute milestone?', 'This links the support case to the milestone.', () => run(`/milestones/${encodeURIComponent(m.id)}/actions`, { action: 'dispute', supportCaseId: report.caseId })))}</>}</>}{m.state === 'disputed' && <><Text style={s.text}>Support case: {m.support_case_id || 'Not provided'}</Text>{button('Close resolved dispute', () => confirm('Close resolved dispute?', 'The server checks that the linked support case is resolved.', () => run(`/milestones/${encodeURIComponent(m.id)}/actions`, { action: 'resolve' })))}</>}</View>
  })}</View>
}
const s = StyleSheet.create({ section: { gap: 10 }, item: { gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#e8eff4' }, heading: { fontSize: 16, fontWeight: '700', color: '#14284b' }, text: { color: '#344b61', lineHeight: 21 }, error: { color: '#a32626' }, input: { borderWidth: 1, borderColor: '#dce3ec', borderRadius: 10, padding: 12, color: '#14284b' }, button: { backgroundColor: '#315f83', padding: 12, borderRadius: 10, alignItems: 'center' }, buttonText: { color: '#fff', fontWeight: '700' }, disabled: { opacity: 0.5 } })
