import { ChevronRight, ClipboardList, Clock, FileText, Plus, Receipt, Star, Store, UserRound } from 'lucide-react'
import { useNav } from '../nav.jsx'
import { Button, Stat } from '../ui.jsx'

const METRICS = [
  { key: 'bookings', label: 'Open bookings', icon: Clock, tone: 'violet', caption: 'View bookings', route: 'c_activity', params: { tab: 'bookings' } },
  { key: 'rfqs', label: 'Active RFQs', icon: ClipboardList, tone: 'rose', caption: 'View requests', route: 'c_activity', params: { tab: 'rfqs' } },
  { key: 'orders', label: 'Purchase orders', icon: Receipt, tone: 'amber', caption: 'View orders', route: 'c_orders' },
  { key: 'contracts', label: 'Contracts', icon: FileText, tone: 'emerald', caption: 'View contracts', route: 'c_activity', params: { tab: 'contracts' } },
]

const QUICK_ACTIONS = [
  [Store, 'Find a supplier', 'Suppliers and manufacturers', 'c_explore_suppliers'],
  [Star, 'My reviews', 'Ratings you have given', 'c_reviews'],
]

export function CustomerDashboardContent({ name, counts, loading, error }) {
  const nav = useNav()
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = name?.trim().split(/\s+/)[0] || 'Customer'
  const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(now)

  return (
    <div className="vv-admin-reference-dashboard vv-vendor-reference-dashboard vv-customer-reference-dashboard">
      <div className="vv-admin-reference-heading">
        <div>
          <p>Workspace overview · {today}</p>
          <h1>{greeting}, {firstName}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" icon={UserRound} onClick={() => nav.go('c_profile_edit')}>Edit profile</Button>
          <Button size="sm" icon={Plus} onClick={() => nav.go('c_rfq_new')}>Request a quotation</Button>
        </div>
      </div>
      {error || <div className="vv-admin-reference-kpis" aria-label="Your activity" aria-busy={loading || undefined}>
        {METRICS.map(({ key, label, icon, tone, caption, route, params }) => (
          <Stat key={key} label={label} icon={icon} tone={tone} value={counts?.[key] ?? '…'} caption={caption} onClick={() => nav.go(route, params)} />
        ))}
      </div>}
      <section className="vv-admin-reference-panel !p-0" aria-labelledby="customer-dashboard-actions">
        <div className="vv-admin-reference-panel-head">
          <div><h2 id="customer-dashboard-actions">Quick actions</h2></div>
        </div>
        <div className="vv-cdash-actions">
          {QUICK_ACTIONS.map(([Icon, title, description, route]) => (
            <button key={route} type="button" className="vv-cdash-action" onClick={() => nav.go(route)}>
              <span className="vv-cdash-action-icon"><Icon size={22} aria-hidden="true" /></span>
              <span className="vv-cdash-action-text"><b>{title}</b><small>{description}</small></span>
              <ChevronRight size={18} className="vv-cdash-action-arrow" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
