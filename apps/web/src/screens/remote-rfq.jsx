/*
 * Real-API RFQ screens (F-RFQ-01..06, F-BKG-10), used instead of the seed-data
 * screens when VITE_API_BASE_URL is set (see the registry, `live(...)`).
 *
 * Customer: create + open an RFQ, compare quotes, accept exactly one (the backend
 * then creates the booking, work order, contract or purchase order from the
 * category configuration). Vendor: see RFQs addressed to it and submit a quote.
 * Nothing here invents a value: the quote deadline, amounts and recipients are
 * always chosen by the user, and a missing value is labelled, never zero.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, ClipboardList, FileSignature, FileText, Send, Package, Store, ArrowRight } from 'lucide-react'
import { Badge, Banner, Button, Card, CategorySelect, Checkbox, Dialog, EmptyState, Input, KV, Screen, Section, Segmented, Select } from '../ui.jsx'
import { useApp } from '../store.jsx'
import { useNav } from '../nav.jsx'
import { INDUSTRIES, VENDORS0 } from '../data.jsx'
import { findCity } from '../geo.js'
import { openAuthDialog } from '../components/MarketplaceAuthDialog.jsx'
import { authService } from '../services/authService.js'
import { BookingList, BookingRows, ErrorBox, Loading, fmtWhen, minorToText, useLoad } from './remote-discovery.jsx'
import { ContractRows, WorkOrderRows } from './remote-transactions.jsx'
import { RfqDetail } from './customer2.jsx'
import { buildRfqCategoryOptions, resolveIndustryCat, resolveInitialRfqCategory, selectDirectoryVendorsForIndustry } from './rfqCategories.js'

const RFQ_STATE = {
  draft: ['Draft', 'gray'], open: ['Open for quotes', 'blue'], accepted: ['Quote accepted', 'teal'], expired: ['Expired', 'gray'], cancelled: ['Cancelled', 'gray'],
}
const QUOTE_STATE = { submitted: ['Submitted', 'blue'], accepted: ['Accepted', 'teal'], unsuccessful: ['Not selected', 'gray'], withdrawn: ['Withdrawn', 'gray'], expired: ['Expired', 'gray'] }
const FULFILLMENT_LABEL = { booking: 'booking', work_order: 'work order', contract: 'contract', purchase_order: 'purchase order' }

const StateBadge = ({ map, s }) => { const [label, tone] = map[s] || [String(s).replace(/_/g, ' '), 'gray']; return <Badge tone={tone}>{label}</Badge> }
const text = (v) => (typeof v === 'string' && v.trim() ? v : null)
const rupeesToMinor = (value) => Math.round(Number(value) * 100)
const money = (minor, currency = 'INR') => minorToText(minor, currency) || 'Not provided'

/** Display title for an RFQ: the free-form requirements are the customer's own words. */
const rfqTitle = (rfq) => text(rfq.requirements?.title) || 'Request for quotation'

/* ---------- list rows (also used by the activity and work hubs) ---------- */
function RfqRows({ rfqs, detail, empty }) {
  const nav = useNav()
  if (!rfqs.length) return <EmptyState icon={FileText} title="No RFQs" body={empty} />
  return rfqs.map((r) => (
    <Card key={r.id} onClick={() => nav.go(detail, { id: r.id })}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold text-ink-900">{rfqTitle(r)}</p>
          <p className="truncate text-xs text-ink-500">{r.kind === 'goods' ? 'Goods' : 'Service'} · {r.quoteDeadlineAt ? `Quotes by ${fmtWhen(r.quoteDeadlineAt)}` : 'No deadline yet'}</p>
        </div>
        <StateBadge map={RFQ_STATE} s={r.state} />
      </div>
    </Card>
  ))
}

const ACTIVITY_META = {
  bookings: { label: 'Bookings', icon: CalendarDays, customer: 'Track your service bookings and appointments.', vendor: 'Review and manage customer booking requests.' },
  rfqs: { label: 'Quote requests', icon: FileText, customer: 'Follow the requests you have sent to vendors.', vendor: 'Review requests from customers and send quotes.' },
  work: { label: 'Work orders', icon: ClipboardList, customer: 'Keep track of work agreed with vendors.', vendor: 'Keep track of work agreed with customers.' },
  contracts: { label: 'Contracts', icon: FileSignature, customer: 'Review your proposed and active contracts.', vendor: 'Review contracts proposed to your business.' },
}

function ActivityHub({ side, tab, setTab, counts, children, action }) {
  const meta = ACTIVITY_META[tab]
  return <div className={`vv-activity-page${side === 'vendor' ? ' vv-vendor-native-work' : ''}`}>
    {side === 'vendor' && <div className="vv-vendor-work-mobile"><h1>Work</h1><p>Manage requests and work in one place.</p><div role="tablist" aria-label="Work categories">{Object.entries(ACTIVITY_META).map(([id, item]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{item.label}</button>)}</div></div>}
    <div className="vv-activity-heading"><div><p className="vv-activity-eyebrow">{side === 'vendor' ? 'BUSINESS WORKSPACE' : 'YOUR ACCOUNT'}</p><h1>{side === 'vendor' ? 'Work' : 'Activity'}</h1><p>{side === 'vendor' ? 'Manage requests and work in one place.' : 'Keep track of your requests and ongoing work.'}</p></div>{action}</div>
    <div className="vv-activity-tabs" role="tablist" aria-label="Activity categories">{Object.entries(ACTIVITY_META).map(([id, item]) => { const Icon = item.icon; return <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}><span className="vv-activity-tab-icon"><Icon size={19} aria-hidden="true" /></span><span className="vv-activity-tab-copy"><small>{item.label}</small><b>{counts[id] ?? '?'}</b></span><span className="vv-activity-tab-arrow" aria-hidden="true">?</span></button> })}</div>
    <section className="vv-activity-panel" aria-label={meta.label}><div className="vv-activity-panel-heading"><div><h2>{meta.label}</h2><p>{meta[side]}</p></div><span>{counts[tab] == null ? 'Updating' : `${counts[tab]} ${counts[tab] === 1 ? 'record' : 'records'}`}</span></div>{children}</section>
  </div>
}

function ActivityEmpty({ icon: Icon, title, body, action, onAction }) {
  return <div className="vv-activity-empty"><span><Icon size={22} /></span><h3>{title}</h3><p>{body}</p>{action && <Button size="sm" onClick={onAction}>{action}</Button>}</div>
}

function ActivityResource({ resource, items, children, empty }) {
  return <div className="vv-activity-list">{resource.loading && !resource.data && <Loading variant="rows" />}{resource.error && <ErrorBox message={resource.error} onRetry={resource.reload} />}{resource.data && (items.length ? children : empty)}</div>
}

export function RemoteActivity() {
  const nav = useNav()
  const { rfqs: localRfqs } = useApp()
  const [tab, setTab] = useState(() => ACTIVITY_META[nav.params?.tab] ? nav.params.tab : 'bookings')
  const load = useCallback(() => authService.listMyBookings(), [])
  const bookings = useLoad(load, [load])
  const rfqs = useLoad(() => authService.listMyRfqs(), [])
  const work = useLoad(() => authService.listMyWorkOrders(), [])
  const contracts = useLoad(() => authService.listMyContracts(), [])
  const localBookings = useLoad(() => authService.listMyLocalBookings(), [])
  const orders = useLoad(() => authService.listMyPurchaseOrders(), [])
  const [mobileTab, setMobileTab] = useState(() => ({ rfqs:'rfqs', work:'work', contracts:'contracts' }[nav.params?.tab] || 'local'))
  const [localDetail, setLocalDetail] = useState(null)
  const directoryRfqs = useMemo(() => (localRfqs || []).filter((r) => r.source === 'directory').map((r) => ({ id: r.id, kind: r.kind || 'service', state: r.status || 'submitted', quoteDeadlineAt: null, requirements: { title: r.title } })), [localRfqs])
  const allRfqs = useMemo(() => [...directoryRfqs, ...(rfqs.data?.rfqs || [])], [directoryRfqs, rfqs.data])
  const counts = { bookings: bookings.data?.bookings?.length, rfqs: rfqs.data ? allRfqs.length : undefined, work: work.data?.workOrders?.length, contracts: contracts.data?.contracts?.length }
  const mobileGroups = [{ label:'Bookings', items:[['local','Bookings'], ['bookings','Marketplace bookings']] }, { label:'Requests', items:[['rfqs','RFQs'], ['work','Work orders']] }, { label:'Orders', items:[['orders','Orders'], ['contracts','Contracts']] }]
  const mobileGroup = mobileGroups.find(group => group.items.some(([id]) => id === mobileTab))
  const mobileContent = {
    local: { icon:CalendarDays, label:'bookings', resource:localBookings, items:localBookings.data?.bookings || [] },
    bookings: { icon:Store, label:'marketplace bookings', resource:bookings, items:bookings.data?.bookings || [] },
    rfqs: { icon:FileText, label:'RFQs', resource:rfqs, items:allRfqs },
    work: { icon:ClipboardList, label:'work orders', resource:work, items:work.data?.workOrders || [] },
    orders: { icon:Package, label:'orders', resource:orders, items:orders.data?.purchaseOrders || [] },
    contracts: { icon:FileSignature, label:'contracts', resource:contracts, items:contracts.data?.contracts || [] },
  }[mobileTab]
  const MobileIcon = mobileContent.icon
  return <Screen title="Activity" back={false} headerless pad={false} scrollClass="vv-activity-scroll"><div className="vv-native-activity">
    <h1>Activity</h1>
    <div className="vv-native-activity-groups" role="tablist" aria-label="Activity categories">{mobileGroups.map(group => <button key={group.label} type="button" role="tab" aria-selected={group === mobileGroup} onClick={() => { setMobileTab(group.items[0][0]); setLocalDetail(null) }}>{group.label}</button>)}</div>
    <div className="vv-native-activity-segments" role="group" aria-label={`${mobileGroup.label} types`}>{mobileGroup.items.map(([id,label]) => <button key={id} type="button" aria-pressed={mobileTab === id} onClick={() => { setMobileTab(id); setLocalDetail(null) }}>{label}</button>)}</div>
    {localDetail ? <div className="vv-native-activity-detail"><button type="button" onClick={() => setLocalDetail(null)}>‹ Back to bookings</button><h2>{localDetail.title || localDetail.listingTitle || 'Booking'}</h2><p>Status: {String(localDetail.state || localDetail.status || 'Not provided').replace(/_/g,' ')}</p><p>Reference: {localDetail.id}</p></div> : <>
      {mobileContent.resource.loading && !mobileContent.resource.data && <Loading variant="rows" />}
      {mobileContent.resource.error && <ErrorBox message={mobileContent.resource.error} onRetry={mobileContent.resource.reload} />}
      {mobileContent.resource.data && !mobileContent.resource.error && (!mobileContent.items.length ? <div className="vv-native-activity-empty"><span><MobileIcon size={30}/></span><h2>No {mobileContent.label.toLowerCase()} yet</h2><p>Your {mobileContent.label.toLowerCase()} will appear here when you get started.</p><button type="button" onClick={() => nav.go('c_explore')}>Explore vendors <ArrowRight size={17}/></button></div> : <div className="vv-native-activity-rows">{mobileContent.items.map(item => <button type="button" key={item.id} onClick={() => mobileTab === 'local' ? setLocalDetail(item) : nav.go(({ bookings:'c_booking', rfqs:'c_rfq', work:'c_work_order', orders:'c_order', contracts:'c_contract' })[mobileTab], { id:item.id })}><strong>{item.requirements?.title || item.title || item.listingTitle || item.scope?.scope || `${mobileContent.label} · ${item.id.slice(0,8)}`}</strong><small>{String(item.state || item.status || '').replace(/_/g,' ')}</small><span>View details ›</span></button>)}</div>)}
    </>}
  </div><div className="vv-desktop-activity"><ActivityHub side="customer" tab={tab} setTab={setTab} counts={counts} action={<Button size="sm" onClick={() => nav.go('c_rfq_new')}>New quote request</Button>}>
    {tab === 'bookings' && <BookingRows state={bookings} detail="c_booking" empty="When you book a service it shows up here." />}
    {tab === 'rfqs' && <div className="vv-activity-list">{rfqs.loading && !rfqs.data && !directoryRfqs.length && <Loading variant="rows" />}{rfqs.error && <ErrorBox message={rfqs.error} onRetry={rfqs.reload} />}{(rfqs.data || directoryRfqs.length > 0) && (allRfqs.length ? <RfqRows rfqs={allRfqs} detail="c_rfq" /> : <ActivityEmpty icon={FileText} title="No quote requests yet" body="Ask vendors for quotes and compare their responses here." action="New quote request" onAction={() => nav.go('c_rfq_new')} />)}</div>}
    {tab === 'work' && <ActivityResource resource={work} items={work.data?.workOrders || []} empty={<ActivityEmpty icon={ClipboardList} title="No work orders yet" body="Work orders created from accepted quotes will appear here." />}><WorkOrderRows items={work.data?.workOrders || []} detail="c_work_order" /></ActivityResource>}
    {tab === 'contracts' && <ActivityResource resource={contracts} items={contracts.data?.contracts || []} empty={<ActivityEmpty icon={FileSignature} title="No contracts yet" body="Contracts you propose or accept will appear here." />}><ContractRows items={contracts.data?.contracts || []} detail="c_contract" /></ActivityResource>}
  </ActivityHub></div></Screen>
}

export function RemoteVendorWork() {
  const nav = useNav()
  const [tab, setTab] = useState(() => ACTIVITY_META[nav.params?.tab] ? nav.params.tab : 'bookings')
  const mine = useLoad(() => authService.listMyVendors(), [])
  const vendorId = mine.data?.vendors?.[0]?.id
  const rfqs = useLoad(() => vendorId ? authService.listVendorRfqs(vendorId) : Promise.resolve({ ok: true, rfqs: [] }), [vendorId])
  const load = useCallback(() => vendorId ? authService.listVendorBookings(vendorId) : Promise.resolve({ ok: true, bookings: [] }), [vendorId])
  const bookings = useLoad(load, [load])
  const work = useLoad(() => vendorId ? authService.listVendorWorkOrders(vendorId) : Promise.resolve({ ok: true, workOrders: [] }), [vendorId])
  const contracts = useLoad(() => vendorId ? authService.listVendorContracts(vendorId) : Promise.resolve({ ok: true, contracts: [] }), [vendorId])
  const counts = mine.loading ? {} : { bookings: bookings.data?.bookings?.length, rfqs: rfqs.data?.rfqs?.length, work: work.data?.workOrders?.length, contracts: contracts.data?.contracts?.length }
  return <Screen title="Work" back={false} headerless pad={false} scrollClass="vv-activity-scroll"><ActivityHub side="vendor" tab={tab} setTab={setTab} counts={counts}>
    {mine.loading ? <div className="vv-activity-list"><Loading variant="rows" /></div> : mine.error ? <div className="vv-activity-list"><ErrorBox message={mine.error} onRetry={mine.reload} /></div> : <>
    {tab === 'bookings' && <BookingRows state={bookings} detail="v_booking" empty={vendorId ? 'Booking requests for your listings appear here.' : 'Register your business to receive bookings.'} />}
    {tab === 'rfqs' && <ActivityResource resource={rfqs} items={rfqs.data?.rfqs || []} empty={<ActivityEmpty icon={FileText} title="No quote requests yet" body={vendorId ? 'Requests matching your categories will appear here.' : 'Register your business to receive quote requests.'} />}><RfqRows rfqs={rfqs.data?.rfqs || []} detail="v_rfq" /></ActivityResource>}
    {tab === 'work' && <ActivityResource resource={work} items={work.data?.workOrders || []} empty={<ActivityEmpty icon={ClipboardList} title="No work orders yet" body="Work orders created from accepted quotes will appear here." />}><WorkOrderRows items={work.data?.workOrders || []} detail="v_work_order" /></ActivityResource>}
    {tab === 'contracts' && <ActivityResource resource={contracts} items={contracts.data?.contracts || []} empty={<ActivityEmpty icon={FileSignature} title="No contracts yet" body="Contracts proposed to your business will appear here." />}><ContractRows items={contracts.data?.contracts || []} detail="v_contract" /></ActivityResource>}
    </>}
  </ActivityHub></Screen>
}

/* ================= CREATE RFQ (F-RFQ-01) ================= */
export function RemoteRfqNew({ params = {} }) {
  const nav = useNav()
  const app = useApp()
  const { me, toast, rfqs, setRfqs, notify, vendors: appVendors, vendor } = app
  const locale = app.locale ?? app.loc ?? {}
  const country = locale.country || 'IN'
  const cities = useLoad(() => authService.listCities(country), [country])
  const cityId = useMemo(() => cities.data?.cities?.find((c) => c.name === locale.city)?.id, [cities.data, locale.city])
  const categories = useLoad(() => authService.listCategories({ countryCode: country, cityId }), [country, cityId])

  const [f, setF] = useState(() => ({
    categoryId: resolveInitialRfqCategory({ categoryId: params.categoryId, cat: params.cat, industries: INDUSTRIES }),
    kind: 'service',
    title: params.title ? `Bulk quote: ${params.title}` : '',
    scope: '',
    quantity: '',
    budget: '',
    timeline: '',
    deadline: '',
    listingId: params.listingId || '',
  }))
  const [listings, setListings] = useState({ loading: true, error: '', items: [] })
  const [picked, setPicked] = useState(() => new Set(params.vendorId ? [params.vendorId] : []))
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState(false)
  const [draftId, setDraftId] = useState(null) // created but not yet opened (open failed): retry opens it instead of creating a second RFQ
  const [failure, setFailure] = useState('')
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e })); setErrs((x) => ({ ...x, [k]: '' })) }

  useEffect(() => {
    if (cities.loading) return undefined
    let live = true
    setListings((l) => ({ ...l, loading: true }))
    authService.searchListings({ countryCode: country, cityId, postalCode: locale.pincode || undefined, limit: 50 }).then((r) => {
      if (live) setListings({ loading: false, error: r.ok ? '' : r.message, items: r.ok ? r.items : [] })
    })
    return () => { live = false }
  }, [country, cityId, locale.pincode, cities.loading])

  // Arriving with a listing (from a listing page) preselects its category.
  useEffect(() => {
    const l = f.listingId && !f.categoryId ? listings.items.find((x) => x.id === f.listingId) : null
    if (l) setF((x) => ({ ...x, categoryId: l.categoryId }))
  }, [listings.items]) // eslint-disable-line react-hooks/exhaustive-deps

  const categoryOptions = useMemo(
    () => buildRfqCategoryOptions({
      industries: INDUSTRIES,
      remoteCategories: categories.data?.categories || [],
      listingItems: listings.items,
    }),
    [categories.data, listings.items],
  )
  const selectedOption = useMemo(() => categoryOptions.find((o) => o.value === f.categoryId) || null, [categoryOptions, f.categoryId])
  const categoryListings = useMemo(() => listings.items.filter((l) => l.categoryId === f.categoryId), [listings.items, f.categoryId])
  const remoteVendors = useMemo(() => {
    const m = new Map()
    for (const l of categoryListings) if (!m.has(l.vendor.id)) m.set(l.vendor.id, l.vendor)
    return [...m.values()]
  }, [categoryListings])
  const directoryVendors = useMemo(
    () => selectDirectoryVendorsForIndustry({
      industry: selectedOption?.industry,
      allVendors: appVendors?.length ? appVendors : VENDORS0,
      city: locale.city,
    }),
    [selectedOption, appVendors, locale.city],
  )
  const usingRemoteVendors = Boolean(selectedOption?.isRemote && remoteVendors.length > 0)
  const vendors = usingRemoteVendors ? remoteVendors : directoryVendors
  const chosenListing = usingRemoteVendors ? categoryListings.find((l) => l.id === f.listingId) : null
  const recipients = chosenListing ? [chosenListing.vendor.id] : [...picked].filter((id) => vendors.some((v) => v.id === id))
  const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  const submit = async () => {
    const e = {}
    if (!f.categoryId) e.categoryId = 'Choose a category'
    if (f.title.trim().length < 5) e.title = 'Add a short title (min 5 characters)'
    if (!f.scope.trim()) e.scope = 'Describe what you need'
    if (!f.deadline) e.deadline = 'Choose when quotes are due'
    else if (new Date(`${f.deadline}T23:59:59`) <= new Date()) e.deadline = 'Choose a future date'
    if (!recipients.length) e.recipients = 'Choose at least one vendor to receive it'
    setErrs(e)
    if (Object.keys(e).length) return toast('Please complete the required fields', 'warn')

    if (!usingRemoteVendors) {
      const id = `RFQ-${Date.now().toString().slice(-6)}`
      const place = findCity(locale.city)
      const [y, m, d] = f.deadline.split('-')
      const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m - 1]
      const cityLabel = locale.city || place?.n || 'India'
      const buyerName = me.role === 'vendor' ? (vendor?.(me.vendorId)?.name || me.name || 'Business buyer') : (me.name && me.name !== 'Guest' ? me.name : 'Marketplace customer')
      const specs = [
        `Category: ${selectedOption?.label || f.categoryId}`,
        `Scope: ${f.scope.trim()}`,
        ...(f.timeline.trim() ? [`Timeline: ${f.timeline.trim()}`] : []),
      ]
      setRfqs((r) => [{
        id,
        mine: true,
        source: 'directory',
        buyerType: me.role === 'vendor' ? 'vendor' : 'customer',
        buyerVendorId: me.role === 'vendor' ? me.vendorId : undefined,
        customer: buyerName,
        title: f.title.trim(),
        cat: resolveIndustryCat(selectedOption?.industry) || 'elec',
        industryId: selectedOption?.industry?.id,
        categoryName: selectedOption?.label,
        kind: f.kind,
        cats: [resolveIndustryCat(selectedOption?.industry) || 'elec'],
        categoryBudgets: {},
        qty: f.quantity.trim(),
        budget: f.budget.trim(),
        deadline: `${d} ${mon} ${y}`,
        location: `${cityLabel}${place ? `, ${place.state}, ${place.countryName}` : ''}`,
        country: place?.countryName || locale.countryName || 'India',
        state: place?.state || locale.state || '',
        city: cityLabel,
        pincode: locale.pincode || '',
        desc: specs.join('\n'),
        files: [],
        status: 'submitted',
        created: 'Just now',
        recipients: recipients.length,
        history: [{ s: 'submitted', at: 'Just now', note: `Sent to ${recipients.length} eligible vendor${recipients.length === 1 ? '' : 's'}` }],
        quotes: [],
        chat: [],
      }, ...(r || [])])
      notify?.('vendor', 'RFQ matches your category', `${id} · ${f.title.trim()}`, 'rfq')
      toast(`RFQ sent to ${recipients.length} vendor${recipients.length === 1 ? '' : 's'}`)
      nav.replace('c_rfq', { id })
      return
    }

    if (!me?.loggedIn) {
      toast('Please sign in to send your RFQ', 'warn')
      openAuthDialog('signin', 'customer', { next: 'c_rfq_new', nextParams: params })
      return
    }

    setBusy(true)
    setFailure('')
    let id = draftId
    if (!id) {
      const requirements = {
        title: f.title.trim(), scope: f.scope.trim(), ...(f.quantity.trim() ? { quantity: f.quantity.trim() } : {}), ...(f.budget.trim() ? { budget: f.budget.trim() } : {}),
        ...(f.timeline.trim() ? { timeline: f.timeline.trim() } : {}), ...(locale.city ? { city: locale.city } : {}), ...(f.listingId ? { listingId: f.listingId } : {}),
      }
      const created = await authService.createRfq({ categoryId: f.categoryId, kind: f.kind, requirements })
      if (!created.ok) { setBusy(false); return setFailure(created.message) }
      id = created.rfq.id
      setDraftId(id)
    }
    const opened = await authService.openRfq(id, { quoteDeadlineAt: new Date(`${f.deadline}T23:59:59`).toISOString(), vendorIds: recipients })
    setBusy(false)
    if (!opened.ok) return setFailure(`${opened.message} Your RFQ is saved as a draft; fix this and send again.`)
    toast(`RFQ sent to ${recipients.length} vendor${recipients.length === 1 ? '' : 's'}`)
    nav.replace('c_rfq', { id })
  }

  return (
    <Screen title="Request quotation" subtitle="Structured request for eligible vendors" headerClass="bg-[#f8fbff]" bg="bg-[#f6f8f9]" scrollClass="vv-rfq-form" footer={<Button className="!border !border-[#315f82] !bg-[#315f82] !text-white hover:!border-[#254b69] hover:!bg-[#254b69]" full size="lg" icon={Send} disabled={busy} onClick={submit}>{busy ? 'Sending…' : draftId ? 'Send draft RFQ' : 'Send RFQ'}</Button>}>
      {failure && <Banner tone="red" title="Could not send">{failure}</Banner>}
      <div className="vv-rfq-intro"><div><h2>Tell us what you need</h2><p>Share a few details so vendors can prepare a relevant quote.</p></div></div>
      <section className="vv-rfq-section"><div className="vv-rfq-section-heading"><div><h3>Request details</h3><p>Describe the product or service you are looking for.</p></div></div>
      <CategorySelect
        label="Category"
        required
        value={f.categoryId}
        error={errs.categoryId}
        onChange={(e) => {
          setF((x) => ({ ...x, categoryId: e.target.value, listingId: '' }))
          setErrs((x) => ({ ...x, categoryId: '', recipients: '' }))
          setPicked(new Set())
        }}
        options={[{ value: '', label: 'Choose a category' }, ...categoryOptions]}
      />
      <Segmented className="vv-rfq-kind" value={f.kind} onChange={(v) => setF((x) => ({ ...x, kind: v }))} options={[{ id: 'service', label: 'Service' }, { id: 'goods', label: 'Goods' }]} />
      <Input label="What do you need?" required placeholder="e.g. Repair kitchen pipe leak" value={f.title} onChange={set('title')} error={errs.title} />
      <Input label="Scope" required textarea placeholder="Describe the work or the items" value={f.scope} onChange={set('scope')} error={errs.scope} />
      </section>
      <section className="vv-rfq-section"><div className="vv-rfq-section-heading"><div><h3>Quantity and timing</h3><p>Add the details vendors need to plan their response.</p></div></div>
      <div className="flex gap-3"><Input label="Quantity" value={f.quantity} onChange={set('quantity')} /><Input label="Budget (optional)" value={f.budget} onChange={set('budget')} /></div>
      <div className="flex gap-3"><Input label="Timeline (optional)" value={f.timeline} onChange={set('timeline')} /><Input label="Quotes needed by" required type="date" min={new Date().toISOString().slice(0, 10)} value={f.deadline} onChange={set('deadline')} error={errs.deadline} /></div>
      {f.categoryId && usingRemoteVendors && vendors.length > 0 && (
        <Select label={f.kind === 'service' ? 'Book a specific listing' : 'For a specific listing (optional)'} hint="Picking a listing is what makes the accepted quote a booking on that listing (the vendor offers one of its time slots). It then goes only to that listing's vendor. Leave it empty to ask several vendors for a quote; what is created on acceptance then depends on the category." value={f.listingId} onChange={set('listingId')} options={[{ value: '', label: 'No specific listing' }, ...categoryListings.map((l) => ({ value: l.id, label: `${l.title} · ${l.vendor.name}` }))]} />
      )}
      </section>
      <Card className="vv-rfq-recipients">
        <p className="text-sm font-bold">Who receives it</p>
        {!f.categoryId && <p className="mt-1 text-xs text-ink-500">Choose a category to see eligible vendors in {locale.city || 'your area'}.</p>}
        {f.categoryId && vendors.length === 0 && <p className="mt-1 text-xs font-semibold text-amber-700">No verified vendor serves this category here yet, so there is nobody to send it to.</p>}
        {chosenListing ? <p className="mt-2 text-sm font-semibold">{chosenListing.vendor.name}</p> : (
          <div className="mt-2 space-y-2">{vendors.map((v) => <Checkbox key={v.id} checked={picked.has(v.id)} onChange={() => toggle(v.id)}>{v.name}{v.city ? ` · ${v.city}` : ''}</Checkbox>)}</div>
        )}
        {errs.recipients && <p className="mt-2 text-xs font-semibold text-red-600">{errs.recipients}</p>}
        <p className="mt-2 text-[11px] text-ink-400">Only vendors you choose here receive it. Your contact details stay hidden.</p>
      </Card>
    </Screen>
  )
}

/* ================= RFQ DETAIL + COMPARE + ACCEPT (F-RFQ-03, F-RFQ-04, F-RFQ-06) ================= */
function QuoteCard({ q, name, canAccept, onAccept, kind }) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className="truncate text-[15px] font-bold text-ink-900">{name}</p><p className="text-xs text-ink-500">Revision {q.currentRevision}</p></div>
        <StateBadge map={QUOTE_STATE} s={q.state} />
      </div>
      <p className="mt-2 text-xl font-extrabold text-ink-900">{money(q.totalMinor, q.currency)}</p>
      <KV rows={[
        ['Scope', text(q.scope) || 'Not provided'],
        ['Valid until', q.validUntil ? fmtWhen(q.validUntil) : 'Not provided'],
        ['Includes', q.inclusions?.length ? q.inclusions.join(', ') : 'Not provided'],
        ['Excludes', q.exclusions?.length ? q.exclusions.join(', ') : 'Not provided'],
      ]} />
      {kind === 'goods' && q.lines?.length > 0 && (
        <div className="mt-2 space-y-1 text-xs text-ink-600">{q.lines.map((l, i) => <p key={i}>{l.description}: {l.quantity}{l.unit ? ` ${l.unit}` : ''} × {money(l.unitPriceMinor, q.currency)} = {money(l.lineTotalMinor, q.currency)}</p>)}</div>
      )}
      {canAccept && q.state === 'submitted' && <Button className="mt-3" full onClick={() => onAccept(q)}>Accept this quote</Button>}
    </Card>
  )
}

export function RemoteRfqDetail({ params = {} }) {
  const { rfqs } = useApp()
  const localRfq = (rfqs || []).find((r) => r.id === params.id)
  if (localRfq) return <RfqDetail params={params} />
  return <RemoteApiRfqDetail params={params} />
}

function RemoteApiRfqDetail({ params = {} }) {
  const nav = useNav()
  const { toast } = useApp()
  const { loading, error, data, reload } = useLoad(() => authService.listRfqQuotes(params.id), [params.id])
  const [names, setNames] = useState({})
  const [confirm, setConfirm] = useState(null)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState(null)
  const [failure, setFailure] = useState('')
  const [extendTo, setExtendTo] = useState('')

  const vendorIds = (data?.quotes || []).map((q) => q.vendorId).join(',')
  useEffect(() => {
    let live = true
    ;(data?.quotes || []).forEach((q) => {
      authService.getPublicVendor(q.vendorId).then((r) => { if (live && r.ok) setNames((n) => ({ ...n, [q.vendorId]: r.vendor.name })) })
    })
    return () => { live = false }
  }, [vendorIds]) // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <Screen title="RFQ"><Loading variant="detail" /></Screen>
  if (error) return <Screen title="RFQ"><ErrorBox message={error} onRetry={reload} /></Screen>
  const { rfq, quotes } = data
  const req = rfq.requirements || {}
  const accept = async () => {
    setBusy(true)
    setFailure('')
    const r = await authService.acceptQuote(rfq.id, confirm.id)
    setBusy(false)
    setConfirm(null)
    if (!r.ok) return setFailure(r.message)
    setOutcome(r.fulfillment)
    toast('Quote accepted')
    reload()
  }
  const extend = async () => {
    if (!extendTo || new Date(`${extendTo}T23:59:59`) <= new Date(rfq.quoteDeadlineAt)) return toast('Choose a date after the current deadline', 'warn')
    const r = await authService.extendRfqDeadline(rfq.id, new Date(`${extendTo}T23:59:59`).toISOString())
    if (!r.ok) return toast(r.message, 'warn')
    toast('Deadline extended')
    setExtendTo('')
    reload()
  }
  const accepted = quotes.find((q) => q.state === 'accepted')

  return (
    <Screen title={rfqTitle(rfq)} subtitle={rfq.kind === 'goods' ? 'Goods RFQ' : 'Service RFQ'} right={<StateBadge map={RFQ_STATE} s={rfq.state} />}>
      {failure && <Banner tone="red" title="Could not accept this quote">{failure}</Banner>}
      {outcome && (
        <Banner tone="green" title={`Quote accepted: ${FULFILLMENT_LABEL[outcome.type] || outcome.type} created`}>
          {outcome.type === 'booking' ? <Button size="sm" onClick={() => nav.go('c_booking', { id: outcome.id })}>Open the booking</Button> : `Reference ${outcome.id}.`}
        </Banner>
      )}
      <Card>
        <KV rows={[
          ['Scope', text(req.scope) || 'Not provided'], ['Quantity', text(req.quantity) || 'Not provided'], ['Budget', text(req.budget) || 'Not provided'], ['Timeline', text(req.timeline) || 'Not provided'],
          ['Quotes due', rfq.quoteDeadlineAt ? fmtWhen(rfq.quoteDeadlineAt) : 'Not set'],
        ]} />
      </Card>
      {rfq.state === 'open' && (
        <div className="flex items-end gap-2"><Input label="Extend deadline to" type="date" value={extendTo} onChange={(e) => setExtendTo(e.target.value)} /><Button variant="secondary" onClick={extend}>Extend</Button></div>
      )}
      <Section title={`Quotes (${quotes.length})`}>
        {quotes.length === 0 && <EmptyState icon={FileText} title="No quotes yet" body={rfq.state === 'open' ? 'Vendors you sent this to can reply until the deadline.' : 'No vendor sent a quote.'} />}
        {quotes.map((q) => <QuoteCard key={q.id} q={q} kind={rfq.kind} name={names[q.vendorId] || 'Vendor'} canAccept={rfq.state === 'open' && !accepted} onAccept={setConfirm} />)}
      </Section>
      <Dialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title="Accept this quote?" actions={<><Button variant="secondary" full onClick={() => setConfirm(null)}>Cancel</Button><Button full disabled={busy} onClick={accept}>{busy ? 'Accepting…' : 'Accept'}</Button></>}>
        {confirm && <p>You are accepting {names[confirm.vendorId] || 'this vendor'}'s quote for {money(confirm.totalMinor, confirm.currency)}. The other quotes close, and the agreed terms are frozen.</p>}
      </Dialog>
    </Screen>
  )
}

/* ================= VENDOR: SUBMIT / REVISE A QUOTE (F-RFQ-02) ================= */
export function RemoteVendorRfq({ params = {} }) {
  const nav = useNav()
  const { toast } = useApp()
  const mine = useLoad(() => authService.listMyVendors(), [])
  const { loading, error, data, reload } = useLoad(() => authService.listRfqQuotes(params.id), [params.id])
  const [f, setF] = useState({ total: '', scope: '', inclusions: '', exclusions: '', validUntil: '', lineDesc: '', lineQty: '1', linePrice: '', windowId: '' })
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrs((x) => ({ ...x, [k]: '' })) }
  // A booking RFQ names a listing; the quote must then carry a slot from that listing's capacity (the backend refuses to book without one).
  const listingId = text(data?.rfq?.requirements?.listingId)
  const capacity = useLoad(() => (listingId ? authService.listListingCapacity(listingId) : Promise.resolve({ ok: true, windows: [] })), [listingId])

  if ((loading && !data) || mine.loading) return <Screen title="RFQ"><Loading variant="detail" /></Screen>
  if (error) return <Screen title="RFQ"><ErrorBox message={error} onRetry={reload} /></Screen>
  if (mine.error) return <Screen title="RFQ"><ErrorBox message={mine.error} onRetry={mine.reload} /></Screen>
  const { rfq, quotes } = data
  const vendorId = mine.data?.vendors?.[0]?.id
  const req = rfq.requirements || {}
  const goods = rfq.kind === 'goods'
  const own = quotes[0] // a vendor only ever sees its own quote
  const list = (v) => v.split(',').map((x) => x.trim()).filter(Boolean)
  const windows = (capacity.data?.windows || []).filter((w) => Number(w.capacity) > Number(w.reserved))
  const slotZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const windowLabel = (w) => `${fmtWhen(w.startsAt)} to ${fmtWhen(w.endsAt)} (${Number(w.capacity) - Number(w.reserved)} free)`

  const submit = async () => {
    const e = {}
    const qty = Number(f.lineQty)
    if (goods) {
      if (!f.lineDesc.trim()) e.lineDesc = 'Describe the item'
      if (!Number.isInteger(qty) || qty < 1) e.lineQty = 'Whole quantity of 1 or more'
      if (!(Number(f.linePrice) >= 0) || f.linePrice === '') e.linePrice = 'Enter the unit price'
    } else if (!(Number(f.total) >= 0) || f.total === '') e.total = 'Enter your total price'
    const slot = windows.find((w) => w.id === f.windowId)
    if (listingId && !slot) e.windowId = 'Choose the time slot you can do this in'
    setErrs(e)
    if (Object.keys(e).length) return toast('Please complete the required fields', 'warn')
    const unitPriceMinor = rupeesToMinor(f.linePrice)
    const lines = goods ? [{ description: f.lineDesc.trim(), quantity: qty, unitPriceMinor, lineTotalMinor: unitPriceMinor * qty }] : undefined
    const body = {
      currency: 'INR', totalMinor: goods ? unitPriceMinor * qty : rupeesToMinor(f.total), ...(lines ? { lines } : {}),
      ...(f.scope.trim() ? { scope: f.scope.trim() } : {}), ...(list(f.inclusions).length ? { inclusions: list(f.inclusions) } : {}),
      ...(list(f.exclusions).length ? { exclusions: list(f.exclusions) } : {}),
      ...(slot ? { timeline: { slotStart: new Date(slot.startsAt).toISOString(), slotEnd: new Date(slot.endsAt).toISOString(), timeZone: slotZone, capacityId: slot.id } } : {}),
      ...(f.validUntil ? { validUntil: new Date(`${f.validUntil}T23:59:59`).toISOString() } : {}),
    }
    setBusy(true)
    setFailure('')
    const r = own ? await authService.reviseQuote(own.id, body) : await authService.submitQuote(rfq.id, { vendorId, ...body })
    setBusy(false)
    if (!r.ok) return setFailure(r.message)
    toast(own ? 'Quote revised' : 'Quote sent')
    reload()
  }
  const withdraw = async () => {
    const r = await authService.withdrawQuote(own.id)
    if (!r.ok) return toast(r.message, 'warn')
    toast('Quote withdrawn')
    reload()
  }
  const canQuote = rfq.state === 'open' && vendorId && (!own || own.state === 'submitted')

  return (
    <Screen title={rfqTitle(rfq)} subtitle={goods ? 'Goods RFQ' : 'Service RFQ'} right={<StateBadge map={RFQ_STATE} s={rfq.state} />} footer={canQuote ? <Button full size="lg" disabled={busy} onClick={submit}>{busy ? 'Sending…' : own ? 'Revise quote' : 'Send quote'}</Button> : undefined}>
      {failure && <Banner tone="red" title="Could not send">{failure}</Banner>}
      {!vendorId && <Banner tone="amber" title="Register your business first">You need a vendor account to answer RFQs.</Banner>}
      <Card>
        <KV rows={[['Scope', text(req.scope) || 'Not provided'], ['Quantity', text(req.quantity) || 'Not provided'], ['Budget', text(req.budget) || 'Not provided'], ['Timeline', text(req.timeline) || 'Not provided'], ['Quotes due', rfq.quoteDeadlineAt ? fmtWhen(rfq.quoteDeadlineAt) : 'Not set']]} />
      </Card>
      {own && <Section title="Your quote"><QuoteCard q={own} kind={rfq.kind} name="Your quote" canAccept={false} />{own.state === 'submitted' && rfq.state === 'open' && <Button variant="secondary" full onClick={withdraw}>Withdraw quote</Button>}{own.state === 'accepted' && <Button full onClick={() => nav.go('v_work')}>Go to Work</Button>}</Section>}
      {canQuote && (
        <Section title={own ? 'Revise your quote' : 'Your quote'}>
          {goods ? (
            <>
              <Input label="Item" required value={f.lineDesc} onChange={set('lineDesc')} error={errs.lineDesc} />
              <div className="flex gap-3"><Input label="Quantity" required inputMode="numeric" value={f.lineQty} onChange={set('lineQty')} error={errs.lineQty} /><Input label="Unit price (₹)" required inputMode="decimal" value={f.linePrice} onChange={set('linePrice')} error={errs.linePrice} /></div>
            </>
          ) : <Input label="Total price (₹)" required inputMode="decimal" value={f.total} onChange={set('total')} error={errs.total} />}
          {listingId && (
            <>
              {capacity.loading && <p className="text-xs text-ink-500">Loading your open time slots…</p>}
              {capacity.error && <ErrorBox message={capacity.error} onRetry={capacity.reload} />}
              {!capacity.loading && !capacity.error && windows.length === 0 && <Banner tone="amber" title="No free time slot">This request is for a booking on one of your listings, and that listing has no open capacity window, so a quote cannot be sent. Add a window to the listing first.</Banner>}
              {windows.length > 0 && <Select label="Time slot you can do it in" required hint="The customer books this slot if they accept your quote." value={f.windowId} error={errs.windowId} onChange={set('windowId')} options={[{ value: '', label: 'Choose a slot' }, ...windows.map((w) => ({ value: w.id, label: windowLabel(w) }))]} />}
            </>
          )}
          <Input label="Scope (optional)" textarea value={f.scope} onChange={set('scope')} />
          <Input label="Includes (comma separated, optional)" value={f.inclusions} onChange={set('inclusions')} />
          <Input label="Excludes (comma separated, optional)" value={f.exclusions} onChange={set('exclusions')} />
          <Input label="Quote valid until (optional)" type="date" min={new Date().toISOString().slice(0, 10)} value={f.validUntil} onChange={set('validUntil')} />
        </Section>
      )}
      {!canQuote && !own && rfq.state !== 'open' && <EmptyState icon={FileText} title="Not accepting quotes" body="This RFQ is no longer open." />}
    </Screen>
  )
}
