import { useEffect, useState } from 'react'
import { Store, Factory, Wrench, Star, Trophy, ShieldCheck, FileText, Wallet, Target, Receipt, RefreshCw, Landmark, CreditCard, Globe, WifiOff, SearchX, ChevronRight, ChevronDown, Check, ArrowRight, CheckCircle2, HardHat, Package, Truck } from 'lucide-react'
import { Badge, Banner, Button, Card, Checkbox, Chips, EmptyState, Group, HBar, Input, ListRow, Section, Select, Stars, StatusBadge, Toggle, fmt, cx } from '../ui.jsx'
import { useApp } from '../store.jsx'
import { useNav } from '../nav.jsx'
import { VENDOR_ROLES } from '../vendorRoles.js'
import { P2Badge, Page, Facts, Checklist, SampleBadge } from './blocks.jsx'
import { AppealQueue } from './p1-depth.jsx'
import { computePublicationGates } from '../services/publicationGates.js'
import { TRUST_LEVELS as TRUST_LEVELS_SVC, levelBadges } from '../services/verification.js'
import { authService } from '../services/authService.js'
import { RemoteAdminConfig } from './remote-admin.jsx'
import { RemoteMyReviews, RemoteTrustUnavailable } from './remote-trust.jsx'
import { CustomerDashboardContent } from './customer-dashboard.jsx'
import { RemoteVendorRegistration } from './remote-vendor-registration.jsx'

/* ============ vendor onboarding by type (F-VND-01, F-VND-02) ============ */
const COUNTRY_CODE = { India: 'IN' }
export function RegisterType(props) {
  return authService.isRemote ? <NativeAlignedVendorSetup {...props} /> : <DemoRegisterType {...props} />
}

function NativeAlignedVendorSetup({ params = {} }) {
  const [country, setCountry] = useState('')
  const [countryOpen, setCountryOpen] = useState(false)
  const [name, setName] = useState(params.biz || '')
  const [chosen, setChosen] = useState([])
  const [data, setData] = useState({ loading: true, countries: [], roles: [], error: '' })
  const [version, setVersion] = useState(0)
  const [locked, setLocked] = useState(false)
  useEffect(() => {
    let active = true
    setData({ loading: true, countries: [], roles: [], error: '' })
    Promise.all([authService.listCountries(), authService.listVendorRoleCatalogue()]).then(([countries, roles]) => {
      if (!active) return
      if (!countries.ok || !roles.ok) {
        setData({ loading: false, countries: [], roles: [], error: countries.message || roles.message || 'Could not load vendor setup.' })
        return
      }
      setData({ loading: false, countries: countries.countries || [], roles: roles.roles || [], error: '' })
    }).catch(() => { if (active) setData({ loading: false, countries: [], roles: [], error: 'Could not load vendor setup.' }) })
    return () => { active = false }
  }, [version])
  const toggleRole = (code) => setChosen(current => current.includes(code) ? current.filter(item => item !== code) : current.length < 21 ? [...current, code] : current)
  return <Page title="Vendor setup" headerless>
    <div className="vv-vendor-type vv-native-vendor-setup">
      <div className="vv-vendor-type-intro"><h1>Vendor setup</h1><p>Create a business profile to offer services or sell goods on VendorVerse.</p></div>
      {data.loading && <p role="status">Loading vendor setup…</p>}
      {data.error && <Banner tone="red">{data.error} <Button size="sm" onClick={() => setVersion(value => value + 1)}>Retry</Button></Banner>}
      {!data.loading && !data.error && <>
        <section className="vv-vendor-type-panel">
          <div className="vv-vendor-type-panel-head"><h2>1. Registration country</h2><p>Choose the country where your business is registered.</p></div>
          <div className={cx('vv-vendor-country', country && 'is-selected', countryOpen && 'is-open')}>
            <button type="button" className="vv-vendor-country-trigger" disabled={locked || !data.countries.length} aria-label={`Registration country, ${data.countries.find(item => item.code === country)?.name || 'select country'}`} aria-expanded={countryOpen} onClick={() => setCountryOpen(open => !open)}><span>{data.countries.find(item => item.code === country)?.name || 'Select country'}</span><ChevronDown size={19} /></button>
            {countryOpen && <div className="vv-vendor-country-options" role="group" aria-label="Choose registration country">{data.countries.map(item => <button type="button" key={item.code} className={cx('vv-vendor-country-option', country === item.code && 'is-selected')} aria-pressed={country === item.code} onClick={() => { setCountry(item.code); setCountryOpen(false) }}><span>{item.name}</span>{country === item.code && <Check size={18} />}</button>)}</div>}
          </div>
          {!data.countries.length && <p>No countries are available.</p>}
        </section>
        {country && <section className="vv-vendor-type-panel">
          <div className="vv-vendor-type-panel-head"><h2>2. Business details</h2></div>
          <Input label="Legal business name" placeholder="Legal business name" value={name} onChange={event => setName(event.target.value)} maxLength={200} disabled={locked} required />
          <fieldset className="vv-vendor-type-options"><legend>Select your vendor roles</legend><p className="vv-vendor-type-option-hint">Choose up to 21 roles. The first selected role is your primary role. Each role starts pending review.</p>
            <div className="vv-native-vendor-roles">{data.roles.map(role => <label className={cx('vv-native-vendor-role', chosen.includes(role.code) && 'is-selected')} key={role.code}>
              <input type="checkbox" checked={chosen.includes(role.code)} disabled={locked || (chosen.length >= 21 && !chosen.includes(role.code))} onChange={() => toggleRole(role.code)} />
              <span><strong>{role.label}</strong>{chosen[0] === role.code && <span className="vv-native-vendor-primary">Primary</span>}{!!role.requiredDocuments?.length && <small>Documents: {role.requiredDocuments.join(', ')}</small>}</span>
            </label>)}</div>
            {!data.roles.length && <p>No vendor roles are available.</p>}
          </fieldset>
          <p className="vv-vendor-type-option-hint">Verification evidence will need to be completed separately.</p>
          <RemoteVendorRegistration embedded onLock={setLocked} params={{ country, name, businessType: chosen[0], roleCodes: chosen.slice(1), roleDefinitions: data.roles }} />
        </section>}
      </>}
    </div>
  </Page>
}

function DemoRegisterType({ params = {} }) {
  const nav = useNav()
  const [country, setCountry] = useState('India')
  const [roles, setRoles] = useState([])
  const [catalogue, setCatalogue] = useState({ loading: authService.isRemote, items: [], error: '' })
  const [catalogueVersion, setCatalogueVersion] = useState(0)
  useEffect(() => {
    if (!authService.isRemote) return
    let active = true
    setCatalogue({ loading: true, items: [], error: '' })
    authService.listVendorRoleCatalogue().then(result => { if (active) setCatalogue(result.ok ? { loading: false, items: result.roles || [], error: '' } : { loading: false, items: [], error: result.message || 'Could not load vendor roles.' }) }).catch(() => { if (active) setCatalogue({ loading: false, items: [], error: 'Could not load vendor roles.' }) })
    return () => { active = false }
  }, [catalogueVersion])
  const roleIcons = { SERVICE_PROVIDER: Wrench, CONTRACTOR: HardHat, MANUFACTURER: Factory, SUPPLIER: Package, WHOLESALER: Store, DISTRIBUTOR: Truck }
  const paths = authService.isRemote ? catalogue.items.map(role => ({ id: role.code, icon: roleIcons[role.code] || Store, title: role.label, description: role.description || '', offer: role.offerType })) : Object.entries(VENDOR_ROLES).map(([id, role]) => ({ id, icon: roleIcons[id] || Store, title: role.label, description: role.hint, offer: role.offer }))
  const continueRegistration = () => {
    if (!roles.length) return
    const hasProducts = roles.some((role) => ['products', 'both'].includes(paths.find(path => path.id === role)?.offer))
    nav.go(hasProducts ? 'v_register_mfr' : 'v_register_svc', { name: params.biz, country: COUNTRY_CODE[country], roles, roleDefinitions: authService.isRemote ? catalogue.items : undefined })
  }
  const toggleRole = (id) => setRoles((current) => current.includes(id) ? current.filter((role) => role !== id) : [...current, id])
  return <Page title="Become a vendor" subtitle="Tell us who you are" headerless footer={<div className="vv-vendor-type-footer"><p aria-live="polite">{roles.length ? `${roles.length} vendor role${roles.length === 1 ? '' : 's'} selected` : 'Select one or more vendor roles'}</p><Button disabled={!roles.length || catalogue.loading || !!catalogue.error} onClick={continueRegistration}>Continue <ArrowRight size={17} /></Button></div>}>
    <div className="vv-vendor-type">
      <div className="vv-vendor-type-intro">
        <h1>Become a vendor</h1>
        <p>Set up your vendor profile to offer services or sell goods on VendorVerse.</p>
      </div>
      <section className="vv-vendor-type-panel">
        <div className="vv-vendor-type-panel-head"><h2>Vendor profile setup</h2><p>Select every role that applies to your business.</p></div>
        <Select label="Which country is your business in?" value={country} onChange={(e) => setCountry(e.target.value)} options={['India']} hint="Verification requirements vary by country. India is available now; other countries are coming in Phase 2." />
        {catalogue.loading && <p>Loading vendor roles?</p>}
        {catalogue.error && <Banner tone="red">{catalogue.error} <Button size="sm" onClick={() => setCatalogueVersion(n => n + 1)}>Retry</Button></Banner>}
        {!catalogue.loading && !catalogue.error && authService.isRemote && !paths.length && <Banner tone="amber">No vendor roles are currently available.</Banner>}
        <fieldset className="vv-vendor-type-options">
          <legend>What does your business offer?</legend>
          <p className="vv-vendor-type-option-hint">You can select more than one role. Each role is reviewed during verification.</p>
          <div className="vv-vendor-type-grid">
            {paths.map((path) => {
              const Icon = path.icon
              const selected = roles.includes(path.id)
              return <button key={path.id} type="button" className={cx('vv-vendor-type-card', selected && 'is-selected')} aria-pressed={selected} onClick={() => toggleRole(path.id)}>
                <span className="vv-vendor-type-icon"><Icon size={25} /></span>
                <span className="vv-vendor-type-copy"><b>{path.title}</b><span>{path.description}</span></span>
                <span className="vv-vendor-type-choice" aria-hidden="true">{selected ? <CheckCircle2 size={21} /> : <ChevronRight size={21} />}</span>
              </button>
            })}
          </div>
        </fieldset>
      </section>
    </div>
  </Page>
}

/* The role a path starts with. Every vendor role comes from the shared registry (D-023, D-024); a vendor can hold several. */
const DEFAULT_ROLE = { svc: 'SERVICE_PROVIDER', mfr: 'MANUFACTURER' }
const IND_CAT = { 'Home & facilities': 'home', Construction: 'build', Events: 'event', 'Professional services': 'staff', 'Wholesale and distribution': 'elec' }
function TypedRegister({ kind, params = {} }) {
  const nav = useNav()
  const { toast } = useApp()
  const svc = kind === 'svc'
  const [f, setF] = useState({ name: params.name || '', roles: params.roles?.length ? params.roles : [DEFAULT_ROLE[kind]], cat: svc ? 'Home & facilities' : 'Wholesale and distribution', area: 'Jaipur', moq: '' })
  const next = () => {
    if (!f.name.trim()) return toast('Enter your business name', 'warn')
    if (!f.roles.length) return toast('Choose at least one vendor role', 'warn')
    const goods = f.roles.some((r) => ['products', 'both'].includes(params.roleDefinitions?.find(role => role.code === r)?.offerType || VENDOR_ROLES[r]?.offer))
    nav.go('v_register', { name: f.name, cat: IND_CAT[f.cat], vendorType: goods ? 'manufacturer_supplier' : 'service_provider', country: params.country || 'IN', businessType: f.roles[0], roleCodes: f.roles.slice(1), roleDefinitions: params.roleDefinitions })
  }
  return <Page title="Vendor details" subtitle="Business details" footer={<Button full onClick={next}>{authService.isRemote ? 'Review business details' : 'Continue to verification'}</Button>}>
    <Input label="Business name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
    {authService.isRemote ? <Banner tone="blue">Your selected roles will be saved with your business. Coverage, profile details, listings and verification are completed after profile creation.</Banner> : <><div><p className="mb-2 text-[13px] font-semibold text-ink-700">Your vendor roles</p><Chips multi value={f.roles} onChange={(roles) => setF({ ...f, roles })} options={Object.entries(VENDOR_ROLES).map(([id, r]) => ({ id, label: r.label }))} /><p className="mt-1.5 text-xs text-ink-500">Pick every role that applies. A role is shown publicly only after it is verified.</p></div>
    <Select label="Industry" value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} options={['Home & facilities', 'Construction', 'Events', 'Professional services', 'Wholesale and distribution']} />
    <Input label={svc ? 'Service areas' : 'Delivery regions'} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} hint={svc ? 'Cities and radius you serve' : 'Where you can ship'} />
    {!svc && <Input label="Minimum order quantity" value={f.moq} onChange={(e) => setF({ ...f, moq: e.target.value })} />}
    {svc && <Banner tone="blue">Bookings need an availability calendar. You set it after verification.</Banner>}</>}
  </Page>
}
export const RegisterSvc = (p) => <TypedRegister kind="svc" {...p} />
export const RegisterMfr = (p) => <TypedRegister kind="mfr" {...p} />

/* ============ F-VND-05 publication gates (computed live) ============ */
export function ListingGate() {
  const { me, vendor, listings } = useApp()
  const v = vendor(me.vendorId) || {}
  const mine = listings.filter((l) => l.vendorId === v.id)
  const { gates: liveGates, met: ok } = computePublicationGates({ me, vendor: v, listings })
  const gates = liveGates.map((g) => [g.label, g.ok, g.hint])
  return <Page title="Publication checklist" subtitle={`${ok} of 6 gates met`}>
    <Banner tone={ok === 6 ? 'green' : 'amber'} title={ok === 6 ? 'You can publish' : 'Some gates are open'}>These are computed live each time. They are never stored, so they always reflect today.</Banner>
    <Checklist items={gates} />
  </Page>
}

/* ============ F-VND-08 / F-GEO-06 service areas and availability ============ */
export function ServiceAreas() {
  const { vendor, me, patchVendor, toast } = useApp()
  const v = vendor(me.vendorId)
  const [areas, setAreas] = useState(v?.areas || ['Jaipur'])
  const [f, setF] = useState({ add: '', radius: '15', remote: false })
  return <Page title="Service areas" subtitle="Cities, states, countries, radius, remote" scrollClass="vv-account-clean" footer={<Button full onClick={() => { patchVendor(v.id, { areas }); toast('Coverage saved') }}>Save coverage</Button>}>
    <div className="vv-account-intro"><div><span>YOUR COVERAGE</span><h2>Show customers where you work</h2><p>Add the locations or remote services your business covers.</p></div><strong>{areas.length}<small>service areas</small></strong></div>
    <Section title="Coverage details"><Card className="space-y-3">
      <div className="flex flex-wrap gap-2">{areas.map((a) => <button key={a} onClick={() => setAreas(areas.filter((x) => x !== a))} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-800">{a} ✕</button>)}</div>
      <div className="flex gap-2"><Input label="Add city, state or country" value={f.add} onChange={(e) => setF({ ...f, add: e.target.value })} /><Button className="mt-6" variant="secondary" onClick={() => { if (f.add.trim()) { setAreas([...areas, f.add.trim()]); setF({ ...f, add: '' }) } }}>Add</Button></div>
      <Select label="Service radius" value={f.radius} onChange={(e) => setF({ ...f, radius: e.target.value })} options={['5', '15', '25', '50'].map((r) => ({ value: r, label: `${r} km` }))} />
      <Toggle label="I can work remotely" desc="Shown as Remote, never as Local" on={f.remote} onChange={(v2) => setF({ ...f, remote: v2 })} />
    </Card></Section>
  </Page>
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export function Availability() {
  const { toast } = useApp()
  const [on, setOn] = useState({ Mon: true, Tue: true, Wed: true, Thu: true, Fri: true, Sat: true, Sun: false })
  const [cap, setCap] = useState('2')
  return <Page title="Availability" subtitle="When customers can book you" scrollClass="vv-account-clean" footer={<Button full onClick={() => toast('Availability saved')}>Save</Button>}>
    <div className="vv-account-intro"><div><span>YOUR SCHEDULE</span><h2>Set your working hours</h2><p>Choose the days you are available to take bookings.</p></div><strong>{Object.values(on).filter(Boolean).length}<small>available days</small></strong></div>
    <Section title="Weekly hours"><Card className="vv-account-days space-y-1">{DAYS.map((d) => <Toggle key={d} label={`${d} · 09:00 AM – 06:00 PM`} on={on[d]} onChange={(v) => setOn({ ...on, [d]: v })} />)}</Card></Section>
    <Card><Select label="Jobs at the same time" value={cap} onChange={(e) => setCap(e.target.value)} options={['1', '2', '3']} hint="Instant booking is offered only when capacity is reliable." /></Card>
  </Page>
}

/* ============ F-VND-09 / F-TRU-02 public profile with trust ============ */
export const TRUST_LEVELS = TRUST_LEVELS_SVC
export function PublicProfile({ params = {} }) {
  const { vendor, reviews } = useApp()
  const v = vendor(params.id || 'v-me')
  const rv = reviews.filter((r) => r.target === v.id)
  return <Page title={v.name} subtitle="How customers see you">
    <Card className="space-y-3">
      <div className="flex items-center justify-between"><p className="text-sm font-bold">Trust</p>{rv.length ? <Badge tone="green">Trust score {Math.min(99, Math.round(v.rating * 20))}</Badge> : <Badge tone="gray">No reviews yet</Badge>}</div>
      <div className="flex flex-wrap gap-2">{levelBadges(v).map(([k, l]) => <Badge key={k} tone="teal"><ShieldCheck size={12} />{k} {l} · 06 Mar 2026</Badge>)}</div>
      <div className="flex items-center gap-2 text-xs text-ink-500"><Badge tone="gray">L4 Third-party KYB</Badge><P2Badge /></div><p className="text-xs text-ink-500">Badges say what was verified and when. Trust is computed by the platform and cannot be bought.</p>
    </Card>
    <Facts rows={[['Since', v.since], ['Areas', (v.areas || []).join(', ')], ['Rating', v.rating ? `${v.rating} (${v.reviews})` : 'New']]} />
  </Page>
}

/* ============ F-TRU-01 reviews ============ */
export function ReviewNotEligible() {
  const nav = useNav()
  return <Page title="Review not available yet">
    <EmptyState icon={Star} title="You can review after a completed job" body="Reviews are open only after a recorded booking, accepted quote, purchase order or contract milestone." action={<Button onClick={() => nav.go('c_activity')}>See my activity</Button>} />
  </Page>
}
export function MyReviews() {
  if (authService.isRemote) return <RemoteMyReviews />
  const { reviews, me } = useApp()
  const mine = reviews.filter((r) => r.by === me.name || r.by === 'Meera Kapoor').slice(0, 3)
  return <Page title="My reviews" subtitle="Reviews you wrote">
    {mine.length === 0 ? <EmptyState icon={Star} title="No reviews yet" /> : mine.map((r) => <Card key={r.id}><div className="flex items-center justify-between"><Stars value={r.rating} size={16} /><span className="text-xs text-ink-400">{r.at}</span></div><p className="mt-2 text-sm">{r.text}</p>{r.reply && <p className="mt-2 rounded-xl bg-ink-50 p-2 text-xs text-ink-600">Vendor reply: {r.reply}</p>}</Card>)}
  </Page>
}
export function AdminReviews() {
  if (authService.isRemote) return <RemoteTrustUnavailable title="Review moderation" />
  const { reviews, setReviews, addAudit, toast } = useApp()
  const [hidden, setHidden] = useState([])
  return <Page title="Review moderation" subtitle="Reported reviews and appeals">
    {reviews.slice(0, 4).map((r) => <Card key={r.id}><div className="flex items-center justify-between"><p className="text-sm font-bold">{r.by}</p>{hidden.includes(r.id) ? <Badge tone="gray">Hidden</Badge> : <Badge tone="amber">Reported</Badge>}</div><p className="mt-1 text-sm text-ink-600">{r.text}</p><div className="mt-3 flex gap-2"><Button size="sm" variant="secondary" onClick={() => { setHidden([...hidden, r.id]); addAudit('Hid review', r.by, 'approval'); toast('Review hidden') }}>Hide</Button><Button size="sm" variant="ghost" onClick={() => toast('Review kept')}>Keep</Button></div></Card>)}
    <p className="text-xs text-ink-500">Vendor appeals of a hidden review go to a human reviewer.</p>
    <AppealQueue />
  </Page>
}

/* ============ F-TRU-04 vendor cases and appeals ============ */
/* ============ discovery details ============ */
export function ExploreError() {
  const nav = useNav()
  return <Page title="Search" subtitle="Something went wrong">
    <EmptyState icon={WifiOff} title="We couldn't load results" body="Check your connection and try again. Your filters are saved." action={<div className="flex gap-2"><Button onClick={() => nav.back()}>Try again</Button><Button variant="secondary" onClick={() => nav.go('c_categories')}>Browse categories</Button></div>} />
    <EmptyState icon={SearchX} title="No results" body="Try fewer filters, a nearby city, or request a quotation." action={<Button variant="secondary" onClick={() => nav.go('c_rfq_new')}>Request a quotation</Button>} />
  </Page>
}

export function ListingNoData({ params = {} }) {
  const { listings, vendor } = useApp()
  const l = listings.find((x) => x.id === (params.id || 'l6')) || listings[0]
  return <Page title={l.title} subtitle={vendor(l.vendorId)?.name}>
    <Banner tone="amber" title="Some details are missing">The vendor has not filled in every field. We show that instead of guessing.</Banner>
    <Facts rows={(l.specs || []).map(([k, v]) => [k, v === '—' ? <span key={k} className="text-ink-400">Not provided</span> : v])} />
    <Facts rows={[['Price', l.price ? fmt(l.price) : 'Not provided'], ['Delivery', l.lead ? `${l.lead} days` : 'Not provided'], ['Warranty', 'Not provided']]} />
  </Page>
}

export const TIERS = [['1 – 9', 100], ['10 – 49', 94], ['50+', 88]]
export function ListingTrade({ params = {} }) {
  const { listings, vendor } = useApp()
  const nav = useNav()
  const l = listings.find((x) => x.id === (params.id || 'l7')) || listings[0]
  return <Page title={l.title} subtitle={vendor(l.vendorId)?.name}>
    <Facts title="Trade details" rows={[['Supplier type', 'Manufacturer / supplier'], ['Minimum order', `${l.moq || 1} ${l.unit}`], ['Lead time', `${l.lead || 3} days`], ['Delivery regions', 'Jaipur, Ajmer, Sikar'], ['Certifications', 'ISI · mill test certificate'], ['Customs, export markets, trade documents', <P2Badge key="p2" />]]} />
    <Button full onClick={() => nav.go('c_rfq_goods')}>Request a quotation</Button>
  </Page>
}

export function ProductPage({ params = {} }) {
  const { listings, vendor } = useApp()
  const nav = useNav()
  const l = listings.find((x) => x.id === (params.id || 'l7')) || listings[0]
  return <Page title={l.title} subtitle={vendor(l.vendorId)?.name}>
    <Card><p className="text-sm text-ink-600">{l.desc}</p><p className="mt-3 text-2xl font-extrabold text-brand-700">{fmt(l.price)}<span className="text-xs font-semibold text-ink-400"> / {l.unit}</span></p></Card>
    <Section title="Volume pricing"><Group>{TIERS.map(([q, pct], i) => <ListRow key={q} title={`${q} ${l.unit}s`} subtitle={pct === 100 ? 'Listed price' : `Indicative — confirm in a quotation`} right={<span className="text-sm font-bold">{fmt(Math.round((l.price * pct) / 100))}</span>} last={i === 2} />)}</Group></Section>
    <Facts rows={[['Minimum order', `${l.moq || 1} ${l.unit}`], ['Delivery regions', 'Jaipur, Ajmer, Sikar'], ['Lead time', `${l.lead || 2} days`]]} />
    <Button full onClick={() => nav.go('c_order_new', { listingId: l.id })}>Create purchase order</Button>
  </Page>
}

/* ============ customer dashboard (F-XCT-06) ============ */
export function CustomerDashboard() {
  const { bookings, rfqs, orders, me } = useApp()
  const counts = {
    bookings: bookings.filter((booking) => ['requested', 'accepted'].includes(booking.status)).length,
    rfqs: rfqs.filter((rfq) => rfq.mine && ['open', 'quoted'].includes(rfq.status)).length,
    orders: orders.length,
    contracts: 2,
  }
  return <CustomerDashboardContent name={me.name} counts={counts} />
}

/* ============ agent screens (F-AGT-03/04/05) ============ */
export function AgentTasks() {
  if (authService.isRemote) return <RemoteAgentTasks />
  return <DemoAgentTasks />
}
function RemoteAgentTasks() {
  const [state, setState] = useState({ loading: true, items: [], error: '' })
  const [busy, setBusy] = useState('')
  const load = async () => { setState(s => ({ ...s, loading: true, error: '' })); const r = await authService.apiRequest('/agent/tasks'); setState(r.ok ? { loading: false, items: r.data.items, error: '' } : { loading: false, items: [], error: r.message || 'Could not load tasks.' }) }
  useEffect(() => { load() }, [])
  const toggle = async task => { setBusy(task.id); const r = await authService.apiRequest(`/agent/tasks/${encodeURIComponent(task.id)}`, { method: 'PATCH', body: { completed: !task.completedAt } }); if (r.ok) await load(); else setState(s => ({ ...s, error: r.message || 'Could not update task.' })); setBusy('') }
  return <Page title="Onboarding tasks" subtitle="Assigned by Super Admin">{state.loading && <p>Loading tasks…</p>}{state.error && <Banner tone="red">{state.error}<Button onClick={load}>Retry</Button></Banner>}<Group>{state.items.map(task => <div key={task.id} className="px-4 py-3"><Checkbox checked={!!task.completedAt} onChange={() => !busy && toggle(task)}>{task.title} — {task.businessName || task.prospectName}</Checkbox></div>)}</Group>{!state.loading && !state.error && !state.items.length && <EmptyState title="No assigned tasks" />}</Page>
}
function DemoAgentTasks() {
  const [tasks, setTasks] = useState([['Collect GST certificate — Gupta Sanitary Mart', false], ['Upload PAN — Rajputana Caterers', false], ['Check approval status — TechNova Systems', true]])
  return <Page title="Onboarding tasks" subtitle="Assigned by Super Admin">
    <Group>{tasks.map(([t, d], i) => <div key={t} className={cx('px-4 py-3', i < tasks.length - 1 && 'border-b border-ink-100')}><Checkbox checked={d} onChange={(v) => setTasks(tasks.map((x, k) => (k === i ? [x[0], v] : x)))}>{t}</Checkbox></div>)}</Group>
  </Page>
}
export function AgentPerms() {
  const allowed = ['Add and track prospective vendors', 'Help a vendor register with their consent', 'See conversion of your own leads']
  const restricted = ['See customer transactions', 'Read private chats', 'Approve or reject verification', 'Approve your own commission']
  return <Page title="Permissions" subtitle="Your sales workspace access">
    <div className="vv-agent-permissions">
      {[["You can", allowed, true], ["You cannot", restricted, false]].map(([heading, items, permitted]) => <section key={heading} className="vv-agent-permission-card">
        <div className="vv-agent-permission-heading"><h2>{heading}</h2><p>{permitted ? 'Actions available in your workspace' : 'Actions outside your access'}</p></div>
        <div className="vv-agent-permission-list">{items.map((item) => <div className="vv-agent-permission-row" key={item}><span>{item}</span><Badge tone={permitted ? 'green' : 'red'}>{permitted ? 'Allowed' : 'Not allowed'}</Badge></div>)}</div>
      </section>)}
    </div>
  </Page>
}

/* ============ admin: config register, maintenance ============ */
const CFG = [['CFG-01', 'Plan names and entitlements', 'Product'], ['CFG-02', 'Plan prices', 'Business'], ['CFG-03', 'Response deadlines', 'Operations'], ['CFG-04', 'Cancellation policy defaults', 'Operations'], ['CFG-05', 'Review window', 'Trust'], ['CFG-06', 'Case SLA targets', 'Support'], ['CFG-07', 'Sponsored pricing', 'Business'], ['CFG-08', 'Data retention and export', 'Legal'], ['CFG-09', 'Tax rules per country', 'Finance'], ['CFG-10', 'Notification providers and templates', 'Product'], ['CFG-11', 'Search ranking weights', 'Product'], ['CFG-12', 'Verification evidence per category', 'Trust']]
export function ConfigRegister() {
  if (authService.isRemote) return <RemoteAdminConfig />
  const [done, setDone] = useState({})
  return <Page title="Open configuration register" subtitle="Values nobody has decided yet">
    <Banner tone="blue">Nothing here is invented. Each item stays open until its owner decides.</Banner>
    <Group>{CFG.map(([id, name, owner], i) => <ListRow key={id} title={`${id} · ${name}`} subtitle={`Owner: ${owner}`} right={<Badge tone={done[id] ? 'green' : 'amber'}>{done[id] ? 'Decided' : 'Open'}</Badge>} onClick={() => setDone({ ...done, [id]: !done[id] })} last={i === CFG.length - 1} />)}</Group>
  </Page>
}

export function Maintenance() {
  const { toast, addAudit } = useApp()
  const [m, setM] = useState({ on: false, force: false, min: '1.4.0' })
  return <Page title="Maintenance and updates" subtitle="Manage service availability and minimum version" back={false} scrollClass="vv-verification-scroll vv-maintenance-scroll">
    <div className="vv-maintenance-layout">
      <Card className="vv-maintenance-panel"><div className="vv-admin-roles-heading"><span className="vv-verification-avatar"><Wrench size={19} /></span><div><h2>Availability controls</h2><p>Configure maintenance and update requirements.</p></div></div>
        <div className="vv-maintenance-control"><Toggle label="Maintenance screen" desc="Show a maintenance message and retry button to users." on={m.on} onChange={(v) => setM({ ...m, on: v })} /></div>
        <div className="vv-maintenance-control"><Toggle label="Force update" desc="Require users below the minimum version to update." on={m.force} onChange={(v) => setM({ ...m, force: v })} /><div className="vv-maintenance-version"><Input label="Minimum version" value={m.min} onChange={(e) => setM({ ...m, min: e.target.value })} /><p>Versions below this value are affected when force update is enabled.</p></div></div>
        <p className="vv-maintenance-demo-note">Preview only: these controls are not connected to service availability.</p>
        {m.on && <div className="vv-maintenance-preview"><strong>Maintenance message preview</strong><p>We are making VendorVerse better. Back shortly.</p></div>}
        <div className="vv-maintenance-actions"><Button onClick={() => { addAudit(`Maintenance ${m.on ? 'on' : 'off'}, force update ${m.force ? 'on' : 'off'}`, 'App availability', 'setting'); toast('Saved') }}>Save changes</Button></div>
      </Card>
    </div>
  </Page>
}

/* ============ Phase 2 previews (payments) with a visible badge (D-010) ============ */
function P2({ title, subtitle, rows, body, icon: Icon = CreditCard }) {
  return <Page title={title} subtitle={subtitle} phase2>
    {body && <Banner tone="blue">{body}</Banner>}
    <Facts rows={rows} />
    <Button full disabled icon={Icon}>Available in Phase 2</Button>
  </Page>
}
export const PayCheckout = () => <P2 title="Checkout and escrow" subtitle="Pay on the platform" body="Funds are held and released by milestone." rows={[['Method', 'UPI / card / net banking'], ['Release', 'On milestone confirmation'], ['Protection', 'Escrow with dispute hold']]} />
export const PayHub = () => <P2 title="Payments" subtitle="History and receipts" rows={[['Methods', 'Saved payment methods'], ['History', 'All platform payments'], ['Receipts', 'Tax invoices']]} icon={Receipt} />
export const Wallet2 = () => <P2 title="Wallet" subtitle="Top-up and balance" rows={[['Balance', 'Shown here'], ['Top-up', 'UPI / card'], ['Use', 'At checkout']]} icon={Wallet} />
export const RefundRequest = () => <P2 title="Request a refund" subtitle="Reason and bank check" rows={[['Reason', 'Required'], ['Evidence', 'Optional'], ['Bank verification', 'Before payout']]} icon={RefreshCw} />
export const RefundStatus = () => <P2 title="Refund status" subtitle="Track a refund" rows={[['Requested', 'Date'], ['Reviewed', 'By support'], ['Paid out', 'To verified bank']]} icon={RefreshCw} />
export const VendorRefunds = () => <P2 title="Refunds and bank verification" subtitle="Vendor side" rows={[['Refund requests', 'Respond within SLA'], ['Bank account', 'Verified before payouts']]} icon={Landmark} />
export const VendorPayouts = () => <P2 title="Earnings and payouts" subtitle="Settlements" rows={[['Pending', 'Awaiting milestone'], ['Settled', 'History'], ['TCS / TDS', 'Phase 2 tax handling']]} icon={Wallet} />
export const AdminCommission = () => <P2 title="Revenue and commission" subtitle="Platform commission engine" rows={[['Commission rates', 'Open — needs dual approval (O-05)'], ['Revenue', 'By category and city'], ['Changes', 'Audited']]} icon={Landmark} />
export const PayFx = () => <P2 title="Foreign-currency checkout" subtitle="Pay in your currency" rows={[['Display currency', 'Toggle'], ['Conversion', 'Rate shown before paying'], ['Incoterms', 'For cross-border orders']]} icon={Globe} />
