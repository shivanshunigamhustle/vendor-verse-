# VendorVerse native app

This is the React Native client for Android and iOS, built with Expo. The customer home follows the existing `mobile/` browser mockup. The current native slice covers public India marketplace discovery: categories, city selection, search, paginated results, listing details, and honest price and availability labels. It uses the same backend endpoints as the web app. The client also supports OTP sign-in, viewing customer activity and conversation threads, sending messages, viewing and editing basic profile details, saving vendors, and viewing and marking notifications read. The notification inbox currently shows the latest 50 items; deep links and older pages are not yet available. Sessions are held in memory and end when the app restarts. Activity includes purchase orders and transaction details, with booking cancellation and completion, quote review and acceptance, and selected work order and purchase order actions. Creating bookings and RFQs, other transaction actions, starting conversations, full location selection, and vendor and administrative workflows are not yet implemented in this client. The mockup sync matrix describes the existing web and mobile mockups, not native parity.

## Run

1. Install Node.js 22.13 or later and run `npm install` in this directory. This app uses Expo SDK 58.
2. Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_BASE_URL` to the backend's reachable `/v1` URL. A physical phone needs the development machine's LAN address; `localhost` points to the phone itself. Use HTTPS for deployed environments.
3. Start the backend and run `npm start`. Open the project in a compatible Expo Go app or development build. Use `npm run android` or `npm run ios` for an emulator or simulator.

The app displays a connection message when no API URL is configured. Discovery depends on live market and listing data in the backend; an empty market is not demo content.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-04 16:51 | Amit | Added: native customer activity details and actions | Let customers review and update supported transactions. |
| 2026-12-04 16:46 | Amit | Added: native saved vendors and notification inbox | Connect customer discovery and updates to the existing APIs. |
| 2026-12-04 10:57 | Amit | Added: native account, activity and messaging screens | Make the customer tabs accessible using the existing APIs. |
| 2026-12-03 22:24 | Amit | Modified: mobile mockup path | Apps moved under the apps directory. |
| 2026-12-03 16:00 | Amit | Modified: native customer home | Use the existing mobile mockup as the design reference for the native app. |
| 2026-12-03 14:29 | Amit | Modified: native marketplace home | Align the mobile home layout with the web reference. |
| 2026-12-03 13:36 | Amit | Modified: native Expo SDK and Node requirement | Upgrade the native app to SDK 58 and its compatible runtime. |
| 2026-12-03 13:04 | Amit | Modified: native discovery | Match web search wording, city coverage and paginated results. |
| 2026-12-03 12:45 | Amit | Added: native discovery starter | Begin the React Native client using the web marketplace and existing public APIs as reference. |

