# Local PostgreSQL

This Compose file starts PostgreSQL 16 for local development. It uses a local-only password and binds the database port to localhost; it is not a production configuration. Install Docker and its Compose plugin before starting.

From the repository root:

```sh
docker compose -f infra/docker/compose.yaml up -d
docker compose -f infra/docker/compose.yaml ps
```

Copy `backend/.env.example` to `backend/.env` if needed, and set:

```dotenv
DATABASE_URL=postgresql://vendorverse:vendorverse-local-only@127.0.0.1:5432/vendorverse
DATABASE_SSL=false
```

Fill in the other required settings described in [the backend setup](../../backend/README.md), then run `npm run db:migrate` from `backend/`. If port 5432 is in use, set `POSTGRES_PORT` in your shell before starting Compose and use the same port in `DATABASE_URL`.

Stop the database with `docker compose -f infra/docker/compose.yaml down`. Data persists in the Compose volume across restarts. Removing that volume permanently deletes the local database.

## Change Log

| Date & time (YYYY-MM-DD HH:MM, local) | Updated by | Change | Reason |
|---|---|---|---|
| 2026-12-15 10:57 | Amit | Added: local PostgreSQL setup | Make backend development easier to start. |
