import React, { useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { parsePaymentAmount } from '../../packages/shared/payment-amount.js'

const allowed = {
  booking: ['confirmed', 'in_progress', 'completed_awaiting', 'closed'],
  purchase_order: ['accepted', 'processing', 'shipped', 'delivered', 'completed'],
  contract: ['active', 'completed', 'closed'],
}

export default function PaymentRecords({ parentType, parentId, state, token, request, vendor = false }) {
  const [items, setItems] = useState([]), [loading, setLoading] = useState(true)
  const [error, setError] = useState(''), [version, setVersion] = useState(0), [saving, setSaving] = useState(false)
  const [mode, setMode] = useState('B')
  const [amount, setAmount] = useState(''), [currency, setCurrency] = useState(''), [status, setStatus] = useState(''), [reference, setReference] = useState('')
  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    const query = `?parentType=${encodeURIComponent(parentType)}&parentId=${encodeURIComponent(parentId)}`
    request('/payment-records' + query, token).then(data => { if (active) setItems(data.items || []) })
      .catch(e => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [parentId, parentType, token, version, request])
  const minor = parsePaymentAmount(amount)
  const valid = minor !== null && /^[A-Za-z]{3}$/.test(currency.trim()) && status.trim().length > 0 && status.trim().length <= 100 && reference.trim().length <= 200
  async function save() {
    if (!valid || saving) return
    setSaving(true); setError('')
    try {
      await request('/payment-records', token, 'POST', { parentType, parentId, mode, amountMinor: minor, currency: currency.trim().toUpperCase(), status: status.trim(), ...(reference.trim() ? { externalReference: reference.trim() } : {}) })
      setAmount(''); setStatus(''); setReference(''); setVersion(n => n + 1)
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  return <View style={s.section}>
    <Text style={s.heading}>Payment records</Text>
    <Text style={s.text}>Payments are handled directly between the parties. VendorVerse does not verify or collect the money.</Text>
    {loading ? <ActivityIndicator color="#315f83" /> : !error && !items.length ? <Text style={s.text}>No payment records yet.</Text> : null}
    {!!error && <View><Text style={s.error}>{error}</Text><Pressable accessibilityRole="button" onPress={() => setVersion(n => n + 1)}><Text style={s.link}>Retry</Text></Pressable></View>}
    {!loading && !error && items.map(item => <View key={item.id} style={s.record}><Text style={s.heading}>{item.mode === 'A' ? 'Direct payment' : 'Offline terms'} · {item.status}</Text><Text style={s.text}>{item.currency} {(Number(item.amountMinor) / 100).toFixed(2)}</Text>{!!item.externalReference && <Text style={s.text}>Reference: {item.externalReference}</Text>}<Text style={s.text}>Recorded {new Date(item.createdAt).toLocaleString()}</Text></View>)}
    {allowed[parentType]?.includes(state) && <View style={s.form}><Text style={s.heading}>Add an informational record</Text>{vendor && <Pressable accessibilityRole="radio" accessibilityState={{ checked: mode === 'A' }} onPress={() => setMode('A')}><Text style={s.link}>{mode === 'A' ? '●' : '○'} Mode A · direct payment receipt</Text></Pressable>}<Pressable accessibilityRole="radio" accessibilityState={{ checked: mode === 'B' }} onPress={() => setMode('B')}><Text style={s.link}>{mode === 'B' ? '●' : '○'} Mode B · offline terms</Text></Pressable><TextInput accessibilityLabel="Amount" placeholder="Amount" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} style={s.input}/><TextInput accessibilityLabel="Currency" placeholder="Currency (3 letters)" autoCapitalize="characters" maxLength={3} value={currency} onChangeText={setCurrency} style={s.input}/><TextInput accessibilityLabel="Status" placeholder="Status (informational)" maxLength={100} value={status} onChangeText={setStatus} style={s.input}/><TextInput accessibilityLabel="External reference" placeholder="External reference (optional)" maxLength={200} value={reference} onChangeText={setReference} style={s.input}/><Pressable accessibilityRole="button" accessibilityState={{ disabled: !valid || saving }} disabled={!valid || saving} onPress={save} style={[s.button, (!valid || saving) && s.disabled]}><Text style={s.link}>{saving ? 'Saving…' : 'Save record'}</Text></Pressable></View>}
  </View>
}

const s = StyleSheet.create({ section:{gap:10,marginTop:8},heading:{fontSize:16,fontWeight:'700',color:'#14284b'},text:{fontSize:14,lineHeight:21,color:'#5e6c88'},error:{color:'#a32626'},record:{backgroundColor:'#f6f8fb',borderRadius:12,padding:12,gap:5},form:{gap:8},input:{borderWidth:1,borderColor:'#dce3ec',borderRadius:10,padding:12,color:'#14284b',minHeight:46},button:{backgroundColor:'#eaf3f8',borderRadius:10,padding:12,alignSelf:'flex-start'},disabled:{opacity:0.5},link:{color:'#315f83',fontWeight:'700'} })
