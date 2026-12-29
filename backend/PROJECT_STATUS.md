# VendorVerse Backend: Build Status and Remaining Work

**Status date:** 24 December 2026  
**Scope:** backend repository at `backend/`  
**Purpose:** one working inventory of what exists, what is partial, what is blocked, and what still needs implementation.

This document describes code present in this repository. A route or module being implemented does not by itself mean the feature is production-ready, connected to a client, or deployed successfully. The previously used hosted Render PostgreSQL database is reported as corrupted; treat its contents as unavailable and do not assume that its data or schema can be recovered. Repository migrations and seeds are the reproducible source for rebuilding a clean database.

## Executive summary

VendorVerse backend is a TypeScript/NestJS modular monolith backed by PostgreSQL. It has substantial Phase 1 coverage: authentication and sessions, accounts, vendor onboarding, taxonomy and geography, listings and moderation, discovery/search, conversations, bookings and transaction workflows, trust/cases, admin/RBAC, agents, plans, and supporting platform plumbing.

Google sign-in **is implemented**. The backend verifies Google ID tokens against the configured client ID, requires a verified Google email, creates or finds an account by the stored Google subject, persists the identity separately, assigns a customer role on registration, and issues the normal application session. It is exposed at `POST /v1/auth/google`; migration `021_google_identities` creates the identity table. Accounts are not automatically linked just because their email matches. Secure account linking and recovery are still missing. Production Google-only sign-in can be configured, but privileged Google access can bypass MFA only when explicitly enabled because MFA itself is not implemented.

The largest current launch blockers are real OTP delivery, MFA and account recovery/linking, production file storage and malware scanning, notification channel providers, rebuilding and verifying the database after the reported Render corruption, and several unfinished business workflows listed below.

## Implemented areas

| Area | Implemented capability | Current boundary / caveat |
|---|---|---|
| Application foundation | NestJS modules, PostgreSQL access, environment validation, CORS, Swagger/OpenAPI, health/readiness endpoints, standardized problem responses and correlation IDs. | Hosting values, secrets and external services must be configured per environment. |
| Authentication and sessions | Google login/registration, OTP challenge flow, admin ID/password login, JWT access tokens, persisted sessions, refresh, logout, revocation, role-aware requests, rate limits and password hashing. | OTP provider is local/test-only or disabled; no real SMS/email delivery. MFA endpoint returns 503. No secure Google account-linking/recovery flow. Native app Google flow is not implemented. |
| Accounts | Current-user profile, customer/vendor mode switching, saved locations, sessions, notification preferences, data-request recording. | BUSINESS mode is unavailable. Data requests are recorded only; identity verification, fulfilment and retention policies remain open. |
| Vendors and verification | Vendor profiles, configurable vendor-role catalogue, service areas, documents, verification submissions/history, reviewer queues and reasoned decisions. | Web/mobile verification and role screens are not fully wired. Evidence policy/expiry decisions remain open where unspecified. |
| Taxonomy and geography | Countries, regions, cities, localities, market-aware taxonomy, admin category lifecycle/order/merge tools, category suggestions and launch geography/reference seeds. | Categories require admin setup. Eligible-listings visibility and category verification enforcement are incomplete. |
| Listings and supply | Listings, media metadata, availability/capacity, publication gates, moderation, duplicate flags, profile-image review and hold-aware visibility. | Real storage/scanning is not configured. Some publication gate inputs are unavailable; policy and client wiring remain. |
| Discovery and engagement | Public discovery, organic ranking, favourites, universal search, conversations, message masking, contact consent and inbox notification records. | No real push/SMS/email notification providers. Discovery does not enforce category verification. |
| Transactions | Remote and standard bookings, booking series/modifications, RFQs, quotes/revisions, work orders, contracts/milestones, purchase orders, dispute linkage and informational payment records. | Payment records do not move money. Platform checkout, funds movement and some open transaction operations (O-06/O-08) are out of scope/not implemented. Workflow notification delivery is absent. |
| Trust and support | Reviews/responses, reports, cases, appeals, admin triage and case outcomes surfaced to transaction parties. | Reviews and trust features are partial: moderation/badges, evidence, vendor-target appeals, holds and enforcement remain. Staff-entered state/severity/SLA conventions are not fully productized. |
| Admin and RBAC | Permission-guarded admin routes, role assignment, audit reads, config/settings, dashboard counts, taxonomy/listing/verification queues and operational review actions. | Settings are stored but runtime consumers (for example maintenance mode) are not wired. Dashboard is partial. |
| Agent and subscription | Agent leads, activities, follow-ups, tasks and performance; plan catalogue, plan versions/status, subscriptions and lead usage; invoice reads; sponsored campaign drafts/review/status. | Assisted-onboarding consent and commission model remain. Plan selection activates without payment; billing callbacks are missing. Invoice tax calculation/numbering/issuance await CFG-16. Sponsored activation awaits publication/commercial rules. |
| Platform reliability plumbing | Audit events, transactional outbox, in-process dispatcher/retry/dead-lettering, idempotency keys, configurable rate limits and scheduled transaction deadline processing. | Dispatcher is in-process, not a separate worker. No idempotency cleanup job. Fixed retry settings are engineering constants. |
| Database | Ordered, checksummed up/down SQL migrations through `021_google_identities`, migration status/rollback commands, reference seeds and local integrity verification tooling. | Prior Render database is reported corrupted. A fresh database must be provisioned, migrated, seeded and checked before it can be treated as the active environment. |

## Google authentication details

The Google endpoint accepts an ID-token credential and a `login` or `register` intent. The server verifies token audience using `GOOGLE_CLIENT_ID`, rejects invalid credentials and unverified email, and persists the Google subject in `google_identities`. Registration creates a customer account and profile. Login requires an already-linked Google identity; matching email alone does not link an existing account. Google sessions use the backend's regular access/refresh session mechanism.

For production Google-only mode, the environment needs `APP_ENV=production`, `OTP_PROVIDER=disabled`, the production `GOOGLE_CLIENT_ID`, and normal database/JWT/CORS/hosting configuration. `ALLOW_PRIVILEGED_GOOGLE_SIGNIN=true` permits linked admin/agent identities to sign in without MFA; use this only as an explicit product/security decision. OTP, email linking and recovery are unavailable in this mode. The web instructions and limitations are also recorded in `README.md`.

## Database incident and recovery status

The team reports that the remote Render database used recently became corrupted. This repository documents that migrations were previously applied to Render, but that history does not establish the present health or recoverability of the affected database. No claim is made here that the database has been repaired or that its data has been recovered.

Recommended clean recovery sequence:

1. Provision a new PostgreSQL 16 database and preserve/export the old instance only if Render still allows safe access and recovery is desired.
2. Point a local or staging backend at the new database; keep production traffic off it until checks pass.
3. Run `npm run db:migrate`, then `npm run db:seed`, and inspect `npm run db:status`.
4. Run `npm run db:verify` only against a throwaway local database: it drops tables and refuses non-local hosts.
5. Create required admin credentials/first Super Admin through the documented CLI flows, then run service and deployment smoke checks against the new environment.
6. Reconfigure `DATABASE_URL`, `DATABASE_SSL`, secrets and application URLs for the intended deployment; validate readiness, CORS and client bundle API URLs.

Data restoration, if needed, depends on a usable backup or a recoverable source database. The repository contains schema migrations and demo/reference seeds, not a backup of production user or transaction data.

## Remaining implementation work

### P0: restore a trustworthy runtime

- Replace the corrupted Render database with a clean, verified database and confirm migration/seed state. Determine separately whether any data can be recovered from backups.
- Configure and validate production database connectivity, secrets, CORS, host binding, health/readiness checks and deployment smoke checks.
- Select and integrate private object storage and a malware scanner. Until then file APIs fail closed in production, so verification evidence and listing media flows cannot complete end to end.
- Add real notification providers and channel configuration for email, SMS and/or push. Inbox records and outbox delivery attempts exist, but channel delivery is not implemented.
- Decide and implement a real OTP delivery provider before enabling phone/email OTP in production.

### P1: authentication and account lifecycle

- Implement MFA for privileged accounts and remove the production dependency on privileged Google sign-in bypass where policy requires MFA.
- Implement secure account linking, account recovery, and a user-facing path for existing accounts to add a Google identity.
- Implement native-app Google sign-in and complete client integration for supported auth flows.
- Implement BUSINESS account persistence and mode switching.
- Define and implement data-request verification, fulfilment, deletion/export and retention rules.

### P1: complete the main marketplace workflows

- Wire web/mobile verification and vendor-role screens to the existing backend APIs.
- Finish the file-backed evidence/media flows once storage and scanning exist.
- Enforce category verification and eligible-listing behavior in taxonomy/discovery according to the product rules.
- Complete review moderation, trust badges, report evidence, vendor-target appeals, holds and enforcement workflows.
- Wire notification events for booking/RFQ/quote/work-order/contract and other customer-facing lifecycle changes.
- Implement the remaining transaction decisions tracked as O-06 and O-08, and decide whether payment-provider checkout/funds movement is in scope. Current payment records are informational only.

### P1: commercial and operations workflows

- Integrate a billing provider, subscription callbacks and payment lifecycle; current plan selection activates without payment.
- Implement invoice tax calculation, numbering and issuance after CFG-16 is decided.
- Finish sponsored campaign activation after publication gates and commercial rules are defined.
- Complete agent assisted-onboarding consent and commission rules.
- Wire stored admin settings to runtime behavior, including maintenance mode, and expand the dashboard beyond its current operational counts.

### P2: production hardening and completeness

- Add a separate worker process or otherwise define resilient outbox execution across multiple backend instances.
- Add cleanup/retention jobs for expired idempotency and other time-bound records where policy requires them.
- Review provider timeouts, retries, observability, alerting, backup/restore drills and incident runbooks after the database incident.
- Finish client integration and verify that screens use the API rather than mock/in-memory state.
- Resolve remaining open CFG/O product decisions before encoding fixed vocabularies or policies in the schema.

## Local validation and useful commands

From this backend directory:

- `npm run build` — compile the backend.
- `npm test` — run unit/service tests; tests use explicit test configuration and do not require a live database.
- `npm run lint` — lint the backend.
- `npm run db:migrate` — apply pending migrations.
- `npm run db:seed` — load idempotent reference data.
- `npm run db:status` — inspect migration state/checksums.
- `npm run db:verify` — destructive schema/integrity check, local throwaway database only.
- `npm run demo:smoke` — exercise selected auth/search/booking/RFQ flows against a running API and write demo rows.

See `README.md` for the complete implemented route inventory, environment variables, local setup, schema rules and demo details. Treat this status document as a summary; update it when module scope, decisions, deployment state or the database recovery status changes.
