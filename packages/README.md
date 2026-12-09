# Shared packages

- `api-contract/` contains the draft OpenAPI contracts for backend capabilities.
- `shared/taxonomy-search.js` provides industry search used by both web and mobile.
- `shared/payment-amount.js` converts payment-record form amounts to safe integer minor units for both apps.
- `design-tokens/` provides the shared body font and separate web and mobile brand and ink palettes. Both apps import these Tailwind theme definitions; their existing palettes remain distinct.
- `shared/i18n/` and `shared/status-vocabulary/` are placeholders; they are not yet shared implementations.

Run the shared search checks from the repository root with `node --test tests/contract/taxonomy-search.test.mjs`.
Run the OpenAPI checks with `npm run test:contracts` from `backend/` after installing its dependencies; see `tests/README.md` for their scope.

Both frontend Dockerfiles require the repository root as their build context so they can copy the shared packages. Run `docker build -f apps/web/Dockerfile -t vendorverse-web .` or `docker build -f apps/mobile/Dockerfile -t vendorverse-mobile .` from the repository root. Pass `--build-arg VITE_API_BASE_URL=<api-url>` to configure the API at build time; without it the apps use their mock mode.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-05 12:05 | Amit | Added: shared payment amount conversion | Keep payment-record validation consistent across clients. |
| 2026-12-05 11:42 | Amit | Added: frontend Docker build context | Ensure container builds can access the shared packages. |
| 2026-12-04 22:41 | Amit | Added: design token inventory | Document the shared font and existing platform palettes. |
| 2026-12-04 22:35 | Amit | Added: OpenAPI validation command | Make the contract checks discoverable. |
| 2026-12-04 21:32 | Amit | Added: shared package inventory | Clarify what is implemented and what remains a placeholder. |
