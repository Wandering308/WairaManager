# WairaManager MVP

## Specs (user, verbatim)

> "vamos a hacer un aplictivo de administracion como azure para llevar trazabilidad y reportar bugs ... tiremolo en pwa para que pueda usarse en celular tambien"
> "uso interno para mi equipo" (4 users)
> "por ahora montemos en local" — later on own VPS (Dokploy) or a new Contabo VPS.

## Decisions

- Single Next.js 16 fullstack app (no separate API), Prisma 7 + Postgres 16, pnpm, Tailwind 4.
- Screaming/hexagonal: `src/modules/<context>/{domain,application,infrastructure}`; UI in `src/app`.
- Auth: email + password (bcryptjs) with JWT in httpOnly cookie (jose). GitHub OAuth later.
- Attachments: local disk behind a storage port (S3/MinIO adapter later).
- Local Postgres on port 5444 (rokproject uses 5433, Waira-Fact 5442).
- Global sequential work item id (#123) so commits can reference it.

## MVP scope

1. [x] Scaffold + Prisma schema + domain rules (hierarchy, audit diff) with tests
2. [x] Auth: login, session cookie, roles Admin/Member, seed admin, team page (create/deactivate users)
3. [x] Projects: create (admin), list with open items, detail `/projects/[key]`, archive/restore (admin)
4. [x] Work items CRUD (Epic/Story/Task/Bug) + hierarchy + links (+ audit history recorded and shown)
5. [x] Attachments (photo from phone) — bug fields already done in 4
6. [x] Kanban board with drag & drop (dnd-kit, touch)
7. [x] History (audit) + comments + assignment
8. [x] PWA: manifest, service worker, installable, mobile-first
8b. [x] Change own password (profile page)
9. [x] Dockerfile + prod compose (deploy to VPS still pending)

Later: sprints, dashboards, GitHub commits/PR linking (webhooks), push notifications.

## Log

- 2026-11-29: scaffold done, 6 domain tests passing. Docker daemon was not running; `.env` must be created by the user from `.env.example`.
- 2026-11-29: Docker started, Postgres up on 5444, migration `init` applied (7 tables). `.env*` writes are blocked by Claude's permission settings, so the user creates `.env`.
- 2026-11-29: `.env` created (user asked). Auth done: JWT cookie `wm_session` (7d), `src/proxy.ts` optimistic redirect, DAL `requireUser/requireAdmin` re-checks DB (deactivated users lose access). Admin seeded: `admin@waira.local`. 19 tests, tsc, lint, build OK; E2E login verified against `next start`.
- 2026-11-29: Login rate limit (in-memory `AttemptLimiter`): 5 failures/15 min per email → 15 min lock; 20/15 min per IP → 30 min lock. Resets on restart (single instance OK; Redis if scaled). Projects done; test project `RES` (Reservas PWA) left in local DB. 31 tests, build OK, E2E verified.
- 2026-11-29: Work items done: `/projects/[key]` list + type/state filters, `/projects/[key]/items/new?type=&parent=`, `/items/[id]` edit + hierarchy + links + history. Type is immutable after creation. Links may cross projects; parents may not. 49 tests, build OK, E2E verified. Test items #1 epic, #2 story, #3 bug left in RES.
- 2026-11-29: Login no longer leaks account existence via timing (dummy bcrypt compare). Attachments: 10 MB/file, 25 MB/request, type sniffed from magic bytes (jpg/png/gif/webp/heic/pdf/mp4/txt), stored in `STORAGE_DIR` under generated keys, served only to signed-in users via `/api/attachments/[id]` (nosniff + CSP sandbox), delete = uploader or admin, history entries. 71 tests, build OK, E2E verified. All Docker containers stopped at end of session (start with `docker compose up -d`).
- 2026-11-29: First real commit `99c424c` (not pushed). README rewritten. Docker cleanup: 13 old containers + unused images + build cache removed (~12 GB, user authorized); orphan volumes (~633 MB) kept.
- 2026-11-29: Kanban done: `/projects/[key]/board`, columns by state, Epics excluded, filters type / assigned to me. Move = whole target column renumbered (step 1000) + state change with history, in one transaction; server rejects ids from other projects. Touch: long-press 250 ms. 81 tests, build OK, adapter verified against Postgres. Drag & drop itself not yet tried in a real browser.
- 2026-11-29: Kanban committed `591057d`. Comments done: migration `comment_edited_at` (additive), plain text + `#123` links, edit = author only, delete = author or admin. `db:migrate` now also runs `prisma generate` (Prisma 7 no longer does it). 92 tests, build OK, E2E with 2 users (forged delete blocked). Inline edit covered by unit tests only. Test member `ana@waira.local` / `ana-password-1` created.
- 2026-11-29: Comments committed `68b1466`. PWA done: manifest, generated icons (any + maskable + apple + favicon), hand-written privacy-first SW (caches only `/_next/static` + `/icons`, offline fallback page, routing unit-tested), prod-only registration, iOS install hint, security headers. 95 tests, build OK, HTTP checks OK. Not yet verified: SW registration / install prompt in a real browser, and on phones (needs HTTPS → VPS or tunnel).
- 2026-11-29: PWA committed `0651ce3`. Password change done: `/account`, migration `user_password_changed_at` (additive), sessions older than the change are revoked (second precision), current device re-issued, login limiter reused. Fixed pre-existing redirect loop for deactivated users (DAL → `/api/auth/expired` clears cookie). `db:migrate` now a wrapper script (args went to `prisma generate` before and `migrate dev` hung waiting for a name). 104 tests, build OK, E2E OK. Ana's password is back to `ana-password-1`.
- 2026-11-30: Password change committed. Docker done: `output: "standalone"`, multi-stage `Dockerfile` (`runner` 304 MB non-root, `migrator` with full toolchain), `docker-compose.prod.yml` (postgres → migrate job → app, volumes `pgdata` + `attachments`). Verified locally as isolated project `wm-prodtest` on :3100: migrations applied, seed in container OK, /login 200, / → /login, sw.js headers, manifest and static 200, storage writable by `node`. Test stack + images removed. Not verified: login through a browser against the container, real VPS + HTTPS.
