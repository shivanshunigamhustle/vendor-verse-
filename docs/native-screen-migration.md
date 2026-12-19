# Native app migration inventory

The former `apps/mobile` mockup was removed; its screen registry and reference documents are preserved in `docs/archive/mobile-mockup/`. The inventory below is historical and does not assert native parity.

The user selected `apps/native` (React Native/Expo) as the Android and iOS destination and `apps/mobile` as the existing screen reference. The native agent follow-up page pages through recorded dated activities, with upcoming dates first and past dates afterward, and can search names, activity types and notes on the current page; completion is not tracked. Each registered mockup screen is listed below so it can be assessed and migrated. A mockup screen may contain sample data or later-phase/open scope; its presence does not authorize implementing that scope. The feature spec and decisions log remain authoritative.

`Partial` identifies a related native flow, not complete parity. `Not assessed` means no screen-by-screen comparison has been completed, not necessarily that no related native UI exists. Several mockup IDs represent states of one native screen.

| Mockup ID | Role | Mockup screen | Native assessment |
|---|---|---|---|
| `splash` | auth | Splash | Not assessed |
| `welcome` | auth | Welcome & language | Not assessed |
| `login` | auth | Log in (phone / email) | Not assessed |
| `otp` | auth | OTP & admin MFA | Not assessed |
| `register` | auth | Create account (one identity) | Not assessed |
| `acct_state` | shared | Account states | Not assessed |
| `vision` | shared | Product vision & roadmap | Not assessed |
| `fees` | shared | Pricing & fees — who pays what | Not assessed |
| `invoice` | shared | Tax invoice | Not assessed |
| `flows` | shared | User flows & screen inventory | Not assessed |
| `c_home` | customer | Home | Partial - native home introduces industries and shows a role-filtered grid of live vendors with labeled category artwork, with a shared location and notification header. |
| `c_location` | customer | Country · state · city picker | Not assessed |
| `c_location_wait` | customer | City not live — waitlist | Not assessed |
| `c_categories` | customer | All industries & categories | Partial - native directory supports grid and list browsing with loading placeholders |
| `c_cat_suggest` | customer | Suggest a category | Not assessed |
| `c_dash` | customer | My dashboard | Partial - native dashboard shortcuts |
| `c_listing_trade` | customer | Supplier listing — trade details | Not assessed |
| `c_explore_suppliers` | customer | Search — suppliers & manufacturers | Not assessed |
| `c_book_instant` | customer | Instant booking | Partial - instant booking |
| `c_contract_new` | customer | Propose a contract | Not assessed |
| `c_contract` | customer | Contract — terms, e-sign, milestones | Not assessed |
| `c_pay` | customer | Checkout & escrow | Not assessed |
| `c_payments` | customer | Payments, methods & invoices | Not assessed |
| `c_pay_fx` | customer | Checkout — foreign currency (FX shown) | Not assessed |
| `c_refund` | customer | Request a refund | Not assessed |
| `c_refund_view` | customer | Refund status | Not assessed |
| `c_wallet` | customer | Wallet & top-up | Not assessed |
| `c_category` | customer | Category detail | Not assessed |
| `c_explore` | customer | Search, filters & ranking | Partial - native Explore has a branded header, category cards and vendor type filters; ranking remains incomplete. |
| `c_explore_err` | customer | Search — error / offline state | Not assessed |
| `c_listing` | customer | Listing detail | Partial - native listing detail |
| `c_listing_nodata` | customer | Listing — missing data labels | Not assessed |
| `c_vendor` | customer | Vendor profile | Partial - native vendor profile |
| `c_saved` | customer | Favorites & compare (3) | Partial - native saved vendors support search, profile access and removal; comparison is unavailable |
| `c_activity` | customer | Activity: bookings & RFQs | Partial - native activity |
| `c_book_new` | customer | Request a booking | Partial - one-off booking |
| `c_booking` | customer | Booking detail & timeline | Partial - customer booking detail |
| `c_booking_done` | customer | Booking — confirm completion (7 days) | Not assessed |
| `c_book_modify` | customer | Request booking change | Not assessed |
| `c_conflict` | customer | Conflicting confirmations | Not assessed |
| `c_rfq_new` | customer | Create RFQ | Partial - single-listing RFQ |
| `c_rfq` | customer | RFQ, quotes & atomic accept | Partial - customer RFQ and quotes |
| `c_work_order` | customer | Work order | Not assessed |
| `v_work_order` | vendor | Work order (vendor) | Partial - native vendor list and lifecycle actions |
| `c_rfq_open` | customer | RFQ — accepted terms snapshot | Not assessed |
| `c_rfq_none` | customer | RFQ — no quotes received | Not assessed |
| `c_rfq_edit` | customer | Edit RFQ (revision) | Not assessed |
| `messages` | shared | Messages (customer & vendor) | Partial - conversations |
| `chat` | shared | Chat — linked, private | Partial - messages |
| `notifications` | shared | Notifications | Partial - paged inbox, server-wide unread count and mark all read; live integration remains unverified. |
| `c_review` | customer | Rate a vendor (eligible only) | Partial - native supported completed transactions |
| `c_review_no` | customer | Review — not eligible | Not assessed |
| `c_report` | customer | Report / raise an issue | Not assessed |
| `c_cases` | customer | Support cases | Partial - native case and report reads |
| `c_case` | customer | Case status & evidence | Partial - native status and appeals; evidence missing |
| `c_profile` | customer | Profile & mode switch | Partial - account profile |
| `c_profile_edit` | customer | Profile — individual / business | Not assessed |
| `c_settings` | customer | Notifications, privacy & sessions | Partial - notification preferences and other-device session revocation supported |
| `c_delete` | customer | Delete account | Partial - request and cancellation supported; fulfilment is not automated |
| `v_dash` | vendor | Dashboard | Partial - native business activity counts |
| `v_register` | vendor | Onboarding wizard — choose type | Partial - native vendor setup |
| `v_register_mfr` | vendor | Onboarding — manufacturer path | Not assessed |
| `v_register_svc` | vendor | Onboarding — service provider path | Not assessed |
| `v_verify` | vendor | Verification status | Partial - existing evidence and review requests; upload missing |
| `v_roles` | vendor | Vendor roles — add, status, remove | Not assessed |
| `v_listings` | vendor | My listings & plan limit | Partial - native listing management |
| `v_listing_gate` | vendor | Publication checklist (6 gates) | Partial - native checklist |
| `v_listing_edit` | vendor | Add / edit listing | Partial - native listing edit |
| `v_areas` | vendor | Service areas | Partial - native business-level city, pincode, region, country, radius and remote declarations; customers can optionally enter coordinates for listing radius matches; listing-specific coverage remains unavailable |
| `v_avail` | vendor | Availability | Partial - native weekly hours support multiple non-overlapping daily ranges, and capacity windows are editable |
| `v_work` | vendor | Work: bookings & RFQs | Partial - direct bookings only |
| `v_booking` | vendor | Booking request & actions | Partial - direct and accepted-quote bookings with vendor actions, occurrence cancellation and decisions on customer change requests; proposing changes remains |
| `v_booking_mod` | vendor | Booking — change requested | Partial - native inbox shows open proposed terms and lets vendors accept or decline eligible customer requests; proposing changes remains |
| `v_rfq` | vendor | Submit / revise quotation | Partial - native requests and supported quotes; multi-line revisions need web |
| `v_sub` | vendor | Subscription & billing events | Partial - native shows the selected business's subscription and lead usage; billing events are unavailable. |
| `v_plans` | vendor | Compare plans (sample) | Partial - native displays the live plan catalog and entitlements; paid checkout is unavailable. |
| `v_sponsor` | vendor | Sponsored visibility | Not assessed |
| `v_reviews` | vendor | Customer reviews | Partial - native published reviews and responses |
| `v_cases` | vendor | Moderation & appeals | Not assessed |
| `v_perf` | vendor | Performance metrics | Not assessed |
| `v_buy` | customer | Buy — from vendors & companies (vendor owner, Customer mode) | Not assessed |
| `v_more` | vendor | More | Not assessed |
| `v_profile` | vendor | Business profile | Partial - native profile editing |
| `v_public` | vendor | Public profile & trust | Not assessed |
| `v_contract` | vendor | Contract — respond, counter, sign | Not assessed |
| `v_payouts` | vendor | Earnings, payouts & commission | Not assessed |
| `v_checkout` | vendor | Plan checkout — tax, coupon, proration | Partial - native explains checkout is unavailable and returns to plans; no payment or plan change occurs. |
| `v_checkout_down` | vendor | Plan change — scheduled downgrade | Not assessed |
| `v_refunds` | vendor | Refund requests & bank verification | Not assessed |
| `a_home` | agent | Home & pipeline | Partial - native sales dashboard with linked pipeline metrics, conversion progress, recent lead updates and work shortcuts |
| `a_leads` | agent | Prospective vendors | Partial - searchable native assigned lead list with status and updated date; API returns the latest 100 |
| `a_lead` | agent | Lead detail | Partial - native lead details |
| `a_lead_new` | agent | Add lead | Partial - native lead creation |
| `a_log` | agent | Log call / message / visit | Partial - native activity logging |
| `a_followups` | agent | Follow-ups | Partial - native follow-ups |
| `a_onboard` | agent | Assisted onboarding (consent) | Not assessed |
| `a_perf` | agent | Conversion performance | Partial - native performance with conversion progress, follow-up activity context and lead shortcuts |
| `a_profile` | agent | Profile | Partial - role-specific agent profile links to personal details, settings, permissions, tasks and commissions; account removal is not available |
| `ad_dash` | admin | Dashboard | Not assessed |
| `ad_approvals` | admin | Operational queues | Not assessed |
| `ad_vendors` | admin | Verification queue | Not assessed |
| `ad_role_reviews` | admin | Vendor role reviews | Not assessed |
| `ad_role_defs` | admin | Vendor roles catalogue | Not assessed |
| `ad_vendor` | admin | Review vendor evidence | Not assessed |
| `ad_listings` | admin | Listing review queue | Partial - native Super Admin can page through listing, duplicate and profile-image queues; live integration remains unverified. |
| `ad_listing` | admin | Review listing & duplicates | Partial - native supports reasoned listing, media, duplicate and profile-image decisions; live integration remains unverified. |
| `ad_cases` | admin | Trust & support cases | Not assessed |
| `ad_case` | admin | Resolve case | Not assessed |
| `ad_reviews` | admin | Review moderation & appeals | Not assessed |
| `ad_subs` | admin | Subscription monitoring | Not assessed |
| `ad_sub` | admin | Billing investigation | Not assessed |
| `ad_sponsored` | admin | Sponsored campaigns | Not assessed |
| `ad_users` | admin | Users | Not assessed |
| `ad_user` | admin | User & account state | Not assessed |
| `ad_roles` | admin | Roles & permissions (RBAC) | Not assessed |
| `ad_categories` | admin | Categories & workflows | Not assessed |
| `ad_category` | admin | Category configuration | Not assessed |
| `ad_plans` | admin | Plans & entitlements | Not assessed |
| `ad_settings` | admin | Platform settings | Not assessed |
| `ad_analytics` | admin | Analytics | Not assessed |
| `ad_audit` | admin | Audit log | Not assessed |
| `ad_agents` | admin | Sales agents | Not assessed |
| `ad_agent` | admin | Agent detail | Not assessed |
| `ad_cfg` | admin | Open configuration register | Not assessed |
| `ad_geo` | admin | Geo rollout manager | Not assessed |
| `c_product` | customer | Product — MOQ, tiers, delivery | Not assessed |
| `c_rfq_goods` | customer | Goods RFQ — quantity, specs, delivery | Not assessed |
| `c_rfq_compare` | customer | Compare quotations (goods) | Not assessed |
| `c_companies` | customer | Companies — buy directly | Not assessed |
| `c_company` | customer | Company storefront & products | Not assessed |
| `c_company_order` | customer | Order from a company | Not assessed |
| `c_orders` | customer | Purchase orders | Not assessed |
| `c_order` | customer | Purchase order — status timeline | Not assessed |
| `c_order_failed` | customer | Purchase order — payment failed | Not assessed |
| `c_order_exc` | customer | Purchase order — delivery exception | Not assessed |
| `v_leads` | vendor | Leads: requests, RFQs, orders | Not assessed |
| `v_orders` | vendor | Purchase orders received | Partial - native supplier orders include lifecycle actions, issue reports, support-case linkage and dispute outcomes |
| `v_order` | vendor | Order — accept, process, ship | Partial - supplier actions, reports, case linkage and dispute outcome recording are available in native |
| `vb_home` | customer | Buy hub (vendor owner, Customer mode) | Not assessed |
| `vb_explore` | customer | Buyer mode — find a supplier | Not assessed |
| `vb_rfq` | customer | Buyer mode — bulk RFQ | Not assessed |
| `vb_compare` | customer | Buyer mode — compare & accept | Not assessed |
| `vb_order` | customer | Buyer mode — track purchase order | Not assessed |
| `journeys` | shared | Demonstration journeys & checklist | Not assessed |
| `journeys_pick` | shared | Choose a journey | Not assessed |
| `ui_states` | shared | Loading, empty, error & other states | Not assessed |
| `team` | customer | Business team & roles | Not assessed |
| `c_reviews` | customer | My reviews (given & pending) | Not assessed |
| `a_tasks` | agent | Assigned onboarding tasks | Partial - native lists and updates admin-assigned tasks; limited to 100. |
| `a_perms` | agent | What agents can and cannot do | Partial - native permission boundaries; individual grants are not displayed |
| `ad_country` | admin | Country packs | Not assessed |
| `b_eligibility` | business | Business account — owner eligibility (3+ yrs, registered) | Not assessed |
| `b_home` | business | Business home | Not assessed |
| `b_messages` | business | Vendor enquiries (messages) | Not assessed |
| `b_company` | business | Company profile & verification | Not assessed |
| `b_register` | business | Company form (6 steps) | Not assessed |
| `b_orders` | business | Customer orders received | Not assessed |
| `b_order` | business | Customer order — accept, process, ship | Not assessed |
| `b_services` | business | Services for vendors | Not assessed |
| `b_more` | business | More (separate account) | Not assessed |
| `v_biz_network` | vendor | Business network (vendor portal) | Not assessed |
| `v_biz_profile` | vendor | Business profile — message only | Not assessed |
| `ad_company` | admin | Company verification queue | Not assessed |
| `ad_cat_new` | admin | Create category (configuration) | Not assessed |
| `ad_taxonomy` | admin | Taxonomy builder | Not assessed |
| `ad_commission` | admin | Revenue & commission | Not assessed |
| `ad_more` | admin | More | Not assessed |

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-16 14:50 | Amit | Modified: weekly availability ranges | Preserve and edit multiple daily ranges across clients. |
| 2026-12-16 13:00 | Amit | Modified: exact-location listing search | Let customers opt into radius matches with an entered search point. |
| 2026-12-16 12:52 | Amit | Modified: radius discovery | Match declared radii when a search point is supplied. |
| 2026-12-16 12:23 | Amit | Modified: native vendor coverage | Add the remaining business-level coverage declarations. |
| 2026-12-16 12:04 | Amit | Modified: vendor order disputes | Connect reports, support cases and order dispute outcomes. |
| 2026-12-16 10:58 | Amit | Modified: booking change review | Enable vendors to review and decide customer proposals. |
| 2026-12-16 10:27 | Amit | Modified: native vendor booking cancellation | Connect eligible booking cancellation for vendors. |
| 2026-12-15 13:04 | Amit | Modified: vendor and agent plan access | Add plan selection and plan review from agent lead details; activation remains unavailable. |
| 2026-12-15 13:01 | Amit | Modified: native checkout assessment | Record the checkout-unavailable page in the plan flow. |
| 2026-12-15 13:00 | Amit | Modified: subscription and plan screen assessments | Record live native plan and subscription reads and their limits. |
| 2026-12-15 10:21 | Amit | Modified: assigned onboarding tasks | Track live task completion. |
| 2026-12-15 10:09 | Amit | Modified: agent follow-up assessment | Record the live follow-up activity feed. |
| 2026-12-14 12:02 | Amit | Modified: native favorites | Improve saved business navigation and search while tracking the comparison gap. |
| 2026-12-14 11:26 | Amit | Modified: native vendor bookings | Connect accepted-quote bookings and their vendor actions. |
| 2026-12-14 10:47 | Amit | Modified: native category directory loading | Show placeholders for industry and category data. |
| 2026-12-14 10:19 | Amit | Modified: vendor transaction payment records | Connect native purchase orders and contracts to the existing payment API. |
| 2026-12-12 12:04 | Amit | Removed: agent profile performance link | Performance remains available from its own tab. |
| 2026-12-12 12:01 | Amit | Modified: native account settings | Track session, notification preference and data-request controls. |
| 2026-12-12 11:38 | Amit | Modified: native agent performance | Track conversion and follow-up presentation. |
| 2026-12-12 11:32 | Amit | Modified: native agent leads | Record searchable lead cards and API list limit. |
| 2026-12-12 11:26 | Amit | Modified: native sales dashboard | Record linked metrics and pipeline progress. |
| 2026-12-12 10:46 | Amit | Modified: native sales dashboard | Track agent home alignment with the web workspace. |
| 2026-12-12 10:39 | Amit | Modified: native role-specific account navigation | Route agents to their workspace and expose agent account options. |
| 2026-12-12 10:22 | Amit | Modified: native agent account and permissions | Track account navigation and permission boundaries. |
| 2026-12-11 12:31 | Amit | Modified: native home discovery | Record the live vendor grid and illustrative category artwork. |
| 2026-12-11 12:14 | Amit | Modified: native Home and Explore | Clarify the home introduction and discovery flow with a shared header. |
| 2026-12-11 11:35 | Amit | Modified: native contract and milestone status | Record counter proposals and customer case linkage. |
| 2026-12-11 11:20 | Amit | Modified: native contract migration status | Record version-checked vendor counter proposals. |
| 2026-12-10 17:31 | Amit | Modified: native Explore layout | Make category and vendor browsing easier to scan on phones. |
| 2026-12-10 17:20 | Amit | Modified: native customer and vendor menu coverage | Record dashboard, reviews, cases and settings progress. |
| 2026-12-10 16:33 | Amit | Modified: native contract milestone status | Connect milestone creation and display stored amounts. |
| 2026-12-10 16:28 | Amit | Modified: native contract acceptance status | Add version-bound acceptance while tracking remaining contract actions. |
| 2026-12-10 16:23 | Amit | Modified: native vendor contract status | Track details and partial actions and the version-bound acceptance gap. |
| 2026-12-10 16:21 | Amit | Modified: native vendor work-order status | Track work-order listing and lifecycle support. |
| 2026-12-10 16:07 | Amit | Modified: native supplier order status | Track order list, shipment and lifecycle support. |
| 2026-12-10 15:21 | Amit | Modified: native vendor RFQ status | Track native quotation support and remaining limitations. |
| 2026-12-10 15:19 | Amit | Modified: native availability status | Track weekly hours and capacity migration and its multi-range limit. |
| 2026-12-10 15:15 | Amit | Modified: native verification status | Track history and submission support and the remaining upload gap. |
| 2026-12-10 15:09 | Amit | Modified: native vendor profile and role status | Migrate owner profile and role management into the native app. |
| 2026-12-10 15:05 | Amit | Modified: v_areas migration status | Add native city and pincode coverage based on the mobile reference. |
| 2026-12-10 15:03 | Amit | Added: native screen migration inventory | Preserve every registered mobile mockup screen as a migration reference. |


## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-18 12:25 | Amit | Removed: mobile mockup application | Native is the mobile app; historical migration references are archived. |

| 2026-12-18 15:47 | Amit | Added: native listing review | Let Super Admin review listing content, media, duplicates and profile images. |
| 2026-12-18 16:03 | Amit | Modified: native follow-up search | Find activities by their type and notes. |
| 2026-12-18 16:08 | Amit | Modified: follow-up ordering | Show upcoming activities first and most recent past activities afterward. |
| 2026-12-18 16:13 | Amit | Modified: follow-up queue paging | Let agents access activities beyond the first page. |
| 2026-12-18 16:19 | Amit | Modified: notification unread count | Show the total unread count and allow marking older notifications read. |
| 2026-12-18 16:22 | Amit | Modified: notification history | Allow loading older inbox items with an ID-based cursor. |
