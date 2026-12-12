import React, { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, UIManager, View } from 'react-native'
import X from 'lucide-react-native/icons/x'
import Check from 'lucide-react-native/icons/check'
import ShieldCheck from 'lucide-react-native/icons/shield-check'

const API = (process.env.EXPO_PUBLIC_API_BASE_URL || '').replace(/\/$/, '')
async function call(path, body, token) {
  if (!API) throw new Error('Set the marketplace API address to continue.')
  let response
  try { response = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }) } catch { throw new Error('Cannot reach the marketplace. Check your connection and try again.') }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : typeof data.message === 'string' ? data.message : 'Unable to complete this request. Please try again.')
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
  const scrollRef = useRef(null), focusedInput = useRef(null), scrollOffset = useRef(0), focusTimer = useRef(null)
  const revealFocusedInput = () => {
    if (!focusedInput.current || !scrollRef.current) return
    UIManager.measureInWindow(focusedInput.current, (x, y, width, height) => {
      scrollRef.current?.measureInWindow((scrollX, scrollY, scrollWidth, scrollHeight) => {
        const overflow = y + height + 20 - (scrollY + scrollHeight)
        if (overflow > 0) scrollRef.current?.scrollTo({ y: scrollOffset.current + overflow, animated: true })
        else if (y < scrollY + 12) scrollRef.current?.scrollTo({ y: Math.max(0, scrollOffset.current - (scrollY + 12 - y)), animated: true })
      })
    })
  }
  const scheduleReveal = () => { clearTimeout(focusTimer.current); focusTimer.current = setTimeout(revealFocusedInput, 250) }
  const onInputFocus = event => { focusedInput.current = event.nativeEvent.target; scheduleReveal() }
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', scheduleReveal)
    return () => { subscription.remove(); clearTimeout(focusTimer.current) }
  }, [])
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
  const finishSignIn = async credentials => {
    const requestedMode = role === 'vendor' ? 'VENDOR' : 'CUSTOMER'
    const context = await call('/me/mode', { mode: requestedMode }, credentials.accessToken)
    if (context.currentMode !== requestedMode) throw new Error('Could not activate the selected account mode. Please try again.')
    close(); onSignedIn(credentials)
  }
  const verify = () => run(async () => {
    if (stage === 'mode') { await finishSignIn(session); return }
    if (!/^\d{6}$/.test(code.trim())) throw new Error('Enter the 6-digit verification code.')
    if (stage === 'email') {
      await call('/auth/email-link/verify', { challengeId: challenge, code: code.trim() }, session.accessToken)
      const finished = session; const vendorName = role === 'vendor' ? business.trim() : ''; close(); onSignedIn(finished, vendorName); return
    }
    const result = await call('/auth/otp/verify', { challengeId: challenge, code: code.trim() })
    if (!result.accessToken) throw new Error('Sign in failed. Please try again.')
    if (mode === 'signin') { setSession(result); setStage('mode'); await finishSignIn(result); return }
    setSession(result)
    try {
      await saveProfile(result.accessToken, { displayName: name.trim(), email: email.trim() })
      const linked = await call('/auth/email-link/request', { channel: 'email', identifier: email.trim().toLowerCase() }, result.accessToken)
      setChallenge(linked.challengeId); setCode(''); setStage('email')
    } catch (e) { close(); onSignedIn(result); Alert.alert('Account created', e.message) }
  })
  const field = (label, value, setter, placeholder, options = {}) => <View style={s.field}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} value={value} onChangeText={value => { setter(value); setError('') }} placeholder={placeholder} placeholderTextColor="#9aa8b4" style={s.input} {...options} onFocus={onInputFocus}/></View>
  const destination = stage === 'email' ? email.trim() : mode === 'signup' ? `+91 ${phone}` : method === 'email' ? contact.trim() : `+91 ${contact}`
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.overlay}>
      <Pressable accessibilityLabel="Close sign in" accessibilityRole="button" onPress={close} style={s.backdrop}/>
      <View style={s.sheet}>
        <View style={s.handle}/>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={10} style={s.close}><X color="#526474" size={20}/></Pressable>
        <ScrollView ref={scrollRef} onLayout={scheduleReveal} onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.y }} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
          <View style={s.heading}>
            <View style={s.brand}><Image source={require('./assets/vendorverse-logo.png')} style={s.logo} resizeMode="contain"/><Text style={s.eyebrow}>VENDORVERSE</Text></View>
            <Text style={s.title}>{stage === 'mode' ? 'Finish signing in' : stage !== 'form' ? 'Check your code' : mode === 'signup' ? "Let's get started" : 'Welcome back'}</Text>
            <Text style={s.subtitle}>{stage === 'mode' ? 'Your code was verified. Continue to activate your selected account.' : stage !== 'form' ? `Enter the 6-digit code sent to ${destination}.` : mode === 'signup' ? 'Create an account to connect and do business.' : 'Sign in to pick up where you left off.'}</Text>
          </View>
          {stage === 'form' ? <>
            <Text style={s.label}>I'm joining as</Text>
            <View style={s.roles}>{['customer', 'vendor'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: role === value }} onPress={() => { setRole(value); setError('') }} style={[s.role, role === value && s.roleSelected]}><Text style={[s.roleText, role === value && s.roleSelectedText]}>{value === 'customer' ? 'Customer' : 'Vendor'}</Text><Text style={[s.roleHint, role === value && s.roleHintSelected]}>{value === 'customer' ? 'Find products & services' : 'Grow your business'}</Text></Pressable>)}</View>
            {mode === 'signup' ? <>
              {field('Full name', name, setName, 'Your name', { autoCapitalize: 'words', autoComplete: 'name' })}
              {role === 'vendor' && field('Business name', business, setBusiness, 'Registered business name', { autoCapitalize: 'words' })}
              {field('Email address', email, setEmail, 'you@company.com', { keyboardType: 'email-address', autoCapitalize: 'none', autoComplete: 'email' })}
              <View style={s.field}><Text style={s.label}>Mobile number</Text><View style={s.phone}><Text style={s.country}>+91</Text><TextInput accessibilityLabel="Mobile number" onFocus={onInputFocus} value={phone} onChangeText={value => { setPhone(value.replace(/\D/g, '')); setError('') }} placeholder="10-digit mobile number" placeholderTextColor="#9aa8b4" keyboardType="phone-pad" autoComplete="tel-national" maxLength={10} style={s.phoneInput}/></View></View>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: agree }} onPress={() => { setAgree(!agree); setError('') }} style={s.consent}><View style={[s.check, agree && s.checked]}>{agree && <Check size={15} color="#fff" strokeWidth={3}/>}</View><Text style={s.consentText}>I agree to the Terms and Privacy Policy.</Text></Pressable>
            </> : <>
              <View style={s.methods}>{['phone','email'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: method === value }} onPress={() => { setMethod(value); setContact(''); setError('') }} style={[s.method, method === value && s.methodSelected]}><Text style={[s.methodText, method === value && s.methodSelectedText]}>{value === 'email' ? 'Email' : 'Phone'}</Text></Pressable>)}</View>
              {field(method === 'email' ? 'Email address' : 'Mobile number', contact, setContact, method === 'email' ? 'you@company.com' : '10-digit mobile number', { keyboardType: method === 'email' ? 'email-address' : 'phone-pad', autoCapitalize: 'none', autoComplete: method === 'email' ? 'email' : 'tel-national', ...(method === 'phone' ? { maxLength: 10 } : {}) })}
            </>}
            {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={start} style={[s.primary, busy && s.disabled]}>{busy ? <ActivityIndicator color="#fff"/> : <Text style={s.primaryText}>{mode === 'signup' ? 'Create account' : 'Send verification code'}</Text>}</Pressable>
            <View style={s.security}><ShieldCheck size={16} color="#6d8ba2"/><Text style={s.securityText}>{mode === 'signup' ? "We'll verify your phone and email with separate codes." : "We'll send you a one-time verification code."}</Text></View>
            <View style={s.footer}><Text style={s.footerText}>{mode === 'signup' ? 'Already have an account? ' : 'New to VendorVerse? '}</Text><Pressable accessibilityRole="button" onPress={() => changeMode(mode === 'signup' ? 'signin' : 'signup')} hitSlop={8}><Text style={s.link}>{mode === 'signup' ? 'Sign in' : 'Create account'}</Text></Pressable></View>
          </> : <>
            {stage !== 'mode' && field('Verification code', code, setCode, '000000', { keyboardType:'number-pad', maxLength:6, autoComplete: 'one-time-code', textContentType: 'oneTimeCode' })}
            {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={verify} style={[s.primary, busy && s.disabled]}>{busy ? <ActivityIndicator color="#fff"/> : <Text style={s.primaryText}>{stage === 'mode' ? 'Try again' : 'Verify and continue'}</Text>}</Pressable>
            {stage === 'phone' && <Pressable accessibilityRole="button" onPress={() => { setStage('form'); setCode(''); setError('') }} style={s.back}><Text style={s.link}>Use a different contact</Text></Pressable>}
          </>}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>
}
const s = StyleSheet.create({
  overlay:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(12,28,38,0.55)'},backdrop:{flex:1},sheet:{backgroundColor:'#fff',borderTopLeftRadius:28,borderTopRightRadius:28,maxHeight:'92%',overflow:'hidden'},handle:{width:38,height:4,borderRadius:4,backgroundColor:'#d4e0e8',alignSelf:'center',marginTop:10},close:{position:'absolute',right:20,top:18,zIndex:1,width:36,height:36,borderRadius:18,backgroundColor:'#f1f6fa',alignItems:'center',justifyContent:'center'},content:{paddingHorizontal:24,paddingTop:20,paddingBottom:Platform.OS === 'ios' ? 38 : 26,gap:14},heading:{paddingRight:32,marginBottom:4,gap:6},brand:{flexDirection:'row',alignItems:'center',gap:8,marginBottom:4},logo:{width:36,height:36},eyebrow:{color:'#315f83',fontSize:11,fontWeight:'800',letterSpacing:1.5},title:{fontSize:27,fontWeight:'800',letterSpacing:-.6,color:'#14284b'},subtitle:{fontSize:14,lineHeight:21,color:'#617b90'},label:{color:'#294b66',fontSize:13,fontWeight:'700'},roles:{flexDirection:'row',gap:10},role:{flex:1,borderWidth:1,borderColor:'#dce7ee',borderRadius:14,padding:13,minHeight:68,justifyContent:'center',gap:4},roleSelected:{borderColor:'#315f83',backgroundColor:'#eaf3f8'},roleText:{fontSize:14,fontWeight:'700',color:'#405e74'},roleSelectedText:{color:'#315f83'},roleHint:{fontSize:11,color:'#8195a5'},roleHintSelected:{color:'#617f94'},field:{gap:7},input:{height:50,borderRadius:12,backgroundColor:'#f5f8fb',borderWidth:1,borderColor:'#e1ebf2',paddingHorizontal:14,color:'#14284b',fontSize:15},phone:{height:50,borderRadius:12,backgroundColor:'#f5f8fb',borderWidth:1,borderColor:'#e1ebf2',flexDirection:'row',alignItems:'center'},country:{paddingHorizontal:14,color:'#405e74',fontSize:14,fontWeight:'700',borderRightWidth:1,borderRightColor:'#dce7ee'},phoneInput:{flex:1,height:50,paddingHorizontal:14,color:'#14284b',fontSize:15},consent:{flexDirection:'row',alignItems:'center',gap:10,minHeight:36},check:{width:21,height:21,borderWidth:1.5,borderColor:'#9db2c1',borderRadius:6,alignItems:'center',justifyContent:'center'},checked:{backgroundColor:'#315f83',borderColor:'#315f83'},checkText:{color:'#fff',fontSize:14,fontWeight:'800'},consentText:{flex:1,color:'#617b90',fontSize:13,lineHeight:19},primary:{height:52,backgroundColor:'#315f83',borderRadius:14,alignItems:'center',justifyContent:'center',marginTop:2},disabled:{opacity:.65},primaryText:{color:'#fff',fontWeight:'800',fontSize:15},security:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:7},securityText:{flexShrink:1,color:'#73899a',fontSize:12,lineHeight:17,textAlign:'center'},footer:{borderTopWidth:1,borderTopColor:'#edf2f6',paddingTop:18,flexDirection:'row',justifyContent:'center',alignItems:'center'},footerText:{color:'#73899a',fontSize:13},link:{color:'#315f83',fontWeight:'800',fontSize:13},methods:{flexDirection:'row',backgroundColor:'#eef4f8',borderRadius:12,padding:4},method:{flex:1,minHeight:40,alignItems:'center',justifyContent:'center',borderRadius:9},methodSelected:{backgroundColor:'#fff',elevation:1},methodText:{color:'#71899a',fontWeight:'700',fontSize:13},methodSelectedText:{color:'#315f83'},error:{color:'#ad3030',fontSize:13,lineHeight:18},back:{alignItems:'center',padding:10}
})
