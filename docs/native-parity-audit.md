# Native screen parity audit

Source audit: 2026-12-15 14:19 local. Compared all 167 entries in `apps/mobile/src/registry.jsx` against navigation and source in `apps/native/`; this is a code audit, not device UAT.

A registry entry may be a state or variant of another screen. Partial means a related native flow exists, not feature parity. Missing means no equivalent native product page was found. Placeholder means a page exists but its workflow is unavailable. State means a state is integrated into another screen. Reference only identifies mockup documentation/demo screens.

Counts: Missing: 70; Partial: 88; Placeholder: 2; State: 2; Reference only: 5.

Presence in the mockup does not establish release scope: Phase 2, OPEN decisions, paid-provider work and mockup-only demonstrations still require the decisions and feature spec to be respected. Account verification/OTP and storage integrations were explicitly deferred. Do not delete the mobile mockup until the required scope is implemented and validated.

| Mockup ID | Role | Screen | Assessment | Native evidence / gap |
|---|---|---|---|---|
| `splash` | auth | Splash | Missing | No native welcome/language or splash page was found. |
| `welcome` | auth | Welcome & language | Missing | No native welcome/language or splash page was found. |
| `login` | auth | Log in (phone / email) | Partial | AuthModal.js: sign-in and registration exist; provider delivery and privileged MFA remain incomplete. |
| `otp` | auth | OTP & admin MFA | Partial | AuthModal.js: sign-in and registration exist; provider delivery and privileged MFA remain incomplete. |
| `register` | auth | Create account (one identity) | Partial | AuthModal.js: sign-in and registration exist; provider delivery and privileged MFA remain incomplete. |
| `acct_state` | shared | Account states | Missing | No equivalent dedicated native page was found. |
| `vision` | shared | Product vision & roadmap | Reference only | Mockup documentation or demonstration screen; not a native product screen. |
| `fees` | shared | Pricing & fees — who pays what | Missing | No equivalent dedicated native page was found. |
| `invoice` | shared | Tax invoice | Missing | No equivalent dedicated native page was found. |
| `flows` | shared | User flows & screen inventory | Reference only | Mockup documentation or demonstration screen; not a native product screen. |
| `c_home` | customer | Home | Partial | App.js: native home and industry discovery exist; compare design and content before sign-off. |
| `c_location` | customer | Country · state · city picker | Partial | LocationPicker.js: native city selection exists; full country/state/city flow is incomplete. |
| `c_location_wait` | customer | City not live — waitlist | Missing | No native city waitlist submission screen found. |
| `c_categories` | customer | All industries & categories | Partial | App.js: industry/category browsing and search exist; category detail is folded into discovery. |
| `c_cat_suggest` | customer | Suggest a category | Missing | No equivalent dedicated native page was found. |
| `c_dash` | customer | My dashboard | Partial | CustomerExtras.js: dashboard has shortcuts; detailed metrics need review. |
| `c_listing_trade` | customer | Supplier listing — trade details | Missing | No equivalent dedicated native page was found. |
| `c_explore_suppliers` | customer | Search — suppliers & manufacturers | Partial | App.js: industry/category browsing and search exist; category detail is folded into discovery. |
| `c_book_instant` | customer | Instant booking | Partial | BookingScreen.js: one-off and instant booking exist; recurring and full options remain. |
| `c_contract_new` | customer | Propose a contract | Missing | No equivalent dedicated native page was found. |
| `c_contract` | customer | Contract — terms, e-sign, milestones | Partial | AccountScreens.js and ContractMilestones.js: contract detail and customer milestones exist; full terms and lifecycle need review. |
| `c_pay` | customer | Checkout & escrow | Missing | No equivalent dedicated native page was found. |
| `c_payments` | customer | Payments, methods & invoices | Missing | No equivalent dedicated native page was found. |
| `c_pay_fx` | customer | Checkout — foreign currency (FX shown) | Missing | No equivalent dedicated native page was found. |
| `c_refund` | customer | Request a refund | Missing | No equivalent dedicated native page was found. |
| `c_refund_view` | customer | Refund status | Missing | No equivalent dedicated native page was found. |
| `c_wallet` | customer | Wallet & top-up | Missing | No equivalent dedicated native page was found. |
| `c_category` | customer | Category detail | Partial | App.js: industry/category browsing and search exist; category detail is folded into discovery. |
| `c_explore` | customer | Search, filters & ranking | Partial | App.js: industry/category browsing and search exist; category detail is folded into discovery. |
| `c_explore_err` | customer | Search — error / offline state | State | Native discovery has loading, empty and retry states; no separate demo page. |
| `c_listing` | customer | Listing detail | Partial | ListingDetail.js: listing detail exists; trade, product tier and missing-data parity needs review. |
| `c_listing_nodata` | customer | Listing — missing data labels | Partial | ListingDetail.js: listing detail exists; trade, product tier and missing-data parity needs review. |
| `c_vendor` | customer | Vendor profile | Partial | VendorProfileScreen.js: public vendor details, listings and reviews exist. |
| `c_saved` | customer | Favorites & compare (3) | Partial | Favorites.js: saving and viewing vendors works; comparison is missing. |
| `c_activity` | customer | Activity: bookings & RFQs | Partial | AccountScreens.js: activity and transaction details exist; some actions and timelines are incomplete. |
| `c_book_new` | customer | Request a booking | Partial | BookingScreen.js: one-off and instant booking exist; recurring and full options remain. |
| `c_booking` | customer | Booking detail & timeline | Partial | AccountScreens.js: activity and transaction details exist; some actions and timelines are incomplete. |
| `c_booking_done` | customer | Booking — confirm completion (7 days) | Partial | AccountScreens.js: customer completion is available from booking detail. |
| `c_book_modify` | customer | Request booking change | Missing | No equivalent dedicated native page was found. |
| `c_conflict` | customer | Conflicting confirmations | Missing | No equivalent dedicated native page was found. |
| `c_rfq_new` | customer | Create RFQ | Partial | QuoteScreen.js and AccountScreens.js: single-listing request and quote review exist; multi-vendor, goods and compare workflows are incomplete. |
| `c_rfq` | customer | RFQ, quotes & atomic accept | Partial | QuoteScreen.js and AccountScreens.js: single-listing request and quote review exist; multi-vendor, goods and compare workflows are incomplete. |
| `c_work_order` | customer | Work order | Partial | AccountScreens.js: customer work-order detail and selected actions exist. |
| `v_work_order` | vendor | Work order (vendor) | Partial | VendorWorkOrders.js: vendor work-order list and actions exist. |
| `c_rfq_open` | customer | RFQ — accepted terms snapshot | Partial | AccountScreens.js: quote acceptance exists; dedicated accepted-terms snapshot view needs review. |
| `c_rfq_none` | customer | RFQ — no quotes received | State | AccountScreens.js: RFQ detail shows an empty quotes message. |
| `c_rfq_edit` | customer | Edit RFQ (revision) | Missing | No equivalent dedicated native page was found. |
| `messages` | shared | Messages (customer & vendor) | Partial | AccountScreens.js: conversations, messages and contact-share controls exist; real-time delivery is incomplete. |
| `chat` | shared | Chat — linked, private | Partial | AccountScreens.js: conversations, messages and contact-share controls exist; real-time delivery is incomplete. |
| `notifications` | shared | Notifications | Partial | Notifications.js: inbox and read controls exist; pagination and deep links remain. |
| `c_review` | customer | Rate a vendor (eligible only) | Partial | CustomerExtras.js: eligible transaction review entry exists; full eligibility and history parity need review. |
| `c_review_no` | customer | Review — not eligible | Partial | CustomerExtras.js: eligible transaction review entry exists; full eligibility and history parity need review. |
| `c_report` | customer | Report / raise an issue | Partial | AccountScreens.js: conversation reporting exists; general listing, vendor and transaction report creation is missing. |
| `c_cases` | customer | Support cases | Partial | CustomerExtras.js: case and report reads and appeals exist; case evidence is missing. |
| `c_case` | customer | Case status & evidence | Partial | CustomerExtras.js: case and report reads and appeals exist; case evidence is missing. |
| `c_profile` | customer | Profile & mode switch | Partial | AccountScreens.js: profile, mode switching and basic personal details exist. |
| `c_profile_edit` | customer | Profile — individual / business | Partial | AccountScreens.js: profile, mode switching and basic personal details exist. |
| `c_settings` | customer | Notifications, privacy & sessions | Partial | CustomerExtras.js: notification preferences, session controls and data requests exist; fulfilment is not automated. |
| `c_delete` | customer | Delete account | Partial | CustomerExtras.js: notification preferences, session controls and data requests exist; fulfilment is not automated. |
| `v_dash` | vendor | Dashboard | Partial | VendorInsights.js: vendor dashboard, activity counts and reviews exist; detailed analytics remain. |
| `v_register` | vendor | Onboarding wizard — choose type | Partial | VendorSetup.js: choose vendor roles and create business; separate role-specific wizard paths are not present. |
| `v_register_mfr` | vendor | Onboarding — manufacturer path | Partial | VendorSetup.js: choose vendor roles and create business; separate role-specific wizard paths are not present. |
| `v_register_svc` | vendor | Onboarding — service provider path | Partial | VendorSetup.js: choose vendor roles and create business; separate role-specific wizard paths are not present. |
| `v_verify` | vendor | Verification status | Partial | VendorVerification.js: review status and existing evidence work; new evidence upload is missing. |
| `v_roles` | vendor | Vendor roles — add, status, remove | Partial | VendorAccount.js: vendor role catalogue and owner role management exist. |
| `v_listings` | vendor | My listings & plan limit | Partial | VendorListings.js and VendorListingEdit.js: listing lifecycle and publication checks exist; media and full edit fields remain. |
| `v_listing_gate` | vendor | Publication checklist (6 gates) | Partial | VendorListings.js and VendorListingEdit.js: listing lifecycle and publication checks exist; media and full edit fields remain. |
| `v_listing_edit` | vendor | Add / edit listing | Partial | VendorListings.js and VendorListingEdit.js: listing lifecycle and publication checks exist; media and full edit fields remain. |
| `v_areas` | vendor | Service areas | Partial | VendorAreas.js: all six business-level coverage types are supported; native listing searches can use an optional customer-entered point for radius matches; listing-specific areas remain unavailable. |
| `v_avail` | vendor | Availability | Partial | VendorAvailability.js: multiple daily time ranges and capacity windows can be edited; existing validity dates are retained. |
| `v_work` | vendor | Work: bookings & RFQs | Partial | VendorBookings.js and VendorRfqs.js: booking and RFQ inboxes support vendor actions and eligible occurrence cancellation; vendor-initiated changes and some quote capabilities remain. |
| `v_booking` | vendor | Booking request & actions | Partial | VendorBookings.js and VendorRfqs.js: booking and RFQ inboxes support vendor actions and eligible occurrence cancellation; vendor-initiated changes and some quote capabilities remain. |
| `v_booking_mod` | vendor | Booking — change requested | Partial | VendorBookings.js: shows open proposed terms and supports eligible vendor acceptance or decline; creating changes remains unavailable. |
| `v_rfq` | vendor | Submit / revise quotation | Partial | VendorBookings.js and VendorRfqs.js: booking and RFQ inboxes support vendor actions and eligible occurrence cancellation; vendor-initiated changes and some quote capabilities remain. |
| `v_sub` | vendor | Subscription & billing events | Partial | VendorSubscription.js: current subscription and plan catalogue exist; billing events and paid activation are unavailable. |
| `v_plans` | vendor | Compare plans (sample) | Partial | VendorSubscription.js: current subscription and plan catalogue exist; billing events and paid activation are unavailable. |
| `v_sponsor` | vendor | Sponsored visibility | Missing | No equivalent dedicated native page was found. |
| `v_reviews` | vendor | Customer reviews | Partial | VendorInsights.js: vendor dashboard, activity counts and reviews exist; detailed analytics remain. |
| `v_cases` | vendor | Moderation & appeals | Missing | No equivalent dedicated native page was found. |
| `v_perf` | vendor | Performance metrics | Partial | VendorInsights.js: vendor dashboard, activity counts and reviews exist; detailed analytics remain. |
| `v_buy` | customer | Buy — from vendors & companies (vendor owner, Customer mode) | Partial | AccountScreens.js: customer mode and discovery are available to business owners; no dedicated buy hub. |
| `v_more` | vendor | More | Partial | AccountScreens.js: vendor profile menu replaces a dedicated More page. |
| `v_profile` | vendor | Business profile | Partial | VendorAccount.js: basic business profile and roles can be edited. |
| `v_public` | vendor | Public profile & trust | Partial | VendorProfileScreen.js: public vendor details, listings and reviews exist. |
| `v_contract` | vendor | Contract — respond, counter, sign | Partial | VendorContracts.js: terms, accept/counter/decline and milestone actions exist; e-sign is not available. |
| `v_payouts` | vendor | Earnings, payouts & commission | Missing | No equivalent dedicated native page was found. |
| `v_checkout` | vendor | Plan checkout — tax, coupon, proration | Placeholder | VendorSubscription.js explains checkout is unavailable; no checkout is performed. |
| `v_checkout_down` | vendor | Plan change — scheduled downgrade | Missing | No equivalent dedicated native page was found. |
| `v_refunds` | vendor | Refund requests & bank verification | Missing | No equivalent dedicated native page was found. |
| `a_home` | agent | Home & pipeline | Partial | AgentScreens.js: live dashboard, leads, detail, creation, activity and performance screens exist. |
| `a_leads` | agent | Prospective vendors | Partial | AgentScreens.js: live dashboard, leads, detail, creation, activity and performance screens exist. |
| `a_lead` | agent | Lead detail | Partial | AgentScreens.js: live dashboard, leads, detail, creation, activity and performance screens exist. |
| `a_lead_new` | agent | Add lead | Partial | AgentScreens.js: live dashboard, leads, detail, creation, activity and performance screens exist. |
| `a_log` | agent | Log call / message / visit | Partial | AgentScreens.js: live dashboard, leads, detail, creation, activity and performance screens exist. |
| `a_followups` | agent | Follow-ups | Partial | AgentScreens.js: follow-up activities are displayed; completion is not tracked. |
| `a_onboard` | agent | Assisted onboarding (consent) | Placeholder | AgentScreens.js: assisted onboarding page says the workflow is unavailable. |
| `a_perf` | agent | Conversion performance | Partial | AgentScreens.js: live dashboard, leads, detail, creation, activity and performance screens exist. |
| `a_profile` | agent | Profile | Partial | AgentScreens.js: agent profile and permission guidance exist; individual grants are not shown. |
| `ad_dash` | admin | Dashboard | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_approvals` | admin | Operational queues | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_vendors` | admin | Verification queue | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_role_reviews` | admin | Vendor role reviews | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_role_defs` | admin | Vendor roles catalogue | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_vendor` | admin | Review vendor evidence | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_listings` | admin | Listing review queue | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_listing` | admin | Review listing & duplicates | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_cases` | admin | Trust & support cases | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_case` | admin | Resolve case | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_reviews` | admin | Review moderation & appeals | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_subs` | admin | Subscription monitoring | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_sub` | admin | Billing investigation | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_sponsored` | admin | Sponsored campaigns | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_users` | admin | Users | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_user` | admin | User & account state | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_roles` | admin | Roles & permissions (RBAC) | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_categories` | admin | Categories & workflows | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_category` | admin | Category configuration | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_plans` | admin | Plans & entitlements | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_settings` | admin | Platform settings | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_analytics` | admin | Analytics | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_audit` | admin | Audit log | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_agents` | admin | Sales agents | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_agent` | admin | Agent detail | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_cfg` | admin | Open configuration register | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_geo` | admin | Geo rollout manager | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `c_product` | customer | Product — MOQ, tiers, delivery | Partial | ListingDetail.js: listing detail exists; trade, product tier and missing-data parity needs review. |
| `c_rfq_goods` | customer | Goods RFQ — quantity, specs, delivery | Partial | QuoteScreen.js and AccountScreens.js: single-listing request and quote review exist; multi-vendor, goods and compare workflows are incomplete. |
| `c_rfq_compare` | customer | Compare quotations (goods) | Partial | QuoteScreen.js and AccountScreens.js: single-listing request and quote review exist; multi-vendor, goods and compare workflows are incomplete. |
| `c_companies` | customer | Companies — buy directly | Missing | No equivalent dedicated native page was found. |
| `c_company` | customer | Company storefront & products | Missing | No equivalent dedicated native page was found. |
| `c_company_order` | customer | Order from a company | Missing | No equivalent dedicated native page was found. |
| `c_orders` | customer | Purchase orders | Partial | AccountScreens.js: activity and transaction details exist; some actions and timelines are incomplete. |
| `c_order` | customer | Purchase order — status timeline | Partial | AccountScreens.js: activity and transaction details exist; some actions and timelines are incomplete. |
| `c_order_failed` | customer | Purchase order — payment failed | Missing | No equivalent dedicated native page was found. |
| `c_order_exc` | customer | Purchase order — delivery exception | Partial | AccountScreens.js: activity and transaction details exist; some actions and timelines are incomplete. |
| `v_leads` | vendor | Leads: requests, RFQs, orders | Partial | VendorBookings.js and VendorRfqs.js: booking and RFQ inboxes support vendor actions and eligible occurrence cancellation; vendor-initiated changes and some quote capabilities remain. |
| `v_orders` | vendor | Purchase orders received | Partial | VendorOrders.js: supplier purchase-order lifecycle, report submission, support-case linkage and dispute outcome recording exist; support triage remains an admin process. |
| `v_order` | vendor | Order — accept, process, ship | Partial | VendorOrders.js: supplier purchase-order lifecycle, report submission, support-case linkage and dispute outcome recording exist; support triage remains an admin process. |
| `vb_home` | customer | Buy hub (vendor owner, Customer mode) | Partial | AccountScreens.js: customer mode and discovery are available to business owners; no dedicated buy hub. |
| `vb_explore` | customer | Buyer mode — find a supplier | Partial | AccountScreens.js: customer mode and discovery are available to business owners; no dedicated buy hub. |
| `vb_rfq` | customer | Buyer mode — bulk RFQ | Partial | Customer activity has purchase orders and single-listing RFQs; dedicated business buyer bulk/compare flow is missing. |
| `vb_compare` | customer | Buyer mode — compare & accept | Partial | Customer activity has purchase orders and single-listing RFQs; dedicated business buyer bulk/compare flow is missing. |
| `vb_order` | customer | Buyer mode — track purchase order | Partial | Customer activity has purchase orders and single-listing RFQs; dedicated business buyer bulk/compare flow is missing. |
| `journeys` | shared | Demonstration journeys & checklist | Reference only | Mockup documentation or demonstration screen; not a native product screen. |
| `journeys_pick` | shared | Choose a journey | Reference only | Mockup documentation or demonstration screen; not a native product screen. |
| `ui_states` | shared | Loading, empty, error & other states | Reference only | Mockup documentation or demonstration screen; not a native product screen. |
| `team` | customer | Business team & roles | Missing | No native business team management screen found. |
| `c_reviews` | customer | My reviews (given & pending) | Partial | CustomerExtras.js: eligible transaction review entry exists; full eligibility and history parity need review. |
| `a_tasks` | agent | Assigned onboarding tasks | Partial | AgentScreens.js: assigned task list and completion exist, limited to 100. |
| `a_perms` | agent | What agents can and cannot do | Partial | AgentScreens.js: agent profile and permission guidance exist; individual grants are not shown. |
| `ad_country` | admin | Country packs | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `b_eligibility` | business | Business account — owner eligibility (3+ yrs, registered) | Missing | No equivalent dedicated native page was found. |
| `b_home` | business | Business home | Missing | No equivalent dedicated native page was found. |
| `b_messages` | business | Vendor enquiries (messages) | Partial | Native customer/vendor conversations exist; no separate business-account inbox. |
| `b_company` | business | Company profile & verification | Missing | No equivalent dedicated native page was found. |
| `b_register` | business | Company form (6 steps) | Missing | No equivalent dedicated native page was found. |
| `b_orders` | business | Customer orders received | Partial | VendorOrders.js supports supplier orders; no separate business-account orders workspace. |
| `b_order` | business | Customer order — accept, process, ship | Partial | VendorOrders.js supports supplier orders; no separate business-account orders workspace. |
| `b_services` | business | Services for vendors | Missing | No equivalent dedicated native page was found. |
| `b_more` | business | More (separate account) | Missing | No equivalent dedicated native page was found. |
| `v_biz_network` | vendor | Business network (vendor portal) | Missing | No equivalent dedicated native page was found. |
| `v_biz_profile` | vendor | Business profile — message only | Missing | No equivalent dedicated native page was found. |
| `ad_company` | admin | Company verification queue | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_cat_new` | admin | Create category (configuration) | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_taxonomy` | admin | Taxonomy builder | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_commission` | admin | Revenue & commission | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |
| `ad_more` | admin | More | Missing | No native admin workspace or equivalent screen found; privileged login also requires MFA work. |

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
| 2026-12-15 14:19 | Amit | Added: native parity audit | Assess every registered mobile mockup screen before migration. |
