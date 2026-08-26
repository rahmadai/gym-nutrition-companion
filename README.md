# Gym Companion

Mobile-first Gym Companion MVP foundation for ai-server. This is a modular Next.js monolith: the web app owns the UI and route handlers, while database access, validation, and domain modules remain isolated under `src/` for later expansion.

Milestone 1 implements persisted onboarding: profile setup, optional private body-scan upload, server-side OpenRouter extraction and review/edit confirmation, goals, training preferences, and a Plan Ready summary. Workout programming, food analysis, authentication, and progress calculations remain later milestones.

## Stack

- Next.js App Router + React + TypeScript (strict mode)
- Tailwind CSS with shadcn/ui-compatible configuration
- PostgreSQL + Drizzle ORM and migrations
- Zod runtime validation
- ESLint + Prettier
- Vitest
- Docker Compose for the app and a private PostgreSQL service

## Requirements

- Node.js 20+
- npm 10+
- Docker Engine and Docker Compose (for PostgreSQL or the full production-like stack)

On Ubuntu 24.04, the repository includes `scripts/install-docker-ubuntu.sh` to install Docker Engine, Buildx, and the Compose plugin from Docker’s official apt repository. It requires one sudo-capable user action because installing and enabling the Docker daemon changes host-level services:

```bash
bash scripts/install-docker-ubuntu.sh
newgrp docker
docker run hello-world
docker compose version
```

The `docker` group grants root-equivalent access. If your account cannot use sudo, ask the server administrator to run the installer and add your account to the Docker group.

## Local development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local environment configuration:

   ```bash
   cp .env.example .env
   ```

3. Start PostgreSQL:

   ```bash
   docker compose up -d db
   ```

4. Apply the Drizzle migrations:

   ```bash
   npm run db:migrate
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

Open <http://localhost:3000>. The health endpoint is available at <http://localhost:3000/api/health>.

If PostgreSQL is already running locally, set `DATABASE_URL` in `.env` to that instance instead of starting the Compose database. Next.js loads this file for local development, and keeping it at the repository root also lets Drizzle CLI commands use the same connection settings.

## Check the server from a Mac over Tailscale

The Compose services bind to loopback on the Linux server, so PostgreSQL is not exposed to the tailnet and the app is not directly published on the server's Tailscale interface. Use an SSH tunnel for private validation:

1. Confirm the server is reachable from the Mac. With Tailscale MagicDNS enabled, use its machine name; otherwise use the server's Tailscale IP:

   ```bash
   tailscale ping ai-server
   ```

2. On the server, start the production-like stack if it is not already running:

   ```bash
   cd /path/to/gym-nutrition-companion
   docker compose up -d --build
   ```

3. From the Mac, forward local port 3000 to the server's loopback port:

   ```bash
   ssh -N -L 3000:127.0.0.1:3000 <server-user>@ai-server
   ```

   Keep this terminal open, then visit <http://localhost:3000> on the Mac. Verify the database-backed health check with:

   ```bash
   curl http://localhost:3000/api/health
   ```

The response should include `"status":"ok"` and `"database":"connected"`. This tunnel is preferred for checking the deployment; do not publish PostgreSQL directly over Tailscale.

## Validation

Run the same checks used for the M0 Definition of Done:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Optional formatting check:

```bash
npm run format:check
```

## AI observability and analytics

Food upload and analysis emit structured, correlation-linked operational logs. Logs include provider/model, feature, duration, success state, and schema-validation outcome; upload failures are logged separately from provider failures. Sanitization excludes secrets, images, prompts, and raw model payloads.

Analytics is an optional host-injected boundary (`__aiServerAnalytics`) and is non-blocking. The current UI emits setup target generation, upload/analysis lifecycle, food item edits/add/remove, meal confirmation/manual entry, meal deletion, daily completion, and nutrition-screen view events.

The optional beginner-friendly text explanation is intentionally deferred: the current product has no suitable text-explanation boundary, and deterministic nutrition values must remain authoritative. Normal tests use injected providers and do not make OpenRouter requests or consume credits.

## Database workflow

The initial schema lives in `src/db/schema.ts`. After changing it, generate a migration and review it before applying:

```bash
npm run db:generate
npm run db:migrate
```

For local experimentation only, `npm run db:push` applies the schema without creating a migration. Do not use it as the production deployment step.

## Production-like startup

Copy `.env.example` to `.env` and replace the database password before exposing the service. Then build and start the app with PostgreSQL:

```bash
docker compose up -d --build
```

The app listens on port 3000 by default (`APP_PORT` changes the host port). Keep PostgreSQL private; put the app behind the existing Linux server reverse proxy and terminate HTTPS there. Persistent database data is stored in the `postgres_data` Docker volume.

The container applies the checked-in Drizzle migrations before starting the standalone Next.js server. If a migration fails, the app does not start, making the deployment failure visible to the reverse proxy/health monitor.

To run the runtime migrator explicitly against the Compose database, use the app container's environment:

```bash
docker compose exec app node scripts/migrate.mjs
```

If the app container is not running, run the migrator as a one-off container instead:

```bash
docker compose run --rm app node scripts/migrate.mjs
```

For a deployment, `docker compose up -d --build app` rebuilds the image and runs the same migrator before starting the server. From the host, the runtime script requires `DATABASE_URL` to be exported explicitly because it does not load `.env` itself:

```bash
DATABASE_URL='postgresql://<user>:<password>@127.0.0.1:<port>/<database>' npm run db:migrate:runtime
```

Run migrations against the Compose database from the host when needed:

```bash
DATABASE_URL=postgresql://gym_companion:change-me-in-production@localhost:5432/gym_companion npm run db:migrate
```

## Routes

- `/` — home dashboard shell
- `/workout` — workout placeholder overview
- `/food` — daily nutrition totals, meal history, and photo/manual meal logging
- `/progress` — weekly progress placeholder
- `/onboarding` — persisted profile, body-scan, goal, training preference, and Plan Ready flow
- `/api/health` — JSON service/database health check

The approved Stitch references are kept under `references/stitch/`. Their visual hierarchy informed the reusable tokens and components; they are not runtime assets.
