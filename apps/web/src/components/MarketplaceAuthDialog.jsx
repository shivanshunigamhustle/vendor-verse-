import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { useNav } from '../nav.jsx'
import { useApp } from '../store.jsx'
import { authService, isEmail, isPhone, normalizePhone, roleForAccount } from '../services/authService.js'
import { Otp } from '../screens/auth.jsx'
import { HOME } from '../roles.js'

const CALLING_CODES = [
  ['+91', 'India'], ['+971', 'UAE'], ['+44', 'UK'], ['+1', 'USA'], ['+81', 'Japan'], ['+46', 'Sweden'],
]

const nationalDigits = (value) => String(value).replace(/\D/g, '').slice(0, 10)
const googleOnly = import.meta.env.VITE_GOOGLE_ONLY_SIGNIN === 'true'

function PhoneField({ countryCode, onCountryChange, value, onChange, autoFocus }) {
  return <div className="vv-market-auth-field"><label htmlFor="vv-auth-phone"><b>Mobile phone</b></label><div className="vv-market-auth-phone"><select aria-label="Country calling code" value={countryCode} onChange={(event) => onCountryChange(event.target.value)}>{CALLING_CODES.map(([code, country]) => <option key={code} value={code}>{code} {country}</option>)}</select><input id="vv-auth-phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} autoFocus={autoFocus} value={value} onChange={(event) => onChange(nationalDigits(event.target.value))} placeholder="10-digit mobile number" /></div></div>
}

/* Lets any screen open the marketplace sign-in / sign-up popup (hosted in WebHeader). */
export const OPEN_AUTH_EVENT = 'vv:open-auth'
/** `after` = { next, nextParams }: the screen to open once the person has signed in. */
export const openAuthDialog = (mode = 'signin', role = 'customer', after = {}) => window.dispatchEvent(new CustomEvent(OPEN_AUTH_EVENT, { detail: { mode, role, ...after } }))

export function MarketplaceAuthDialog({ mode, initialRole = 'customer', next, nextParams, onClose, onChangeMode }) {
  const nav = useNav()
  const { toast, setMe } = useApp()
  const dialogRef = useRef(null)
  const [loginMethod, setLoginMethod] = useState('phone')
  const [selectedRole, setSelectedRole] = useState(initialRole === 'vendor' ? 'vendor' : 'customer')
  const [countryCode, setCountryCode] = useState('+91')
  const [loginContact, setLoginContact] = useState('')
  const [form, setForm] = useState({ name: '', phone: '', email: '', biz: '' })
  const [error, setError] = useState('')
  const [otpParams, setOtpParams] = useState(null)
  const [googleBusy, setGoogleBusy] = useState(false)

  const handleGoogle = async (credential) => {
    if (googleBusy) return
    if (mode === 'signup' && selectedRole === 'vendor' && form.biz.trim().length < 3) { setError('Enter your business name.'); return }
    setGoogleBusy(true); setError('')
    const result = await authService.googleLogin(credential, mode === 'signup' ? 'register' : 'login')
    if (!result.ok) { setGoogleBusy(false); setError(result.message); return }
    const accountRole = roleForAccount(result.account)
    const privileged = accountRole === 'admin' || accountRole === 'agent'
    if (mode === 'signin' && !privileged && !result.account.availableModes?.includes(selectedRole.toUpperCase())) {
      await authService.endSession(); setGoogleBusy(false)
      setError(selectedRole === 'vendor' ? 'No vendor account exists for this sign-in.' : 'No customer account exists for this sign-in.'); return
    }
    if (mode === 'signin' && !privileged && result.account.currentMode !== selectedRole.toUpperCase()) {
      const switched = await authService.switchMode(selectedRole.toUpperCase())
      if (!switched.ok) { await authService.endSession(); setGoogleBusy(false); setError(switched.message); return }
    }
    if (mode === 'signup' && form.name.trim()) {
      const saved = await authService.saveProfile({ displayName: form.name.trim() })
      if (!saved.ok) toast('Your account was created, but your entered name could not be saved. Update it in your profile.')
    }
    const profile = await authService.getProfile()
    const role = mode === 'signup' ? selectedRole : roleForAccount({ ...result.account, currentMode: selectedRole.toUpperCase() })
    const name = profile.profile?.displayName || form.name.trim() || 'Customer'
    setMe({ role, loggedIn: true, guest: false, userId: result.account.userId, vendorId: role === 'vendor' && mode === 'signup' ? 'v-new' : 'v-me', name, ...(role === 'vendor' && mode === 'signup' ? { biz: form.biz.trim(), isNew: true } : {}) })
    toast(mode === 'signup' ? 'Account created successfully' : 'Signed in successfully')
    onClose()
    nav.reset(mode === 'signup' && role === 'vendor' ? 'v_register' : privileged ? HOME[role] : next || HOME[role], mode === 'signup' && role === 'vendor' ? { biz: form.biz.trim() } : privileged ? {} : nextParams || {})
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => { if (dialog?.open) dialog.close() }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    const viewport = window.visualViewport
    if (!dialog) return undefined
    let frame
    let timer
    const keepFocusedFieldVisible = () => {
      const field = document.activeElement
      if (!field || !dialog.contains(field) || !field.matches('input, select, textarea')) return
      const bounds = field.getBoundingClientRect()
      const container = dialog.getBoundingClientRect()
      if (bounds.bottom > container.bottom - 20) dialog.scrollTop += bounds.bottom - container.bottom + 20
      else if (bounds.top < container.top + 20) dialog.scrollTop -= container.top + 20 - bounds.top
    }
    const updateViewport = () => {
      if (viewport) {
        dialog.style.setProperty('--auth-viewport-top', `${viewport.offsetTop}px`)
        dialog.style.setProperty('--auth-viewport-height', `${viewport.height}px`)
      }
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(keepFocusedFieldVisible)
    }
    const onFocus = () => {
      updateViewport()
      clearTimeout(timer)
      timer = window.setTimeout(updateViewport, 350)
    }
    dialog.addEventListener('focusin', onFocus)
    viewport?.addEventListener('resize', updateViewport)
    viewport?.addEventListener('scroll', updateViewport)
    updateViewport()
    return () => {
      dialog.removeEventListener('focusin', onFocus)
      viewport?.removeEventListener('resize', updateViewport)
      viewport?.removeEventListener('scroll', updateViewport)
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [])

  const update = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((current) => ({ ...current, [key]: value }))
    setError('')
  }
  const submitLogin = (event) => {
    event.preventDefault()
    const phone = normalizePhone(loginContact)
    const valid = loginMethod === 'email' ? isEmail(loginContact) : isPhone(phone)
    if (!valid) { setError(loginMethod === 'email' ? 'Enter a valid email address.' : 'Enter a valid 10-digit mobile number.'); return }
    const contact = loginMethod === 'email' ? loginContact.trim() : `${countryCode} ${phone}`
    setOtpParams({ contact, role: selectedRole, method: loginMethod, next, nextParams })
  }
  const submitSignup = (event) => {
    event.preventDefault()
    const phone = normalizePhone(form.phone)
    if (form.name.trim().length < 3) { setError('Enter your full name.'); return }
    if (!isPhone(phone)) { setError('Enter a valid 10-digit mobile number.'); return }
    if (!isEmail(form.email)) { setError('Enter a valid email address.'); return }
    if (selectedRole === 'vendor' && form.biz.trim().length < 3) { setError('Enter your business name.'); return }
    setOtpParams({ contact: `${countryCode} ${phone}`, role: selectedRole, mode: 'register', name: form.name.trim(), email: form.email.trim(), biz: form.biz.trim() })
  }

  return <dialog ref={dialogRef} className={`vv-market-auth-dialog${otpParams ? ' vv-market-auth-dialog-otp' : ''}${!otpParams ? ' vv-market-auth-compact' : ''}`} aria-labelledby="vv-market-auth-title" onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    {otpParams ? <div className="vv-market-auth-otp-shell">
      <button className="vv-market-auth-close" type="button" aria-label="Close" onClick={onClose}><X size={19}/></button>
      <img className="vv-market-auth-logo" src="/vendorverse-logo.png" alt="VendorVerse" />
      <Otp params={otpParams} embedded onComplete={(screenId, params) => { onClose(); nav.reset(screenId, params) }} />
    </div> : <div className="vv-market-auth-card">
      <button className="vv-market-auth-close" type="button" aria-label="Close" onClick={onClose}><X size={19}/></button>
      <img className="vv-market-auth-logo" src="/vendorverse-logo.png" alt="VendorVerse" />
      <h2 id="vv-market-auth-title">{mode === 'signin' ? 'Welcome back' : 'Get started with VendorVerse'}</h2>

      {mode === 'signin' ? <form onSubmit={googleOnly ? (event) => event.preventDefault() : submitLogin}>
        <div className="vv-market-auth-roles" role="group" aria-label="Account type"><button type="button" aria-pressed={selectedRole === 'customer'} className={selectedRole === 'customer' ? 'is-active' : ''} onClick={() => { setSelectedRole('customer'); setError('') }}>Customer</button><button type="button" aria-pressed={selectedRole === 'vendor'} className={selectedRole === 'vendor' ? 'is-active' : ''} onClick={() => { setSelectedRole('vendor'); setError('') }}>Vendor</button></div>
        {!googleOnly && <><div className="vv-market-auth-switch" role="group" aria-label="Sign in method"><button type="button" aria-pressed={loginMethod === 'email'} className={loginMethod === 'email' ? 'is-active' : ''} onClick={() => { setLoginMethod('email'); setLoginContact(''); setError('') }}>Email</button><button type="button" aria-pressed={loginMethod === 'phone'} className={loginMethod === 'phone' ? 'is-active' : ''} onClick={() => { setLoginMethod('phone'); setLoginContact(''); setError('') }}>Phone</button></div>
        {loginMethod === 'email' ? <label className="vv-market-auth-field"><b>Email</b><input type="email" autoComplete="email" autoFocus value={loginContact} onChange={(event) => { setLoginContact(event.target.value); setError('') }} placeholder="you@company.com" /></label> : <PhoneField countryCode={countryCode} onCountryChange={(code) => { setCountryCode(code); setError('') }} value={loginContact} onChange={(value) => { setLoginContact(value); setError('') }} autoFocus />}
        <button className="vv-market-auth-submit" type="submit">Continue with OTP</button>
        <p className="vv-market-auth-note">We’ll send a one-time code to verify your account.</p>
        <div className="vv-market-auth-or" aria-hidden="true"><span>or</span></div></>}
        {error && <p className="vv-market-auth-error" role="alert">{error}</p>}
        <GoogleButton onCredential={handleGoogle} disabled={googleBusy} onError={setError} />
        <div className="vv-market-auth-links"><span>New to VendorVerse? <button type="button" onClick={() => onChangeMode('signup')}>Get started</button></span></div>
      </form> : <form onSubmit={googleOnly ? (event) => event.preventDefault() : submitSignup}>
        <div className="vv-market-auth-roles" role="group" aria-label="Account type"><button type="button" aria-pressed={selectedRole === 'customer'} className={selectedRole === 'customer' ? 'is-active' : ''} onClick={() => { setSelectedRole('customer'); setError('') }}>Customer</button><button type="button" aria-pressed={selectedRole === 'vendor'} className={selectedRole === 'vendor' ? 'is-active' : ''} onClick={() => { setSelectedRole('vendor'); setError('') }}>Vendor</button></div>
        {!googleOnly && <label className="vv-market-auth-field"><b>Full name</b><input autoComplete="name" autoFocus value={form.name} onChange={update('name')} placeholder="Your name" /></label>}
        {selectedRole === 'vendor' && <label className="vv-market-auth-field"><b>Business name</b><input autoComplete="organization" value={form.biz} onChange={update('biz')} placeholder="Registered business name" /></label>}
        {!googleOnly && <><label className="vv-market-auth-field"><b>Email</b><input type="email" autoComplete="email" value={form.email} onChange={update('email')} placeholder="you@company.com" /></label>
        <PhoneField countryCode={countryCode} onCountryChange={(code) => { setCountryCode(code); setError('') }} value={form.phone} onChange={(value) => { setForm((current) => ({ ...current, phone: value })); setError('') }} />
        </>}
        {error && <p className="vv-market-auth-error" role="alert">{error}</p>}
        {!googleOnly && <button className="vv-market-auth-submit" type="submit">Create {selectedRole} account</button>}
        <GoogleButton onCredential={handleGoogle} disabled={googleBusy} onError={setError} />
        <div className="vv-market-auth-links"><span>Have an account? <button type="button" onClick={() => onChangeMode('signin')}>Sign in</button></span></div>
      </form>}
    </div>}
  </dialog>
}

function GoogleButton({ onCredential, disabled, onError }) {
  const container = useRef(null)
  const callback = useRef(onCredential)
  callback.current = onCredential
  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID
    if (!clientId || !authService.isRemote) return
    let active = true
    const render = () => {
      if (!active || !container.current || !window.google?.accounts?.id) return
      window.google.accounts.id.initialize({ client_id: clientId, callback: (response) => callback.current(response.credential) })
      container.current.replaceChildren()
      window.google.accounts.id.renderButton(container.current, { theme: 'outline', size: 'large', width: 300 })
    }
    let script = document.querySelector('script[data-google-identity]')
    if (!script) {
      script = document.createElement('script'); script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.dataset.googleIdentity = 'true'; document.head.appendChild(script)
    }
    script.addEventListener('load', render)
    const failed = () => { if (active) onError('Could not load Google sign-in. Please try again.') }
    script.addEventListener('error', failed)
    render()
    return () => { active = false; script.removeEventListener('load', render); script.removeEventListener('error', failed) }
  }, [])
  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID || !authService.isRemote) return <p className="vv-market-auth-note">Google sign-in is unavailable until the API and Google client ID are configured.</p>
  return <div className="vv-market-auth-google-container" aria-busy={disabled} style={{ pointerEvents: disabled ? 'none' : undefined, opacity: disabled ? 0.6 : 1 }} ref={container} />
}
