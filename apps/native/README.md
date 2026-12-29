# VendorVerse native app

This is the React Native client for Android and iOS, built with Expo. Home introduces the marketplace and its 30 documented industries, and shows a role-filtered grid of live vendors. Images in that grid are labeled category artwork where available; the discovery API does not supply vendor photos. The industry directory includes representative examples; live vendor filtering is offered where a matching market industry is available. Explore provides focused search, filters, active-filter context and live vendor results. Its category directory shows layout-matched loading placeholders while industry availability and categories load. Home provides the location and notification header; Explore starts with search. The current native slice covers public India marketplace discovery: market-available industries, city selection, search, supplier and manufacturer filters, paginated vendor cards and vendor profiles. Explore provides search, industry, location and vendor-type filters with a clear-all action. It groups eligible public listings by vendor, so vendors without a matching public listing do not appear; pagination is based on listings. It uses the same backend endpoints as the web app. The marketplace header offers customer and vendor sign-up and OTP sign-in in a dialog; sign-up verifies phone and email, while vendor sign-up continues to business profile creation after account verification; Google sign-in remains unavailable. Signed-out activity, messages and profile screens explain their purpose and open the common sign-in dialog. The client also supports OTP sign-in, viewing customer activity and conversation threads, starting vendor conversations, sending messages, viewing and editing basic profile details, saving vendors, searching and opening saved vendor profiles, and viewing and marking notifications read. Vendor profiles display verified roles and public reviews. The notification inbox loads 50 items at a time, supports older pages, and opens linked conversations, public listings, RFQs, and direct bookings for the customer or vendor. Vendor RFQ notifications open the invited request; customer quote notifications open the RFQ in Activity. In a vendor conversation, Send a quote opens the structured RFQ workflow when the chat includes a request ID. Sessions are held in memory and end when the app restarts. An expired or revoked session returns the app to signed-out Home with one sign-in prompt. Activity includes purchase orders and transaction details, with booking cancellation and completion, quote review and acceptance, and selected work order and purchase order actions. Vendor profiles show listings already loaded for the current Explore search and filters; selecting one opens its detail screen, with booking for services and single-listing quotation requests. Additional matching listings may be loaded through Explore pagination. Existing bookings remain accessible under Marketplace bookings in Activity. Sales agents whose account context includes `SALES_AGENT` can access their dashboard, searchable assigned leads, lead creation and status updates, activity logs, follow-ups, performance with conversion progress and follow-up context, and a role-specific profile linking to personal details, account settings, permission boundaries, tasks and commissions. Permissions, onboarding tasks and commissions return to Profile when opened from account settings. Agents land on a branded sales dashboard with notification access, linked pipeline metrics, conversion progress, recent lead updates and work shortcuts, with independent loading and retry states, and see agent navigation; leads, performance and profile have loading placeholders; customer and vendor profiles follow the saved account mode. Follow-ups show up to 100 recorded dated activities; completion is not tracked. Agents can view and complete up to 100 admin-assigned onboarding tasks. Assisted onboarding and commissions are unavailable on the live path. Agent sign-in is subject to the backend's privileged-login configuration and MFA limitations. Recurring booking creation, multi-vendor RFQs, other transaction actions, full location selection, and native verification uploads, administrative workflows are not yet implemented in this client. The mockup sync matrix primarily describes the existing web and mobile mockups; native parity is incomplete.

Profile shows customer activity options in Customer mode and vendor options in Vendor mode, with section placeholders while account details and options load. Eligible business owners can switch modes; users without a business can start vendor setup. Customer mode provides orders, reviews, cases and account-settings entries. Reviews can be submitted for supported completed transactions; cases and reports can be viewed and resolved cases appealed. Account settings show active session and open data request counts, independently loaded sections and loading placeholders and notification preference updates, signing out other sessions, and export or deletion requests; request fulfilment is not automated. Comparison and general customer report creation are not yet available in native. Vendor mode provides dashboard, activity counts and published reviews with responses; detailed analytics remain incomplete. From Profile, Contracts shows vendor contracts and current version terms, supports declining proposals, starting/completing milestones and completing eligible contracts. Native acceptance sends the reviewed version to the backend for a conflict check. Vendors can create milestones with optional amounts and due times. Vendors can counter the reviewed version by editing its title and scope while retaining the other terms; a stale version is rejected. Customers can view and confirm milestones, report a milestone issue, and link a dispute once support opens a case. Reporting alone does not pause the confirmation window; cases and reports are limited to the latest 100. Vendor-initiated disputes are not supported by the backend. Work orders lists accepted-quote work orders and lets vendors start, complete or cancel eligible work. Purchase orders lets suppliers view orders and shipment details, accept or reject, process and ship, cancel with a reason, and report delivery problems. Vendors can report an order issue, link their support case after staff triage, view linked disputes, and record an outcome after the case is resolved. Reports and cases show the latest 100 entries; recording an outcome does not transfer funds. Supplier purchase orders and vendor contracts show informational payment records and allow eligible vendors to add direct-payment receipts or offline terms. Quote requests lets vendors view RFQs and submit, revise or withdraw supported quotes. Native goods quotes support one line; non-INR and multi-line revisions require the web. From Profile, vendors can edit basic business details and add or remove vendor roles using the live role catalogue. They can manage business-level city, pincode, region, country, radius and remote service areas. Customers can optionally enter coordinates in the location picker so native listing discovery includes radius matches; the point clears when the selected place changes. Listing-specific coverage is unavailable. Vendors can also open Booking requests to accept, decline, start and complete direct service-listing bookings. The inbox also shows bookings created from accepted RFQ quotes, including the agreed scope and amount when available; vendors can start and complete them. Vendors can cancel an eligible booking occurrence with a reason. The booking inbox shows open change requests and lets vendors accept or decline eligible customer proposals; creating changes is not yet available in native. Signed-in users can open Vendor setup from Profile, select a registration country and active vendor roles, and create a business profile. Roles start pending verification. From Profile, Verification shows existing evidence and submission history and submits selected registered documents for L1-L3 business review; new evidence upload is not yet available in native. From Profile, My listings lets vendors select an owned business, create a draft, submit it for review and inspect publication checks. Editable listings support title, description and INR price changes or price on request. Vendors can also pause, resume and unpublish eligible listings. From Profile, Availability manages weekly hours with multiple non-overlapping daily ranges and capacity windows for a listing; existing validity dates are retained when hours are saved. Media management is not yet available. Existing business profiles are shown before creation.

## Run

Vendor Profile includes Subscription & plans, showing the selected business's recorded subscription and lead usage alongside the live plan catalog. The plans page links to a checkout-unavailable page. Free access is available; paid checkout is not yet available.

1. Install Node.js 22.13 or later and run `npm install` in this directory. This app uses Expo SDK 58.
2. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_BASE_URL` to the backend's reachable `/v1` URL. A physical phone needs the development machine's LAN address; `localhost` points to the phone itself. Use HTTPS for deployed environments.
3. Start the backend and run `npm start`. Open the project in a compatible Expo Go app or development build. Use `npm run android` or `npm run ios` for an emulator or simulator.

The app displays a connection message when no API URL is configured. Discovery depends on live market and listing data in the backend; an empty market is not demo content. Eligible bookings, orders and contracts show informational payment records; customers can add Mode B records and vendors can add Mode A or B records. Accepted-terms payment entry points are not yet available in native.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-28 12:11 | Amit | Modified: native RFQ notifications and chat quoting | Open linked RFQs from notifications and route vendor chat quote actions into the structured RFQ workflow. |
| 2026-12-28 10:31 | Amit | Modified: native messaging and quote retry | Refresh the open inbox/chat every five seconds and avoid resubmitting a quote when retrying its chat message. |
| 2026-12-16 14:50 | Amit | Modified: weekly availability ranges | Preserve and edit multiple daily ranges across clients. |
| 2026-12-16 13:00 | Amit | Modified: exact-location listing search | Let customers opt into radius matches with an entered search point. |
| 2026-12-16 12:52 | Amit | Modified: radius discovery | Match declared radii when a search point is supplied. |
| 2026-12-16 12:23 | Amit | Modified: native vendor coverage | Add the remaining business-level coverage declarations. |
| 2026-12-16 12:04 | Amit | Modified: vendor order disputes | Connect reports, support cases and order dispute outcomes. |
| 2026-12-16 10:58 | Amit | Modified: booking change review | Enable vendors to review and decide customer proposals. |
| 2026-12-16 10:27 | Amit | Modified: native vendor booking cancellation | Connect eligible booking cancellation for vendors. |
| 2026-12-15 14:13 | Amit | Modified: booking payment records | Document service-listing booking support. |
| 2026-12-15 14:06 | Amit | Modified: payment-record entry points | Document transaction booking support and vendor receipt selection. |

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|
| 2026-12-15 13:04 | Amit | Modified: vendor and agent plan navigation | Let vendors choose a plan and agents review the catalog for a lead. |
| 2026-12-15 13:01 | Amit | Modified: native subscription navigation | Add plan and checkout-unavailable destinations. |
| 2026-12-15 12:55 | Amit | Added: native subscription and plans screen | Expose existing subscription, usage and plan reads to vendors. |
| 2026-12-15 10:21 | Amit | Modified: agent onboarding tasks | Connect task completion to the API. |
| 2026-12-15 10:09 | Amit | Modified: agent follow-ups | Display recorded follow-up activities from the API. |
| 2026-12-12 10:57 | Amit | Modified: sales dashboard loading | Show stable placeholders and independently load pipeline and recent leads. |
| 2026-12-12 10:50 | Amit | Modified: agent dashboard header | Align the logo and add notification access. |
| 2026-12-12 10:50 | Amit | Modified: native sales dashboard branding | Show the VendorVerse logo on agent home. |
| 2026-12-12 10:46 | Amit | Modified: native sales dashboard | Align agent home with the web pipeline and lead shortcuts. |
| 2026-12-12 10:39 | Amit | Modified: native role-specific account navigation | Open each signed-in account in its appropriate workspace. |
| 2026-12-12 10:22 | Amit | Modified: native sales-agent account | Add account navigation and permission boundaries. |
| 2026-12-11 12:57 | Amit | Modified: native Explore layout | Refine search, industry filters and vendor-card spacing. |
| 2026-12-11 12:51 | Amit | Modified: native Explore header | Start Explore with search and remove its top header. |
| 2026-12-11 12:49 | Amit | Modified: native home introduction | Restore the previous introduction and search layout. |
| 2026-12-11 12:39 | Amit | Modified: native home introduction | Blend the introduction into Home and keep search on Explore. |
| 2026-12-11 12:39 | Amit | Removed: native home how-it-works section | Simplify Home and focus it on marketplace discovery. |
| 2026-12-11 12:34 | Amit | Modified: native bottom navigation | Use a rounded floating-style icon bar with a visible selected state. |
| 2026-12-11 12:33 | Amit | Modified: native home business grid | Use compact cards and provide a way to broaden an empty selection. |
| 2026-12-11 12:31 | Amit | Modified: native home vendor discovery | Replace partner shortcuts with a role-filtered vendor grid inspired by the supplied reference. |
| 2026-12-11 12:26 | Amit | Modified: native home partner cards | Align card widths and their icons, text and arrows. |
| 2026-12-11 12:22 | Amit | Modified: native discovery loading | Replace listing and vendor spinners with marketplace loading cards and clarify live industry availability. |
| 2026-12-11 12:20 | Amit | Modified: native home industry loading | Show placeholder cards while checking availability and retain directory browsing on failure. |
| 2026-12-11 12:16 | Amit | Modified: native industry directory | Show all 30 documented industries and improve the live catalogue loading state. |
| 2026-12-11 12:14 | Amit | Modified: native Home and Explore | Give Home a marketplace introduction and show active search filters in Explore with a shared header. |
| 2026-12-11 12:09 | Amit | Modified: native industry discovery | Use live market industries and Lucide icons for home and Explore filters. |
| 2026-12-11 11:59 | Amit | Modified: native Explore categories | Move the all-categories control into the section heading. |
| 2026-12-11 11:58 | Amit | Modified: native Explore header | Add access to notifications beside the location selector. |
| 2026-12-11 11:57 | Amit | Modified: native Explore header | Remove the redundant text beside the logo. |
| 2026-12-11 11:56 | Amit | Modified: native home category grid | Use three columns and up to two rows for the available categories. |
| 2026-12-11 11:54 | Amit | Modified: native home categories | Show up to eight categories in a four-column grid and link to all categories in Explore. |
| 2026-12-11 11:53 | Amit | Modified: native home header actions | Remove the favorites icon while retaining notifications. |
| 2026-12-11 11:50 | Amit | Modified: native home header spacing | Separate the logo and location and keep long city names within the header. |
| 2026-12-11 11:35 | Amit | Added: customer milestone dispute flow | Connect support case intake and milestone actions. |
| 2026-12-11 11:20 | Amit | Added: native contract counter proposals | Let vendors negotiate reviewed terms safely. |
| 2026-12-10 17:20 | Amit | Modified: native customer and vendor navigation | Add web-aligned menu entries with supported reviews, cases and business activity. |
| 2026-12-10 17:09 | Amit | Modified: native profile mode navigation | Show customer or vendor options according to the backend account mode. |
| 2026-12-10 16:59 | Amit | Modified: native vendor page headers | Add consistent arrow navigation and titles across vendor screens. |
| 2026-12-10 16:53 | Amit | Modified: native Messages header | Show the marketplace logo, location, favorites and notifications on Messages. |
| 2026-12-10 16:50 | Amit | Modified: native profile vendor options | Group vendor destinations into readable navigation rows. |
| 2026-12-10 16:33 | Amit | Added: native contract milestone creation | Let vendors add milestones with optional amounts and due dates. |
| 2026-12-10 16:28 | Amit | Added: native contract acceptance | Bind the vendor acceptance request to the displayed version. |
| 2026-12-10 16:23 | Amit | Added: native vendor contract views and actions | Connect contract details, decline and milestone progress while deferring unsafe acceptance. |
| 2026-12-10 16:21 | Amit | Added: native vendor work orders | Connect work-order listing and vendor lifecycle actions. |
| 2026-12-10 16:07 | Amit | Added: native supplier purchase orders | Connect supplier order and shipment actions. |
| 2026-12-10 15:21 | Amit | Added: native vendor RFQ and quotation workflow | Connect incoming requests, supported quotations and capacity selection. |
| 2026-12-10 15:19 | Amit | Added: native listing availability and capacity | Migrate weekly scheduling and capacity management from the mobile reference. |
| 2026-12-10 15:15 | Amit | Added: native business verification | Connect existing evidence and verification requests while noting the native upload gap. |
| 2026-12-10 15:09 | Amit | Added: native vendor profile and roles | Migrate owner details and role management from the mobile reference. |
| 2026-12-10 15:05 | Amit | Added: native city and pincode service areas | Migrate the coverage flow from the mobile reference using live APIs. |
| 2026-12-10 15:01 | Amit | Added: native listing lifecycle and booking inbox | Let vendors manage listing visibility and respond to direct booking requests. |
| 2026-12-10 14:35 | Amit | Added: native listing editing and pricing | Allow owners to update eligible listings and understand review effects. |
| 2026-12-10 13:48 | Amit | Added: native listing drafts and review submission | Connect the first vendor listing actions and publication checklist. |
| 2026-12-10 13:28 | Amit | Added: native vendor profile setup | Connect country and role selection to the vendor creation API. |
| 2026-12-09 16:22 | Amit | Modified: native listing and transaction navigation | Connect matching vendor listings to booking and quotation screens and retain the current flow during sign-in. |
| 2026-12-09 15:58 | Amit | Modified: native Explore directory | Distinguish Explore from Home and add category, location and clear-filter controls. |
| 2026-12-09 15:54 | Amit | Modified: native vendor cards | Improve vendor identity, role and location presentation in Explore. |
| 2026-12-09 15:53 | Amit | Modified: native messages and category navigation | Refresh conversation states and remove the redundant all-categories tile. |
| 2026-12-09 15:49 | Amit | Removed: native header profile icon | Simplify the top bar as requested. |
| 2026-12-09 15:47 | Amit | Modified: native category images | Reuse the marketplace web category artwork with a fallback for other categories. |
| 2026-12-09 15:43 | Amit | Modified: native bottom navigation labels | Show destination names beneath navigation icons. |
| 2026-12-09 15:42 | Amit | Modified: native status bar colour | Match the system status area to the app header palette. |
| 2026-12-09 15:42 | Amit | Modified: native bottom bar colours and spacing | Add bottom padding and match the muted blue palette. |
| 2026-12-09 15:38 | Amit | Modified: native bottom navigation | Use a compact icon-first navigation bar with accessible selected states. |
| 2026-12-09 15:37 | Amit | Modified: native home animation | Add subtle discovery section transitions and touch feedback. |
| 2026-12-09 15:35 | Amit | Modified: native home vendor discovery | Add vendor-type discovery cards and a direct Explore entry. |
| 2026-12-09 15:31 | Amit | Modified: native profile screen | Improve the account header, personal details and profile actions. |
| 2026-12-09 15:29 | Amit | Modified: native account empty states | Explain signed-out activity, messages and profile and provide a common sign-in entry point. |
| 2026-12-09 15:24 | Amit | Modified: native Explore vendor cards | Present matching vendors in a mobile layout and record listing-based coverage and action limitations. |
| 2026-12-09 15:23 | Amit | Modified: native app accent colours | Use the home screen blue throughout native controls. |
| 2026-12-09 15:19 | Amit | Modified: native home listing cards | Keep product and service listing results in Explore instead of the home feed. |
| 2026-12-09 15:19 | Amit | Modified: native home discovery feed | Prioritize categories over account and workflow shortcuts on the home screen. |
| 2026-12-09 15:14 | Amit | Modified: native customer home | Use a compact app-focused header, search and discovery layout. |
| 2026-12-09 15:12 | Amit | Modified: native bottom navigation and header | Refresh the navigation styling and remove the hamburger icon. |
| 2026-12-09 15:04 | Amit | Modified: native authentication dialog and bottom navigation | Match the web account entry and customer navigation styling. |
| 2026-12-09 14:55 | Amit | Modified: native marketplace home layout | Match the web marketplace header, hero and search layout on phones. |
| 2026-12-09 14:48 | Amit | Modified: native marketplace home and supplier discovery | Align the home message with web and connect supplier and manufacturer filters to discovery. |
| 2026-12-05 16:57 | Amit | Added: native sales-agent workspace | Connect assigned leads, activity and performance screens to the agent APIs. |
| 2026-12-05 16:53 | Amit | Added: native vendor profile and messaging entry | Show verified roles and reviews and start conversations using existing APIs. |
| 2026-12-05 16:51 | Amit | Added: native single-listing quotation requests | Connect the customer quotation screen to the existing RFQ APIs. |
| 2026-12-05 16:47 | Amit | Added: native one-off booking requests and activity | Connect service listings to the existing booking API and retain access to both booking backends. |
| 2026-12-05 15:54 | Amit | Added: native payment records for orders and contracts | Connect the customer activity flow to the existing payment-record API. |
| 2026-12-04 16:51 | Amit | Added: native customer activity details and actions | Let customers review and update supported transactions. |
| 2026-12-04 16:46 | Amit | Added: native saved vendors and notification inbox | Connect customer discovery and updates to the existing APIs. |
| 2026-12-04 10:57 | Amit | Added: native account, activity and messaging screens | Make the customer tabs accessible using the existing APIs. |
| 2026-12-03 22:24 | Amit | Modified: mobile mockup path | Apps moved under the apps directory. |
| 2026-12-03 16:00 | Amit | Modified: native customer home | Use the existing mobile mockup as the design reference for the native app. |
| 2026-12-03 14:29 | Amit | Modified: native marketplace home | Align the mobile home layout with the web reference. |
| 2026-12-03 13:36 | Amit | Modified: native Expo SDK and Node requirement | Upgrade the native app to SDK 58 and its compatible runtime. |
| 2026-12-03 13:04 | Amit | Modified: native discovery | Match web search wording, city coverage and paginated results. |
| 2026-12-03 12:45 | Amit | Added: native discovery starter | Begin the React Native client using the web marketplace and existing public APIs as reference. |

