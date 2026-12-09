import React, { useState } from 'react'
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import X from 'lucide-react-native/icons/x'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function call(path, body, token) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  let response
  try { response = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }) } catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.message === 'string' ? data.message : 'Unable to complete this request. Please try again.')
  return data
}
async function saveProfile(token, values) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
  const currentResponse = await fetch(API + '/me/profile', { headers })
  if (!currentResponse.ok) throw new Error('Your account was created, but your profile could not be loaded. Please update it after signing in.')
  const current = await currentResponse.json()
  const patch = {}
  if (!current.displayName) patch.displayName = values.displayName
  if (!current.email) patch.email = values.email
  if (!Object.keys(patch).length) return
  const response = await fetch(API + '/me/profile', { method: 'PATCH', headers, body: JSON.stringify(patch) })
  if (!response.ok) throw new Error('Your account was created, but your profile details could not be saved. Please update your profile after signing in.')
}
export default function AuthModal({ visible, onClose, onSignedIn }) {
  const [mode, setMode] = useState('signup'), [role, setRole] = useState('customer'), [method, setMethod] = useState('phone')
  const [name, setName] = useState(''), [business, setBusiness] = useState(''), [email, setEmail] = useState(''), [phone, setPhone] = useState(''), [contact, setContact] = useState(''), [agree, setAgree] = useState(false)
  const [stage, setStage] = useState('form'), [challenge, setChallenge] = useState(''), [code, setCode] = useState(''), [session, setSession] = useState(null), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const close = () => { setStage('form'); setChallenge(''); setCode(''); setError(''); setSession(null); onClose() }
  const changeMode = next => { setMode(next); setStage('form'); setError(''); setCode('') }
  const run = async fn => { if (busy) return; setError(''); setBusy(true); try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) } }
  const start = () => run(async () => {
    const digits = (mode === 'signup' ? phone : contact).replace(/\D/g, '')
    const isEmail = mode === 'signin' && method === 'email'
    if (mode === 'signup') {
      if (name.trim().length < 3) throw new Error('Enter your full name.')
      if (role === 'vendor' && business.trim().length < 3) throw new Error('Enter your business name.')
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Enter a valid email address.')
      if (!agree) throw new Error('Please accept the Terms and Privacy Policy.')
    }
    if (isEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.trim())) throw new Error('Enter a valid email address.')
    if (!isEmail && digits.length !== 10) throw new Error('Enter a valid 10-digit mobile number.')
    const result = await call('/auth/otp/request', { channel: isEmail ? 'email' : 'phone', identifier: isEmail ? contact.trim().toLowerCase() : '+91' + digits, intent: mode === 'signup' ? 'register' : 'login', mode: role === 'vendor' ? 'VENDOR' : 'CUSTOMER' })
    setChallenge(result.challengeId); setCode(''); setStage('phone')
  })
  const verify = () => run(async () => {
    if (!/^\d{6}$/.test(code.trim())) throw new Error('Enter the 6-digit verification code.')
    if (stage === 'email') {
      await call('/auth/email-link/verify', { challengeId: challenge, code: code.trim() }, session.accessToken)
      const finished = session; close(); onSignedIn(finished); return
    }
    const result = await call('/auth/otp/verify', { challengeId: challenge, code: code.trim() })
    if (!result.accessToken) throw new Error('Sign in failed. Please try again.')
    if (mode === 'signin') { close(); onSignedIn(result); return }
    setSession(result)
    try {
      await saveProfile(result.accessToken, { displayName: name.trim(), email: email.trim() })
      const linked = await call('/auth/email-link/request', { channel: 'email', identifier: email.trim().toLowerCase() }, result.accessToken)
      setChallenge(linked.challengeId); setCode(''); setStage('email')
    } catch (e) { close(); onSignedIn(result); Alert.alert('Account created', e.message) }
  })
  const field = (label, value, setter, placeholder, options = {}) => <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={setter} placeholder={placeholder} placeholderTextColor="#99a5b8" style={s.input} {...options}/></View>
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={close}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.overlay}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.center}><View style={s.card}><Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={s.close}><X color="#0e1b2c" size={20}/></Pressable><Text style={s.brand}>V E N D O R<Text style={s.brandBlue}>V E R S E</Text></Text><Text style={s.title}>{stage !== 'form' ? 'Verify your account' : mode === 'signup' ? 'Get started with VendorVerse' : 'Welcome back'}</Text>
    {stage === 'form' ? <><View style={s.roles}>{['customer', 'vendor'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: role === value }} onPress={() => setRole(value)} style={[s.role, role === value && s.roleSelected]}><Text style={[s.roleText, role === value && s.roleSelectedText]}>{value === 'customer' ? 'Customer' : 'Vendor'}</Text></Pressable>)}</View>
    {mode === 'signup' ? <>{field('FULL NAME', name, setName, 'Your name', { autoCapitalize: 'words' })}{role === 'vendor' && <>{field('BUSINESS NAME', business, setBusiness, 'Registered business name')}<Text style={s.note}>Vendor setup is not yet available in the app; your business name will need to be entered during onboarding.</Text></>}{field('EMAIL', email, setEmail, 'you@company.com', { keyboardType: 'email-address', autoCapitalize: 'none' })}<Text style={s.label}>MOBILE PHONE</Text><View style={s.phone}><Text style={s.country}>India +91</Text><TextInput accessibilityLabel="Mobile phone" value={phone} onChangeText={setPhone} placeholder="98290 00001" placeholderTextColor="#99a5b8" keyboardType="phone-pad" maxLength={10} style={s.phoneInput}/></View><Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => setAgree(!agree)} style={s.consent}><View style={[s.check, agree && s.checked]}>{agree && <Text style={s.checkText}>✓</Text>}</View><Text style={s.consentText}>By proceeding, you agree to our <Text style={s.link}>Terms</Text> and <Text style={s.link}>Privacy Policy</Text>.</Text></Pressable></> : <><View style={s.methods}>{['email','phone'].map(value => <Pressable key={value} onPress={() => { setMethod(value); setContact('') }} style={[s.method, method === value && s.methodSelected]}><Text style={s.methodText}>{value === 'email' ? 'Email' : 'Phone'}</Text></Pressable>)}</View>{field(method === 'email' ? 'EMAIL' : 'MOBILE PHONE', contact, setContact, method === 'email' ? 'you@company.com' : '10-digit mobile number', { keyboardType: method === 'email' ? 'email-address' : 'phone-pad', autoCapitalize: 'none' })}</>}
    {!!error && <Text style={s.error}>{error}</Text>}<Pressable accessibilityRole="button" disabled={busy} onPress={start} style={s.primary}><Text style={s.primaryText}>{mode === 'signup' ? `Create ${role} account` : 'Continue with OTP'}</Text></Pressable><Pressable onPress={() => Alert.alert('Google sign-in', 'Google sign-in is not configured yet. Continue with a phone or email OTP.')} style={s.google}><Text style={s.googleG}>G</Text><Text style={s.googleText}>{mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'}</Text></Pressable><Text style={s.note}>{mode === 'signup' ? 'We’ll verify your phone and email with separate one-time codes.' : 'We’ll send a one-time code to verify your account.'}</Text><View style={s.footer}><Text style={s.note}>{mode === 'signup' ? 'Have an account? ' : 'New to VendorVerse? '}<Text onPress={() => changeMode(mode === 'signup' ? 'signin' : 'signup')} style={s.link}>{mode === 'signup' ? 'Sign in' : 'Get started'}</Text></Text></View></> : <><Text style={s.note}>{stage === 'email' ? 'Enter the code sent to your email address.' : 'Enter the verification code sent to your contact.'}</Text>{field('VERIFICATION CODE', code, setCode, '6-digit code', { keyboardType:'number-pad', maxLength:6 })}{!!error && <Text style={s.error}>{error}</Text>}<Pressable accessibilityRole="button" disabled={busy} onPress={verify} style={s.primary}><Text style={s.primaryText}>Verify and continue</Text></Pressable>{stage !== 'email' && <Pressable onPress={() => { setStage('form'); setCode(''); setError('') }}><Text style={s.back}>Use a different contact</Text></Pressable>}</>}{busy && <ActivityIndicator color="#315f83"/>}
  </View></ScrollView></KeyboardAvoidingView></Modal>
}
const s = StyleSheet.create({overlay:{flex:1,backgroundColor:'rgba(14,27,44,.56)'},center:{flexGrow:1,justifyContent:'center',padding:18},card:{backgroundColor:'#fff',borderRadius:22,padding:26,gap:10},close:{position:'absolute',right:22,top:22,zIndex:1},brand:{color:'#0e1b2c',fontSize:15,letterSpacing:1,fontFamily:Platform.OS === 'ios' ? 'Georgia' : 'serif',marginTop:2},brandBlue:{color:'#2865e8'},title:{fontFamily:Platform.OS === 'ios' ? 'Georgia' : 'serif',fontSize:25,color:'#0e1b2c',marginBottom:3},roles:{backgroundColor:'#dbeafe',borderRadius:28,flexDirection:'row',padding:4},role:{flex:1,alignItems:'center',paddingVertical:11,borderRadius:22},roleSelected:{backgroundColor:'#0e1b2c'},roleText:{fontSize:13,fontWeight:'700',color:'#566478'},roleSelectedText:{color:'#fff'},field:{gap:6},label:{color:'#53677e',fontSize:11,fontWeight:'700',letterSpacing:.6},input:{height:43,borderRadius:13,borderWidth:1,borderColor:'#cbdfff',paddingHorizontal:13,color:'#0e1b2c',fontSize:13},phone:{height:43,borderRadius:13,borderWidth:1,borderColor:'#cbdfff',flexDirection:'row',overflow:'hidden'},country:{paddingHorizontal:12,paddingTop:13,backgroundColor:'#dbeafe',color:'#0e1b2c',fontSize:12,fontWeight:'600'},phoneInput:{flex:1,paddingHorizontal:12,color:'#0e1b2c',fontSize:13},consent:{flexDirection:'row',alignItems:'center',gap:8},check:{width:17,height:17,borderWidth:1,borderColor:'#9da6b4',borderRadius:4,alignItems:'center',justifyContent:'center'},checked:{backgroundColor:'#315f83'},checkText:{color:'#fff',fontSize:12},consentText:{flex:1,color:'#53677e',fontSize:11,lineHeight:17},link:{color:'#2167e8',fontWeight:'700',textDecorationLine:'underline'},primary:{backgroundColor:'#0e1b2c',borderRadius:25,alignItems:'center',padding:13},primaryText:{color:'#fff',fontWeight:'800',fontSize:13},google:{borderWidth:1,borderColor:'#cbdfff',borderRadius:25,flexDirection:'row',justifyContent:'center',alignItems:'center',padding:10,gap:10},googleG:{fontSize:21,fontWeight:'800',color:'#4285f4'},googleText:{color:'#0e1b2c',fontSize:13},note:{color:'#596b81',textAlign:'center',fontSize:11,lineHeight:17},footer:{borderTopWidth:1,borderTopColor:'#d8e5f5',paddingTop:12},methods:{flexDirection:'row',gap:8},method:{flex:1,padding:9,alignItems:'center',backgroundColor:'#f4f7fa',borderRadius:10},methodSelected:{backgroundColor:'#dbeafe'},methodText:{color:'#315c80',fontWeight:'700'},error:{color:'#ad3030',fontSize:12},back:{textAlign:'center',color:'#2167e8',fontWeight:'700'}})
