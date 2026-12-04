# Repository-level tests

Run `node --test tests/contract/taxonomy-search.test.mjs` from the repository root to check the shared taxonomy search used by both apps. This requires a recent Node.js version with the built-in test runner and automatic ES module detection (Node 22 or later).

The existing `vendor-workspace-dark-mode.spec.js` is an older Playwright suite. It assumes dark mode is enabled and a vendor can be signed in through a seeded local storage value; these assumptions need reconciliation with the current application before the suite can be relied on. The `acceptance/`, `e2e/` and `load/` directories are placeholders, not evidence that those test suites exist. App-specific and backend tests live alongside their respective projects.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-04 21:32 | Amit | Added: repository test inventory | Document the runnable shared checks and current suite limitations. |
