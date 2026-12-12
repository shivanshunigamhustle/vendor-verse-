# Repository-level tests

Run `node --test tests/contract/*.test.mjs` from the repository root to check shared taxonomy search and payment amount conversion used by both apps. This requires a recent Node.js version with the built-in test runner and automatic ES module detection (Node 22 or later).

Run `node --test tests/contract/native-profile-mode.test.cjs` to check native customer and vendor mode selection, including incomplete account context.

To check the OpenAPI files, install the backend dependencies with `npm ci` in `backend/`, then run `npm run test:contracts` there. These tests parse each contract and check its OpenAPI version, required root fields, local references, operation ID uniqueness, responses and required path parameters. They do not fully validate the OpenAPI specification or test the running backend against the contracts.

The existing `vendor-workspace-dark-mode.spec.js` is an older Playwright suite. It assumes dark mode is enabled and a vendor can be signed in through a seeded local storage value; these assumptions need reconciliation with the current application before the suite can be relied on. The `acceptance/`, `e2e/` and `load/` directories are placeholders, not evidence that those test suites exist. App-specific and backend tests live alongside their respective projects.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-10 17:09 | Amit | Added: native profile mode checks | Verify that account context controls customer and vendor navigation. |
| 2026-12-05 12:05 | Amit | Added: payment amount checks | Cover the shared conversion used by both payment-record forms. |
| 2026-12-04 22:35 | Amit | Added: OpenAPI contract checks | Make contract validation repeatable and describe its limits. |
| 2026-12-04 21:32 | Amit | Added: repository test inventory | Document the runnable shared checks and current suite limitations. |
