# Backend infrastructure

Courtside runs as a Next.js web process and a separate BullMQ ingestion worker. PostgreSQL stores normalized feed snapshots and job runs. Redis stores shared feed results, refresh locks, request counters, metrics, and BullMQ jobs.

## Local development

Requirements are Node.js 22.12 or newer, npm, and Docker Compose. Create `.env.local` with the local database and Redis URLs shown in the [README](../README.md#local-infrastructure).

~~~bash
npm install
npm run infra:up
npm run db:deploy
npm run dev
~~~

Run the worker in a second terminal with `npm run worker`. The example uses host ports 15432 and 16379. Set `POSTGRES_PORT` or `REDIS_PORT` in the Compose environment and update the connection URLs if those ports are occupied.

To run the complete local stack in containers, build the shared image with `docker compose --profile app build web`, then run `docker compose --profile app up --no-build`. The migration service runs before the web and worker services. `WEB_PORT` can change the host web port. Compose credentials are for local development. Container volumes persist across normal restarts.

## Deployment

Set `DATABASE_URL` and `REDIS_URL` in the web and worker environments. Use the database connection string appropriate for the deployment and run `npm run db:deploy` as a release step before starting the new processes. Build with `npm run build`, start the web process with `npm run start`, and run `npm run worker` as a continuously running process. The worker needs a persistent Redis connection and is intended for a container or VM process manager.

The Dockerfile builds both processes from the same image. The included Compose file is a local development example. Production deployments should supply managed service connection settings, backups, capacity planning, and an external log and metrics collector.

## Data flow

The NBA service checks its local cache and Redis, coordinates refreshes through a short Redis lock, and fetches the provider when needed. Successful responses are stored in PostgreSQL when configured. On feed failure, an eligible cached or database snapshot can be returned with its stale flag. Redis outages fall back to process-local caching and request limits. Database write failures are logged and do not prevent a successful upstream response.

The worker schedules scoreboard updates every two minutes, standings every 15 minutes, and team metadata and cleanup daily. It records each attempt in `JobRun` and retries failed jobs up to three times with exponential backoff. Cleanup removes snapshots and job runs older than 30 days. The worker requires both services and reports failure if snapshot persistence fails.

## Operations

- `GET /api/health/live` reports process liveness.
- `GET /api/health` reports PostgreSQL and Redis readiness, worker heartbeat status, and the latest completed scoreboard sync. It returns 503 when either dependency is unavailable or unconfigured.
- `GET /api/metrics` exposes Prometheus-style request counts and accumulated request duration in milliseconds. Redis counters are shared across instances. Without Redis, counters are local to the process.
- API requests and worker events emit structured JSON logs. Monitor failed jobs, stale heartbeats, feed failures, and HTTP 429/503 responses.
- `API_REQUESTS_PER_MINUTE` sets the shared API request capacity per minute, defaulting to 600. The ESPN service separately limits upstream calls to 30 per minute. These limits are operational capacity controls.

The app currently has no user accounts or personalized data, so authentication is not required for its public read-only features. The public ESPN feeds have no availability guarantee. Review data usage rights before public or commercial deployment.

## Verification

~~~bash
npm test
npm run lint
npm run test:integration
npm run build
~~~

The integration test requires the configured PostgreSQL and Redis services and a deployed migration. It uses a temporary, uniquely dated snapshot and removes its own test records.
