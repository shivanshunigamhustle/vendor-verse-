# CI and operational checks

GitHub Actions runs `.github/workflows/ci.yml` on pushes and pull requests. It installs dependencies from the lockfiles, builds and tests the backend and both web apps, exports the native Android JavaScript bundle, and checks shared contracts and documentation. The native export is not an APK or a device test. The workflow does not deploy or run database integration tests; it also does not enable GitHub branch protection automatically.

After a deployment, run `node infra/check-deploy.cjs https://<api-origin> https://<site-origin> [...]`, using the actual deployed site origins. It checks API liveness and database readiness, site CORS preflights (including POST and the content-type header), successful site and script responses, and the API URL in site bundles. A failure exits nonzero. This is a manual check, not an alerting service.

For continuous monitoring, configure an external HTTP monitor against `/v1/health/ready` and alert the operator when it returns a non-2xx response or times out. Use `/v1/health/live` separately to distinguish an unreachable process from a database readiness failure. Choose the polling frequency and alert destination in the monitoring provider; neither is configured in this repository. Check backend logs for `Database readiness check failed` and database availability when readiness fails. Check hosting logs and process restarts if liveness fails. After recovery, rerun the deployment check and verify both endpoints.

Readiness only tests a database connection; it does not verify migrations, external providers, or complete user journeys. The backend currently uses a local/test OTP provider and is not production-ready; see [backend setup](../backend/README.md) before exposing it.
