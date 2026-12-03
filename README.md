# WairaManager

Internal work-tracking app for the Waira team: projects, work items with traceability
(Epic → Story → Task, plus Bugs), links between items, a full audit history, and photo/file
attachments for bug reports. Built mobile-first and planned as an installable PWA.

## Status

| Feature | State |
|---|---|
| Login, roles (Admin / Member), team management | Done |
| Login rate limiting (per account and per IP) | Done |
| Projects (create, archive) | Done |
| Work items: hierarchy, links, bug fields, audit history | Done |
| Attachments (photos from the phone, PDF, video, logs) | Done |
| Kanban board (drag & drop, touch-friendly) | Done |
| Comments (with `#123` links) | Done |
| PWA (installable, offline page) | Done |
| Change own password (signs out other devices) | Done |
| Production deploy (Docker on VPS) | Image + compose ready; not yet deployed to the VPS |

The task log lives in [`odd/tasks/mvp.md`](odd/tasks/mvp.md).

## Stack

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router, Server Actions, Cache Components), React 19, TypeScript |
| UI | Tailwind CSS 4, lucide-react |
| Data | PostgreSQL 16, Prisma 7 (`@prisma/adapter-pg`) |
| Validation | zod |
| Auth | Email + password (bcryptjs), JWT in an httpOnly cookie (jose) |
| Tests | Vitest |
| Package manager | pnpm |

## Architecture

Screaming / hexagonal: each business context lives in `src/modules/<context>` and is split into
`domain` (pure rules, no framework), `application` (use cases that receive their dependencies)
and `infrastructure` (Prisma, cookies, disk). `src/app` only holds routes, pages and Server
Actions that wire use cases to their adapters.

```
src/
├── app/                      routes, pages, Server Actions
├── components/               shared UI
├── modules/
│   ├── auth/                 login, session, rate limiting, data access layer
│   ├── users/                team members
│   ├── projects/
│   ├── work-items/           hierarchy rules, audit diff, use cases
│   └── attachments/          upload validation, storage port + local disk adapter
├── shared/infrastructure/    Prisma client
└── proxy.ts                  optimistic auth redirect (Next 16 "proxy", formerly middleware)
```

Authorization is enforced close to the data: every page and Server Action calls
`requireUser()` / `requireAdmin()` from the data access layer, which re-checks the database,
so a deactivated user loses access immediately.

## Getting started

Requirements: Node 22+, pnpm, Docker.

```bash
# 1. Database (Postgres on port 5444 to avoid clashing with other local projects)
docker compose up -d

# 2. Dependencies (also generates the Prisma client)
pnpm install

# 3. Environment: create a .env file in the project root with
#    DATABASE_URL="postgresql://waira:waira@localhost:5444/waira_manager?schema=public"
#    AUTH_SECRET="<at least 32 random characters, e.g. openssl rand -hex 32>"
#    STORAGE_DIR="./storage"

# 4. Schema
pnpm db:migrate

# 5. First admin (credentials are passed on the command line, never stored)
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='a-long-password' SEED_ADMIN_NAME='Your Name' pnpm db:seed

# 6. Run
pnpm dev        # http://localhost:3000
```

## Production (Docker)

`docker-compose.prod.yml` runs Postgres, a one-off `migrate` job (`prisma migrate deploy`, built without
the Next build) and the app (Next.js standalone server, ~300 MB image, non-root). The app starts only after migrations succeed.

```bash
# .env next to the compose file (never commit it)
#   POSTGRES_PASSWORD="<random>"
#   AUTH_SECRET="<at least 32 random characters>"
#   APP_PORT=3010   # optional, host port (3000 is taken by the Dokploy panel)
#   SEED_ADMIN_EMAIL=you@example.com          # main admin, created on deploy
#   SEED_ADMIN_PASSWORD="<8+ characters>"
#   SEED_ADMIN_NAME="Your Name"               # optional
docker compose -f docker-compose.prod.yml up -d --build
```

The `migrate` job ensures the main admin exists on every deploy when `SEED_ADMIN_EMAIL` and
`SEED_ADMIN_PASSWORD` are set. It never overwrites an existing user's password, so changing it later
from `/account` sticks.

- Put HTTPS in front (Dokploy/Traefik, Caddy, ...): the session cookie is `Secure` in production and the
  PWA only installs over HTTPS.
- Data lives in two named volumes: `pgdata` (database) and `attachments` (uploaded files). Back up both.
- Login rate limiting is in memory: run a single app replica.
- Sized for a small team: memory limits of 384 MB (app) and 256 MB (Postgres), Postgres tuned for few
  connections, a 5-connection DB pool (`DB_POOL_MAX`), rotated logs. Measured idle: ~70 MB app, ~35 MB DB.
- `next build` needs ~1-2 GB of RAM: on a small VPS add swap or build elsewhere. After a deploy,
  `docker image prune -f` frees the old images (the migrator image is the large one, ~2 GB).

## Scripts

| Script | Purpose |
|---|---|
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm lint` | ESLint |
| `pnpm db:migrate --name <change>` | Create and apply a migration, then regenerate the Prisma client |
| `pnpm db:seed` | Create or promote the first admin |
| `pnpm db:studio` | Browse the database |
| `pnpm icons` | Regenerate the app icons (`scripts/gen-icons.mjs`) |

## Rules worth knowing

- **Hierarchy:** Epic → Story → Task. A Bug hangs from a Story or an Epic. A parent must be in the
  same project; links (Related, Blocks, Duplicates) may cross projects. An item's type never changes.
- **Ids:** work items use a global number (`#123`) so commits and PRs can reference them later.
- **History:** every field change, link and attachment is written to the audit trail in the same
  transaction as the change.
- **Attachments:** up to 10 MB per file and 25 MB per upload. The type is detected from the file's
  bytes (JPG, PNG, GIF, WebP, HEIC, PDF, MP4, `.txt`/`.log`), files are stored under generated
  names in `STORAGE_DIR`, and they are only served to signed-in users.
- **Board:** `/projects/<KEY>/board` shows Stories, Tasks and Bugs (Epics are tracked through their
  children) in New / Active / Resolved / Closed columns. Dragging a card across columns changes its
  state (recorded in the history); dragging inside a column reorders it. On a phone, long-press a
  card to drag it and swipe sideways to move between columns.
- **Comments:** plain text (never rendered as HTML); `#123` becomes a link to that work item. Only
  the author can edit (marked "edited"); the author or an admin can delete.
- **PWA:** manifest in `src/app/manifest.ts`, service worker in `public/sw.js` (registered only in
  production builds). It caches only build assets and icons and shows `public/offline.html` when
  there is no connection; pages, RSC payloads, attachments and mutations are never cached, so a
  shared phone keeps no one's data. Installing requires HTTPS (localhost is the only exception), so
  phones can install it once it runs on the VPS. On iPhone the app shows a hint: Share → Add to Home Screen.
- **Passwords:** `/account` changes your own password (current password required, same rate limit
  as the login). Changing it revokes every session issued before the change, so other devices are
  signed out; the current device gets a fresh session. A deactivated or revoked session is sent to
  `/api/auth/expired`, which clears the cookie before showing the login page.
- **Login limits:** 5 failures in 15 minutes lock an account for 15 minutes; 20 failures from one
  IP lock it for 30 minutes. Counters live in memory (single instance).
