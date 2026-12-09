# VendorVerse native app

This is the React Native client for Android and iOS, built with Expo. The customer home uses a mobile-focused layout with the web marketplace?s discovery options. The current native slice covers public India marketplace discovery: categories, city selection, search, supplier and manufacturer filters, paginated vendor cards and vendor profiles. Explore provides search, category, location and vendor-type filters with a clear-all action. It groups eligible public listings by vendor, so vendors without a matching public listing do not appear; pagination is based on listings. It uses the same backend endpoints as the web app. The marketplace header offers customer and vendor sign-up and OTP sign-in in a dialog; sign-up verifies phone and email, while vendor onboarding and Google sign-in remain unavailable. Signed-out activity, messages and profile screens explain their purpose and open the common sign-in dialog. The client also supports OTP sign-in, viewing customer activity and conversation threads, starting vendor conversations, sending messages, viewing and editing basic profile details, saving vendors, and viewing and marking notifications read. Vendor profiles display verified roles and public reviews. The notification inbox currently shows the latest 50 items; deep links and older pages are not yet available. Sessions are held in memory and end when the app restarts. Activity includes purchase orders and transaction details, with booking cancellation and completion, quote review and acceptance, and selected work order and purchase order actions. Vendor profiles show listings already loaded for the current Explore search and filters; selecting one opens its detail screen, with booking for services and single-listing quotation requests. Additional matching listings may be loaded through Explore pagination. Existing bookings remain accessible under Marketplace bookings in Activity. Sales agents whose account context includes `SALES_AGENT` can access their dashboard, leads, lead creation and status updates, activity logs, follow-ups, performance and profile. Assisted onboarding, tasks and commissions are unavailable on the live path. Agent sign-in is subject to the backend's privileged-login configuration and MFA limitations. Recurring booking creation, multi-vendor RFQs, other transaction actions, full location selection, and vendor and administrative workflows are not yet implemented in this client. The mockup sync matrix primarily describes the existing web and mobile mockups; native parity is incomplete.

## Run

1. Install Node.js 22.13 or later and run `npm install` in this directory. This app uses Expo SDK 58.
2. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_BASE_URL` to the backend's reachable `/v1` URL. A physical phone needs the development machine's LAN address; `localhost` points to the phone itself. Use HTTPS for deployed environments.
3. Start the backend and run `npm start`. Open the project in a compatible Expo Go app or development build. Use `npm run android` or `npm run ios` for an emulator or simulator.

The app displays a connection message when no API URL is configured. Discovery depends on live market and listing data in the backend; an empty market is not demo content. In customer activity, order and contract details also show informational payment records and allow Mode B records when the transaction is eligible. The native client does not yet provide vendor-side Mode A entry or booking and accepted-terms payment entry points.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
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

