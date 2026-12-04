# Shared packages

- `api-contract/` contains the draft OpenAPI contracts for backend capabilities.
- `shared/taxonomy-search.js` provides industry search used by both web and mobile.
- `shared/i18n/`, `shared/status-vocabulary/` and `design-tokens/` are placeholders; they are not yet shared implementations.

Run the shared search checks from the repository root with `node --test tests/contract/taxonomy-search.test.mjs`.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-04 21:32 | Amit | Added: shared package inventory | Clarify what is implemented and what remains a placeholder. |
