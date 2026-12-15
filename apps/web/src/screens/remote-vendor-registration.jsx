import { useRef, useState } from 'react'
import { Banner, Button, Card, Screen } from '../ui.jsx'
import { useApp } from '../store.jsx'
import { useNav } from '../nav.jsx'
import { authService } from '../services/authService.js'

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

export function RemoteVendorRegistration({ params = {}, embedded = false, onLock }) {
  const { me, setMe, setVendors } = useApp()
  const nav = useNav()
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [created, setCreated] = useState(null), [modeWarning, setModeWarning] = useState('')
  const key = useRef(newKey()), inFlight = useRef(false), submission = useRef(null)
  const roles = [params.businessType, ...(params.roleCodes || [])].filter(Boolean)
  const definitions = params.roleDefinitions || []
  const submit = async () => {
    if (inFlight.current || created) return
    if (!params.name?.trim() || !params.country || !roles.length) { setError('Return to the first step and complete your country, roles and business name.'); return }
    if (!submission.current) submission.current = { registrationCountry: params.country, businessType: roles[0], roleCodes: roles.slice(1), legalName: params.name.trim() }
    onLock?.(true)
    inFlight.current = true; setBusy(true); setError('')
    try {
      const result = await authService.createVendor(submission.current, key.current)
      if (!result.ok) {
        if (result.status >= 400 && result.status < 500 && result.status !== 409 && result.status !== 429) {
          submission.current = null
          key.current = newKey()
          onLock?.(false)
          setError(result.message || 'Could not create your profile. Check your details and try again.')
        } else setError(`${result.message || 'Could not create your profile.'} You can retry this request.`)
        return
      }
      const vendor = result.vendor
      if (!vendor?.id) { setError('The server did not return a vendor ID. Check your existing business profiles before trying again.'); return }
      setCreated(vendor)
      const selected = definitions.filter(role => roles.includes(role.code))
      const goods = selected.some(role => ['products', 'both'].includes(role.offerType))
      const record = { id: vendor.id, name: vendor.tradingName || vendor.legalName || params.name, vendorType: goods ? 'manufacturer_supplier' : 'service_provider', businessType: roles[0], roles: roles.map(code => ({ code, status: 'pending' })), country: vendor.registrationCountry || params.country, status: 'pending', docs: [], history: [] }
      setVendors(current => [record, ...current.filter(item => item.id !== vendor.id)])
      const switched = await authService.switchMode('VENDOR')
      if (!switched.ok) setModeWarning('Your business was created, but switching to vendor mode failed. You can retry from your account later.')
      setMe({ ...me, vendorId: vendor.id, vendorName: record.name, customerName: me.role === 'customer' ? me.name : me.customerName, hasVendorAccount: true })
    } catch { setError('Could not finish the request. Check your connection and retry; the same request key will be used.') }
    finally { inFlight.current = false; setBusy(false) }
  }
  const content = <>
    {error && <Banner tone="red">{error}</Banner>}{modeWarning && <Banner tone="amber">{modeWarning}</Banner>}
    {!created ? <>{!embedded && <><Card><p><strong>Country:</strong> {params.country}</p><p><strong>Business name:</strong> {params.name || 'Not provided'}</p><p><strong>Roles:</strong> {roles.map(code => definitions.find(role => role.code === code)?.label || code).join(', ') || 'None selected'}</p></Card><Banner tone="blue">Add coverage and profile details after creation. Submit verification separately.</Banner></>}<Button disabled={busy || !roles.length || !params.name?.trim() || !params.country} onClick={submit}>{busy ? 'Creating profile…' : 'Create business profile'}</Button></> : <><Banner tone="blue">Your business is registered. Roles are pending verification.</Banner><Card><p><strong>{created.tradingName || created.legalName}</strong></p></Card><div className="space-y-2"><Button full onClick={() => { if (!modeWarning) setMe({ ...me, role: 'vendor', buyerMode: false }); nav.reset(modeWarning ? 'c_dash' : 'v_dash') }}>Continue</Button></div></>}
  </>
  return embedded ? content : <Screen title={created ? 'Business profile created' : 'Review your business'}>{content}</Screen>
}
