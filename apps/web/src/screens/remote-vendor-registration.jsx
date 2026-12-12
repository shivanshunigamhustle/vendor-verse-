import { useRef, useState } from 'react'
import { Banner, Button, Card, Screen } from '../ui.jsx'
import { useApp } from '../store.jsx'
import { useNav } from '../nav.jsx'
import { authService } from '../services/authService.js'

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

export function RemoteVendorRegistration({ params = {} }) {
  const { me, setMe, setVendors } = useApp()
  const nav = useNav()
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [created, setCreated] = useState(null), [modeWarning, setModeWarning] = useState('')
  const key = useRef(newKey()), inFlight = useRef(false)
  const roles = [params.businessType, ...(params.roleCodes || [])].filter(Boolean)
  const definitions = params.roleDefinitions || []
  const submit = async () => {
    if (inFlight.current || created) return
    if (!params.name?.trim() || !params.country || !roles.length) { setError('Return to the first step and complete your country, roles and business name.'); return }
    inFlight.current = true; setBusy(true); setError('')
    try {
      const result = await authService.createVendor({ registrationCountry: params.country, businessType: roles[0], roleCodes: roles.slice(1), legalName: params.name.trim() }, key.current)
      if (!result.ok) { setError(`${result.message || 'Could not create your profile.'} You can retry this request.`); return }
      const vendor = result.vendor
      if (!vendor?.id) { setError('The server did not return a vendor ID. Check your existing business profiles before trying again.'); return }
      setCreated(vendor)
      const selected = definitions.filter(role => roles.includes(role.code))
      const goods = selected.some(role => ['products', 'both'].includes(role.offerType))
      const record = { id: vendor.id, name: vendor.tradingName || vendor.legalName || params.name, vendorType: goods ? 'manufacturer_supplier' : 'service_provider', businessType: roles[0], roles: roles.map(code => ({ code, status: 'pending' })), country: vendor.registrationCountry || params.country, status: 'pending', docs: [], history: [] }
      setVendors(current => [record, ...current.filter(item => item.id !== vendor.id)])
      const switched = await authService.switchMode('VENDOR')
      if (!switched.ok) setModeWarning('Your business was created, but switching to vendor mode failed. You can retry from your account later.')
      setMe({ ...me, role: 'vendor', loggedIn: true, guest: false, vendorId: vendor.id, vendorName: record.name, customerName: me.role === 'customer' ? me.name : me.customerName, hasVendorAccount: true, buyerMode: false })
    } catch { setError('Could not finish the request. Check your connection and retry; the same request key will be used.') }
    finally { inFlight.current = false; setBusy(false) }
  }
  return <Screen title={created ? 'Business profile created' : 'Review your business'} subtitle={created ? 'Complete the next steps when you are ready' : 'Check the details that will be saved'}>
    {error && <Banner tone="red">{error}</Banner>}{modeWarning && <Banner tone="amber">{modeWarning}</Banner>}
    {!created ? <><Card><p><strong>Country:</strong> {params.country === 'IN' ? 'India' : params.country || 'Not selected'}</p><p><strong>Business name:</strong> {params.name || 'Not provided'}</p><p><strong>Roles:</strong> {roles.map(code => definitions.find(role => role.code === code)?.label || code).join(', ') || 'None selected'}</p></Card><Banner tone="blue">Only these details are saved now. Add coverage and profile details after creation, and create listings for your products or services. Upload evidence and submit verification separately.</Banner><Button disabled={busy || !roles.length || !params.name?.trim() || !params.country} onClick={submit}>{busy ? 'Creating profile…' : 'Create vendor profile'}</Button></> : <><Banner tone="blue">Your business is registered. Roles are pending verification, and this does not submit evidence or publish a listing.</Banner><Card><p><strong>{created.tradingName || created.legalName}</strong></p><p>Choose the correct business if you have more than one.</p></Card><div className="space-y-2"><Button full variant="secondary" onClick={() => nav.reset('v_areas')}>Add service areas</Button><Button full variant="secondary" onClick={() => nav.reset('v_profile')}>Add business profile details</Button><Button full variant="secondary" onClick={() => nav.reset('v_listings')}>Manage listings</Button><Button full variant="secondary" onClick={() => nav.reset('v_verify')}>Open verification</Button><Button full onClick={() => nav.reset('v_dash')}>Go to vendor dashboard</Button></div></>}
  </Screen>
}
