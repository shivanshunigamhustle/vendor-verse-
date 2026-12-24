/*
 * Real-API vendor listing management (F-VND-05, F-VND-06, F-VND-08): my listings,
 * create / edit, submit / pause / resume / unpublish, the publication checklist and
 * availability with capacity windows. Same file on web and mobile; used instead of
 * the seed-data screens when VITE_API_BASE_URL is set (see the registry, `live(...)`).
 *
 * Nothing here invents a value: a price the vendor does not give is saved as not
 * provided (or "on request" when they choose it), never as zero. A listing is a draft
 * and never public until it is submitted and approved. A publication gate the backend
 * cannot evaluate yet is shown as such and is not treated as met. The plan limit,
 * category attribute schema and photos are not enforced by the backend, so they are
 * not offered here.
 */
import { useCallback, useMemo, useRef, useState } from 'react'
import './listing-editor.css'
import { CalendarClock, ChevronDown, ChevronUp, Package, Plus } from 'lucide-react'
import { Badge, Banner, Button, Card, Dialog, EmptyState, Input, KV, Screen, Section, Segmented, Select, Toggle } from '../ui.jsx'
import { useApp } from '../store.jsx'
import { useNav } from '../nav.jsx'
import { authService } from '../services/authService.js'
import { DAYS, blankRange, emptyWeek, weekFromSchedule, availabilityBody, readAvailabilityRule } from '../../../../packages/shared/weekly-availability.js'
import { ErrorBox, Loading, fmtWhen, minorToText, priceLabel, useLoad } from './remote-discovery.jsx'

const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`
const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

const LISTING_STATE = {
  draft: ['Draft', 'gray'], pending_review: ['In review', 'blue'], approved: ['Approved', 'green'], changes_requested: ['Changes requested', 'amber'],
  rejected: ['Rejected', 'red'], paused: ['Paused', 'gray'], unpublished: ['Unpublished', 'gray'],
}
const GATE_LABEL = {
  account_state: 'Account in good standing', content_review: 'Content approved by review', subscription: 'Subscription access',
  category_verification: 'Category verification', required_fields_and_service_area: 'Required fields and a service area', no_holds: 'No active holds',
}

const StateBadge = ({ s }) => { const [label, tone] = LISTING_STATE[s] || [String(s).replace(/_/g, ' '), 'gray']; return <Badge tone={tone}>{label}</Badge> }
const text = (v) => (typeof v === 'string' && v.trim() ? v : null)

/** Price as the listing states it: a range, "on request" or "not provided" (F-DSC-05). */
const listingPrice = (l) => priceLabel(l.priceOnRequest ? { state: 'on_request' } : l.priceMinMinor === null && l.priceMaxMinor === null ? { state: 'not_provided' } : { state: 'stated', minMinor: l.priceMinMinor, maxMinor: l.priceMaxMinor, currency: l.priceCurrency, unit: l.priceUnit })

/** Prefer the active business when the owner has more than one. */
function useMyVendor() {
  const { me } = useApp()
  const mine = useLoad(() => authService.listMyVendors(), [])
  const vendors = mine.data?.vendors || []
  return { loading: mine.loading, error: mine.error, reload: mine.reload, vendor: vendors.find(v => v.id === me.vendorId) || vendors[0] || null }
}

/* ================= MY LISTINGS (F-VND-06) ================= */
export function RemoteVendorListings() {
  const nav = useNav()
  const mine = useMyVendor()
  const vendorId = mine.vendor?.id
  const [tab, setTab] = useState('all')
  const [expanded, setExpanded] = useState(null)
  const listings = useLoad(() => (vendorId ? authService.listVendorListings(vendorId) : Promise.resolve({ ok: true, listings: [] })), [vendorId])
  const add = <Button size="sm" icon={Plus} className="mr-2" onClick={() => nav.go('v_listing_edit')}>Add</Button>
  if (mine.loading) return <Screen title="My listings" back={false}><Loading /></Screen>
  if (mine.error) return <Screen title="My listings" back={false}><ErrorBox message={mine.error} onRetry={mine.reload} /></Screen>
  if (!vendorId) return <Screen title="My listings" back={false}><EmptyState icon={Package} title="Register your business first" body="You need a vendor account before you can create listings." /></Screen>
  const all = listings.data?.listings || []
  const groups = {
    live: (l) => l.contentState === 'approved',
    review: (l) => ['pending_review', 'changes_requested'].includes(l.contentState),
    other: (l) => ['draft', 'paused', 'unpublished', 'rejected'].includes(l.contentState),
  }
  const shown = all.filter((l) => tab === 'all' || groups[tab](l))
  return (
    <Screen title="My listings" subtitle="Manage your products and services" back={false} scrollClass="vv-account-clean" right={add}>
      <div className="vv-native-listings">
        <div className="vv-native-listings-business"><span>YOUR BUSINESS</span><h1>{mine.vendor.tradingName || mine.vendor.legalName || 'Your business'}</h1><p>Create and manage your products and services.</p></div>
        <button type="button" className="vv-native-listings-create" onClick={() => nav.go('v_listing_edit')}><Plus size={19}/> Create listing</button>
        <div className="vv-native-listings-heading"><h2>Your listings</h2><span>{all.length}</span></div>
        {listings.loading && !listings.data && <Loading />}
        {listings.error && <ErrorBox message={listings.error} onRetry={listings.reload} />}
        {listings.data && !all.length && <div className="vv-native-listings-empty"><span><Package size={24}/></span><h2>No listings yet</h2><p>Create your first listing to showcase what your business offers. It will start as a draft.</p></div>}
        {!!all.length && <div className="vv-native-listings-list">{all.map(item => <div className="vv-native-listings-item" key={item.id}><button type="button" className="vv-native-listings-row" aria-expanded={expanded === item.id} onClick={() => setExpanded(expanded === item.id ? null : item.id)}><span className="vv-native-listings-icon"><Package size={19}/></span><span className="vv-native-listings-copy"><strong>{item.title}</strong><small>{item.listingType === 'product' ? 'Product' : 'Service'} · {String(item.contentState || 'draft').replace(/_/g,' ')}</small></span>{expanded === item.id ? <ChevronUp size={19}/> : <ChevronDown size={19}/>}</button>{expanded === item.id && <div className="vv-native-listings-actions"><button type="button" onClick={() => nav.go('v_listing_edit', { id:item.id })}>Manage listing</button></div>}</div>)}</div>}
      </div>
      <div className="vv-desktop-listings">
      <div className="vv-account-intro"><div><span>YOUR CATALOGUE</span><h2>Everything you offer, in one place</h2><p>Keep your listings up to date and follow their review status.</p></div><strong>{all.length}<small>total listings</small></strong></div>
      <Segmented value={tab} onChange={setTab} options={[{ id: 'all', label: 'All', count: all.length }, { id: 'live', label: 'Approved', count: all.filter(groups.live).length }, { id: 'review', label: 'Review', count: all.filter(groups.review).length }, { id: 'other', label: 'Other', count: all.filter(groups.other).length }]} />
      <p className="text-xs text-ink-500">Approval is one of the publication checks. Open a listing's checklist to see its status.</p>
      {listings.loading && !listings.data && <Loading />}
      {listings.error && <ErrorBox message={listings.error} onRetry={listings.reload} />}
      {listings.data && !shown.length && <EmptyState icon={Package} title="No listings here" body="Create a listing. It stays a draft until you submit it and it is approved." action={<Button size="sm" onClick={() => nav.go('v_listing_edit')}>Add listing</Button>} />}
      <div className="vv-account-listings space-y-2.5">
        {shown.map((l) => (
          <Card key={l.id} onClick={() => nav.go('v_listing_edit', { id: l.id })}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="line-clamp-2 text-[15px] font-bold text-ink-900">{l.title}</p><p className="mt-0.5 text-sm font-semibold text-ink-700">{listingPrice(l)}</p><p className="text-xs text-ink-500">{l.listingType === 'product' ? 'Product' : 'Service'}</p></div>
              <StateBadge s={l.contentState} />
            </div>
          </Card>
        ))}
      </div>
      </div>
    </Screen>
  )
}

/* ================= ADD / EDIT A LISTING (F-VND-06) ================= */
const toMinor = (v) => Math.round(Number(v) * 100)
const fromMinor = (m) => (m === null || m === undefined ? '' : String(m / 100))

export function RemoteListingEdit({ params = {} }) {
  const nav = useNav()
  const app = useApp()
  const { toast } = app
  const mine = useMyVendor()
  const country = mine.vendor?.registrationCountry || 'IN'
  const existing = useLoad(() => (params.id ? authService.getListing(params.id) : Promise.resolve({ ok: true, listing: null })), [params.id])
  const categories = useLoad(() => authService.listCategories({ countryCode: country }), [country])
  const [categoryQuery, setCategoryQuery] = useState('')
  const [categoryOpen, setCategoryOpen] = useState(false)
  const key = useRef(newKey()) // one idempotency key per form, so a retry cannot create a second listing
  const [f, setF] = useState(null)
  const [errs, setErrs] = useState({})
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [confirm, setConfirm] = useState(null)
  const [savedId, setSavedId] = useState(null)

  const l = existing.data?.listing
  const id = params.id || savedId
  // Fill the form once the listing (or nothing, for a new one) is known.
  if (!f && !existing.loading && !existing.error) {
    setF(l
      ? { categoryId: l.categoryId, subcategoryId: l.subcategoryId || '', listingType: l.listingType, title: l.title, description: l.description || '', priceMode: l.priceOnRequest ? 'request' : l.priceMinMinor === null && l.priceMaxMinor === null ? 'none' : 'stated', min: fromMinor(l.priceMinMinor), max: fromMinor(l.priceMaxMinor), unit: l.priceUnit || '', timeZone: l.timeZone || deviceZone() }
      : { categoryId: '', subcategoryId: '', listingType: 'service', title: '', description: '', priceMode: 'none', min: '', max: '', unit: '', timeZone: deviceZone() })
  }
  if (mine.loading || existing.loading || !f) return <Screen title={params.id ? 'Edit listing' : 'Add listing'}><Loading /></Screen>
  if (existing.error) return <Screen title="Edit listing"><ErrorBox message={existing.error} onRetry={existing.reload} /></Screen>
  if (!mine.vendor) return <Screen title="Add listing"><EmptyState icon={Package} title="Register your business first" body="You need a vendor account before you can create listings." /></Screen>

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e })); setErrs((x) => ({ ...x, [k]: '' })) }
  const cats = categories.data?.categories || []
  const category = cats.find((c) => c.categoryId === f.categoryId)
  const filteredCats = cats.filter((c) => c.name.toLowerCase().includes(categoryQuery.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  if (category && !filteredCats.some((c) => c.categoryId === category.categoryId)) filteredCats.unshift(category)
  const state = l?.contentState

  const body = () => {
    const out = { title: f.title.trim(), timeZone: f.timeZone, ...(f.description.trim() ? { description: f.description.trim() } : {}) }
    if (f.priceMode === 'request') out.priceOnRequest = true
    else if (f.priceMode === 'stated') {
      out.priceOnRequest = false
      out.priceMinMinor = toMinor(f.min)
      out.priceMaxMinor = f.max !== '' ? toMinor(f.max) : toMinor(f.min)
      out.priceCurrency = 'INR'
      if (f.unit.trim()) out.priceUnit = f.unit.trim()
    }
    return out
  }
  const validate = () => {
    const e = {}
    if (!id && !f.categoryId) e.categoryId = 'Choose a category'
    if (f.title.trim().length < 5) e.title = 'Title must be at least 5 characters'
    if (f.priceMode === 'stated') {
      if (f.min === '' || !(Number(f.min) >= 0)) e.min = 'Enter the price'
      else if (f.max !== '' && Number(f.max) < Number(f.min)) e.max = 'The maximum cannot be below the minimum'
    }
    setErrs(e)
    return !Object.keys(e).length
  }

  /** Saves the draft (create or edit); returns the listing id, or null when it failed. */
  const save = async () => {
    if (!validate()) { toast('Please complete the required fields', 'warn'); return null }
    setBusy(true)
    setFailure('')
    const r = id
      ? await authService.updateListing(id, body())
      : await authService.createListing(mine.vendor.id, { categoryId: f.categoryId, ...(f.subcategoryId ? { subcategoryId: f.subcategoryId } : {}), listingType: f.listingType, ...body() }, key.current)
    setBusy(false)
    if (!r.ok) { setFailure(r.message); return null }
    setSavedId(r.listing.id)
    return r.listing.id
  }
  const saveDraft = async () => {
    const lid = await save()
    if (!lid) return
    toast('Saved')
    if (!id) nav.replace('v_listing_edit', { id: lid })
    else existing.reload()
  }
  const submit = async () => {
    const lid = await save()
    if (!lid) return
    setBusy(true)
    const r = await authService.listingTransition(lid, 'submit')
    setBusy(false)
    if (!r.ok) return setFailure(`${r.message} Your changes are saved as a draft.`)
    toast('Submitted for review')
    nav.replace('v_listing_gate', { listingId: lid })
  }
  const transition = (t, done) => async () => {
    setConfirm(null)
    setBusy(true)
    setFailure('')
    const r = await authService.listingTransition(id, t)
    setBusy(false)
    if (!r.ok) return setFailure(r.message)
    toast(done)
    existing.reload()
  }

  const canSubmit = !state || ['draft', 'changes_requested'].includes(state)
  return (
    <Screen
      title={id ? 'Edit listing' : 'Add listing'}
      subtitle={state ? undefined : 'Saved as a draft until you submit it'}
      right={state ? <StateBadge s={state} /> : undefined}
      footer={<div className="vv-listing-footer"><Button variant="secondary" disabled={busy} onClick={saveDraft}>{busy ? 'Saving…' : state && !canSubmit ? 'Save changes' : 'Save draft'}</Button>{canSubmit && <Button disabled={busy} onClick={submit}>Submit for review</Button>}</div>}
    >
      <div className="vv-listing-editor">
      {failure && <Banner tone="red" title="Could not save">{failure}</Banner>}
      {state === 'approved' && <Banner tone="amber" title="This listing is live">Editing it sends it back to review. It stays hidden from customers until it is approved again.</Banner>}
      {state === 'changes_requested' && <Banner tone="amber" title="Changes requested">Update the listing, then submit it again.</Banner>}
      {categories.error && <ErrorBox message={categories.error} onRetry={categories.reload} />}
      <div className="vv-listing-section"><div className="vv-listing-section-heading"><span>01</span><div><h3>Category & type</h3><p>Choose the closest match for your offering.</p></div></div>
      {id
        ? <Card><KV rows={[['Category', category?.name || 'Fixed when the listing was created'], ['Type', f.listingType === 'product' ? 'Product' : 'Service']]} /></Card>
        : (
          <>
            <Input label="Search available categories" placeholder="e.g. plumbing, catering, hardware" value={categoryQuery} onChange={(e) => setCategoryQuery(e.target.value)} />
            <div className="vv-category-picker" onKeyDown={(event) => { if (event.key === 'Escape') { setCategoryOpen(false); event.currentTarget.querySelector('button')?.focus() } }}>
              <span className="vv-category-label" id="listing-category-label">Category <span aria-hidden="true">*</span></span>
              <button type="button" className="vv-category-trigger" aria-labelledby="listing-category-label listing-category-value" aria-expanded={categoryOpen} aria-controls="listing-category-options" aria-invalid={Boolean(errs.categoryId)} disabled={categories.loading || !cats.length} onClick={() => setCategoryOpen((open) => !open)}><span id="listing-category-value">{category?.name || (categories.loading ? 'Loading?' : cats.length ? 'Choose a category' : 'No categories available')}</span><span aria-hidden="true">{categoryOpen ? '?' : '?'}</span></button>
              {errs.categoryId && <p className="vv-category-error" role="alert">{errs.categoryId}</p>}
              {categoryOpen && <div className="vv-category-options" id="listing-category-options" aria-label="Available categories">{filteredCats.length ? filteredCats.map((c) => <button type="button" key={c.categoryId} className={c.categoryId === f.categoryId ? 'is-selected' : ''} aria-pressed={c.categoryId === f.categoryId} onClick={() => { setF((x) => ({ ...x, categoryId: c.categoryId, subcategoryId: '' })); setErrs((x) => ({ ...x, categoryId: '' })); setCategoryOpen(false) }}>{c.name}</button>) : <p className="vv-category-empty">No matching categories. Try another search.</p>}</div>}
            </div>
            {!categories.loading && !categories.error && <p className="vv-listing-hint">{cats.length ? `${filteredCats.length} of ${cats.length} available categories shown for your business country.` : 'No active categories are available for your business country yet. Contact an administrator to add one.'}</p>}
            {category?.subcategories?.length > 0 && <Select label="Subcategory (optional)" value={f.subcategoryId} onChange={set('subcategoryId')} options={[{ value: '', label: 'None' }, ...category.subcategories.map((s) => ({ value: s.subcategoryId, label: s.name }))]} />}
            <Segmented value={f.listingType} onChange={(v) => setF((x) => ({ ...x, listingType: v }))} options={[{ id: 'service', label: 'Service' }, { id: 'product', label: 'Product' }]} />
          </>
        )}
      </div>
      <div className="vv-listing-section"><div className="vv-listing-section-heading"><span>02</span><div><h3>Listing details</h3><p>Describe your product or service.</p></div></div>
      <Input label="Title" required placeholder="e.g. Kitchen pipe leak repair" value={f.title} onChange={set('title')} error={errs.title} />
      <Input label="Description (optional)" textarea value={f.description} onChange={set('description')} />
      </div>
      <div className="vv-listing-section"><div className="vv-listing-section-heading"><span>03</span><div><h3>Pricing & availability</h3><p>Tell customers how you price your work.</p></div></div>
      <Segmented value={f.priceMode} onChange={(v) => setF((x) => ({ ...x, priceMode: v }))} options={[...(l && (l.priceOnRequest || l.priceMinMinor !== null || l.priceMaxMinor !== null) ? [] : [{ id: 'none', label: 'No price' }]), { id: 'stated', label: 'Price' }, { id: 'request', label: 'On request' }]} />
      {f.priceMode === 'none' && <p className="text-xs text-ink-500">Customers will see "Price not provided".</p>}
      {f.priceMode === 'request' && <p className="text-xs text-ink-500">Customers will see "Price on request".</p>}
      {f.priceMode === 'stated' && (
        <div className="space-y-3">
          <div className="flex gap-3"><Input label="From (₹)" required inputMode="decimal" value={f.min} onChange={set('min')} error={errs.min} /><Input label="To (₹, optional)" inputMode="decimal" value={f.max} onChange={set('max')} error={errs.max} /></div>
          <Input label="Per (optional)" placeholder="e.g. hour, piece" value={f.unit} onChange={set('unit')} />
        </div>
      )}
      <Input label="Time zone" hint="Used for availability and booking times." value={f.timeZone} onChange={set('timeZone')} />
      </div>
      {id && (
        <Section title="More">
          <div className="space-y-2">
            <Button full variant="secondary" onClick={() => nav.go('v_avail', { id })}>Availability and capacity</Button>
            <Button full variant="secondary" onClick={() => nav.go('v_listing_gate', { listingId: id })}>Publication checklist</Button>
            {state === 'approved' && <Button full variant="secondary" disabled={busy} onClick={() => setConfirm('pause')}>Pause listing</Button>}
            {state === 'paused' && <Button full variant="secondary" disabled={busy} onClick={transition('resume', 'Listing resumed')}>Resume listing</Button>}
            {['approved', 'paused'].includes(state) && <Button full variant="secondary" disabled={busy} onClick={() => setConfirm('unpublish')}>Unpublish listing</Button>}
          </div>
        </Section>
      )}
      </div>
      <Dialog open={Boolean(confirm)} onClose={() => setConfirm(null)} title={confirm === 'pause' ? 'Pause this listing?' : 'Unpublish this listing?'} actions={<><Button variant="secondary" full onClick={() => setConfirm(null)}>Keep it</Button><Button full onClick={transition(confirm, confirm === 'pause' ? 'Listing paused' : 'Listing unpublished')}>{confirm === 'pause' ? 'Pause' : 'Unpublish'}</Button></>}>
        <p>{confirm === 'pause' ? 'Customers cannot find or book it until you resume it.' : 'Customers will no longer see it. The server decides whether it can be published again.'}</p>
      </Dialog>
    </Screen>
  )
}

/* ================= PUBLICATION CHECKLIST (F-VND-05) ================= */
export function RemoteListingGate({ params = {} }) {
  const nav = useNav()
  const mine = useMyVendor()
  const vendorId = mine.vendor?.id
  const gates = useLoad(() => (vendorId ? authService.getPublicationGates(vendorId, params.listingId) : Promise.resolve({ ok: true, gates: null })), [vendorId, params.listingId])
  if (mine.loading || (gates.loading && !gates.data)) return <Screen title="Publication checklist"><Loading /></Screen>
  if (mine.error || gates.error) return <Screen title="Publication checklist"><ErrorBox message={mine.error || gates.error} onRetry={mine.error ? mine.reload : gates.reload} /></Screen>
  if (!vendorId) return <Screen title="Publication checklist"><EmptyState icon={Package} title="Register your business first" body="Gates are checked for your vendor account." /></Screen>
  const g = gates.data.gates
  const met = g.gates.filter((x) => x.met === true).length
  return (
    <Screen title="Publication checklist" subtitle={`${met} of ${g.gates.length} gates met`}>
      <Banner tone={g.canPublish ? 'green' : 'amber'} title={g.canPublish ? 'Publication checks met' : 'Publication checks incomplete'}>Checks are updated from current account and listing information. Checks that cannot yet be evaluated do not pass this checklist.</Banner>
      <div className="space-y-2.5">
        {g.gates.map((x) => (
          <Card key={x.id}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="text-[15px] font-bold text-ink-900">{GATE_LABEL[x.id] || x.id.replace(/_/g, ' ')}</p><p className="mt-0.5 text-xs text-ink-500">{x.detail}</p></div>
              {x.met === true ? <Badge tone="green">Met</Badge> : x.met === false ? <Badge tone="red">Not met</Badge> : <Badge tone="gray">Cannot be checked yet</Badge>}
            </div>
          </Card>
        ))}
      </div>
      <div className="space-y-2"><Button full variant="secondary" onClick={() => nav.go('v_listings')}>Manage listings</Button><Button full variant="secondary" onClick={() => nav.go('v_verify')}>Business verification</Button><Button full variant="secondary" onClick={() => nav.go('v_areas')}>Manage service areas</Button><Button full variant="secondary" onClick={() => nav.go('v_sub')}>Subscription & plans</Button></div>
    </Screen>
  )
}

/* ================= AVAILABILITY AND CAPACITY (F-VND-08) ================= */

export function RemoteAvailability({ params = {} }) {
  const app = useApp()
  const { toast } = app
  const country = (app.locale ?? app.loc ?? {}).country || 'IN'
  const mine = useMyVendor()
  const vendorId = mine.vendor?.id
  const all = useLoad(() => (vendorId ? authService.listVendorListings(vendorId) : Promise.resolve({ ok: true, listings: [] })), [vendorId])
  const [pick, setPick] = useState(params.id || '')
  const listingId = pick || (all.data?.listings?.length === 1 ? all.data.listings[0].id : '')
  if (mine.loading || (all.loading && !all.data)) return <Screen title="Availability"><Loading /></Screen>
  if (mine.error || all.error) return <Screen title="Availability"><ErrorBox message={mine.error || all.error} onRetry={mine.error ? mine.reload : all.reload} /></Screen>
  const listings = all.data?.listings || []
  if (!vendorId || !listings.length) return <Screen title="Availability"><EmptyState icon={CalendarClock} title="No listing yet" body="Create a listing first. Availability and capacity belong to a listing." /></Screen>
  return (
    <Screen title="Availability" subtitle="When customers can book you" scrollClass="vv-account-clean">
      <div className="vv-account-intro"><div><span>YOUR SCHEDULE</span><h2>Set your working hours</h2><p>Choose when customers can book and manage capacity for each listing.</p></div></div>
      {listings.length > 1 && <Select label="Listing" value={listingId} onChange={(e) => setPick(e.target.value)} options={[{ value: '', label: 'Choose a listing' }, ...listings.map((x) => ({ value: x.id, label: x.title }))]} />}
      {listingId
        ? <AvailabilityEditor key={listingId} listing={listings.find((x) => x.id === listingId)} toast={toast} country={country} />
        : <p className="text-sm text-ink-500">Choose a listing to set its hours.</p>}
    </Screen>
  )
}

function AvailabilityEditor({ listing, toast, country }) {
  const rule = useLoad(() => authService.getListingAvailability(listing.id), [listing.id])
  const category = useLoad(() => authService.getCategory(listing.categoryId, { countryCode: country }), [listing.categoryId, country])
  const windows = useLoad(() => authService.listListingCapacity(listing.id), [listing.id])
  const [f, setF] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [win, setWin] = useState(null)

  const models = category.data?.category?.configuration?.availabilityModels
  const modelList = Array.isArray(models) ? models.map((m) => (typeof m === 'string' ? m : m.code || m.id || m.name)).filter(Boolean) : models && typeof models === 'object' ? Object.keys(models) : []
  if (!f && !rule.loading && !rule.error) {
    const r = rule.data?.availability
    const week = weekFromSchedule(r?.weeklySchedule)
    setF({ model: r?.availabilityModel || '', timeZone: r?.timeZone || listing.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone, week, saved: Boolean(r), validFrom: r?.validFrom || null, validTo: r?.validTo || null })
  }
  if (rule.error) return <ErrorBox message={rule.error} onRetry={rule.reload} />
  if (!f || category.loading) return <Loading />

  const setDay = (k, patch) => setF((x) => ({ ...x, week: { ...x.week, [k]: { ...x.week[k], ...patch } } }))
  const saveRule = async () => {
    if (busy) return
    const parsed = availabilityBody(f.model, f.timeZone, f.week, f)
    if (parsed.error) return setFailure(parsed.error)
    setBusy(true)
    setFailure('')
    const r = await authService.saveListingAvailability(listing.id, parsed.body)
    setBusy(false)
    if (!r.ok) return setFailure(r.message)
    const checked = readAvailabilityRule({ rule:r.availability })
    if (checked.error || !checked.rule) { setF(null); rule.reload(); return }
    setF((x) => ({ ...x, week:weekFromSchedule(checked.rule.weeklySchedule), validFrom:checked.rule.validFrom, validTo:checked.rule.validTo, saved: true }))
    toast('Availability saved')
  }
  const clearRule = async () => {
    const r = await authService.clearListingAvailability(listing.id)
    if (!r.ok) return setFailure(r.message)
    setF({ model: f.model, timeZone: f.timeZone, week: emptyWeek(), validFrom:null, validTo:null, saved: false })
    toast('Availability cleared')
  }
  const addWindow = async () => {
    if (!win.startsAt || !win.endsAt || !(win.startsAt < win.endsAt)) return toast('Choose a start before the end', 'warn')
    if (!Number.isInteger(Number(win.capacity)) || Number(win.capacity) < 0) return toast('Capacity must be a whole number', 'warn')
    const r = await authService.addListingCapacity(listing.id, { startsAt: new Date(win.startsAt).toISOString(), endsAt: new Date(win.endsAt).toISOString(), capacity: Number(win.capacity) })
    if (!r.ok) return setFailure(r.message)
    setWin(null)
    toast('Capacity window added')
    windows.reload()
  }
  const removeWindow = async (id) => {
    const r = await authService.removeListingCapacity(listing.id, id)
    if (!r.ok) return setFailure(r.message)
    toast('Window removed')
    windows.reload()
  }

  return (
    <div className="space-y-3">
      {failure && <Banner tone="red" title="Could not save">{failure}</Banner>}
      {category.error && <Banner tone="amber" title="Availability models not loaded">{category.error}</Banner>}
      <Section title="Weekly hours">
        <Card className="space-y-3">
          <Select label="Availability model" required disabled={busy} value={f.model} onChange={(e) => setF((x) => ({ ...x, model: e.target.value }))} options={[{ value: '', label: modelList.length ? 'Choose a model' : 'This category has no availability model configured' }, ...modelList.map((m) => ({ value: m, label: String(m).replace(/_/g, ' ') }))]} />
          <Input label="Time zone" disabled={busy} value={f.timeZone} onChange={(e) => setF((x) => ({ ...x, timeZone: e.target.value }))} />
          {(f.validFrom || f.validTo) && <p className="text-sm text-ink-500">{f.validFrom ? `Valid from ${f.validFrom}` : ''}{f.validFrom && f.validTo ? ' ? ' : ''}{f.validTo ? `Valid until ${f.validTo}` : ''}</p>}
          <p className="text-sm text-ink-500">Add separate time ranges for breaks. Times use the selected time zone.</p>
          {DAYS.map(([k, label]) => (
            <div key={k} className="space-y-2 border-b border-ink-100 py-2">
              <Toggle label={label} on={f.week[k].enabled} onChange={(v) => { if (!busy) setDay(k, { enabled:v, ranges:f.week[k].ranges.length ? f.week[k].ranges : [blankRange()] }) }} />
              {f.week[k].enabled && <>
                {f.week[k].ranges.map((range,index) => <div key={index} className="space-y-1">
                  <div className="flex gap-3"><Input label={`${label} range ${index + 1} from`} type="time" disabled={busy} value={range.start} onChange={(e) => setF(x => ({ ...x, week:{ ...x.week, [k]:{ ...x.week[k], ranges:x.week[k].ranges.map((item,i) => i === index ? { ...item, start:e.target.value } : item) } } }))} /><Input label={`${label} range ${index + 1} to`} type="time" disabled={busy} value={range.end} onChange={(e) => setF(x => ({ ...x, week:{ ...x.week, [k]:{ ...x.week[k], ranges:x.week[k].ranges.map((item,i) => i === index ? { ...item, end:e.target.value } : item) } } }))} /></div>
                  <button type="button" disabled={busy} aria-label={`Remove ${label} range ${index + 1}`} className="text-sm font-semibold text-brand-700 underline" onClick={() => setF(x => { const ranges=x.week[k].ranges.filter((_,i) => i !== index); return { ...x, week:{ ...x.week, [k]:{ enabled:ranges.length > 0, ranges } } } })}>Remove time range</button>
                </div>)}
                <button type="button" disabled={busy} aria-label={`Add ${label} time range`} className="text-sm font-semibold text-brand-700 underline" onClick={() => setF(x => ({ ...x, week:{ ...x.week, [k]:{ ...x.week[k], ranges:[...x.week[k].ranges, blankRange()] } } }))}>Add time range</button>
              </>}
            </div>
          ))}
          <div className="flex gap-2"><Button full disabled={busy} onClick={saveRule}>{busy ? 'Saving…' : 'Save hours'}</Button>{f.saved && <Button full variant="secondary" disabled={busy} onClick={clearRule}>Clear</Button>}</div>
        </Card>
      </Section>
      <Section title="Capacity windows" action="Add" onAction={() => setWin({ startsAt: '', endsAt: '', capacity: '1' })}>
        {windows.loading && !windows.data && <Loading />}
        {windows.error && <ErrorBox message={windows.error} onRetry={windows.reload} />}
        {windows.data && !windows.data.windows.length && <EmptyState icon={CalendarClock} title="No capacity windows" body="Instant booking and quotes for a booking need a window with free capacity." />}
        {windows.data?.windows.map((w) => (
          <Card key={w.id}>
            <p className="text-sm font-bold text-ink-900">{fmtWhen(w.startsAt)} to {fmtWhen(w.endsAt)}</p>
            <p className="text-xs text-ink-500">{w.reserved} of {w.capacity} reserved</p>
            <Button className="mt-2" size="sm" variant="secondary" onClick={() => removeWindow(w.id)}>Remove</Button>
          </Card>
        ))}
      </Section>
      <Dialog open={Boolean(win)} onClose={() => setWin(null)} title="Add capacity window" actions={<><Button variant="secondary" full onClick={() => setWin(null)}>Cancel</Button><Button full onClick={addWindow}>Add</Button></>}>
        {win && <div className="space-y-3"><Input label="Starts" type="datetime-local" value={win.startsAt} onChange={(e) => setWin({ ...win, startsAt: e.target.value })} /><Input label="Ends" type="datetime-local" value={win.endsAt} onChange={(e) => setWin({ ...win, endsAt: e.target.value })} /><Input label="Jobs at the same time" inputMode="numeric" value={win.capacity} onChange={(e) => setWin({ ...win, capacity: e.target.value })} /></div>}
      </Dialog>
    </div>
  )
}
