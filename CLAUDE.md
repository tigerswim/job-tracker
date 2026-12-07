# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with the job-tracker project.

## Project Overview

job-tracker is a **standalone repository** for a job application and contact management system.

- **Repository**: `https://github.com/tigerswim/job-tracker.git`
- **Deployment**: Netlify (https://job-tracker.kineticbrandpartners.com)
- **Tech Stack**: Next.js 15.5.25, React 19, TypeScript, Tailwind CSS 4, Supabase

## Development Commands

### Core Development
- `npm run dev` - Start development server (port 3001)
- `npm run build` - Build production version
- `npm start` - Start production server
- `npm run lint` - Run ESLint (not a build gate; see `next.config.ts`)
- `npm run typecheck` - Run `tsc --noEmit`. Type errors DO fail `npm run build`.

### Environment Setup
Ensure `.env.local` contains required Supabase credentials:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Architecture Overview

### Tech Stack
- **Framework**: Next.js 15 with App Router
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth with Google OAuth
- **Styling**: TailwindCSS 4.x
- **Language**: TypeScript with strict mode
- **Deployment**: Netlify (configured via netlify.toml)

### Project Structure
```
src/
├── app/                    # App Router pages and API routes
│   ├── api/               # REST API endpoints
│   │   ├── contacts/      # Contact CRUD operations  
│   │   ├── jobs/          # Job application management
│   │   ├── reminders/     # Email reminder system
│   │   └── interactions/  # Contact interaction logging
│   ├── layout.tsx         # Root layout with Geist fonts
│   └── page.tsx          # Main dashboard with tabs
├── components/            # React components
│   ├── modals/           # Modal dialogs
│   ├── contacts/         # ContactList/ContactForm pieces (cards, modal, editors)
│   ├── jobs/             # JobList pieces (table row, filters, states)
│   ├── reporting/        # Reporting modals and StatsCard
│   └── ui/               # Shared UI (BottomSheet, ResizablePanel, ResizableTextArea)
└── lib/                  # Shared utilities and types
    ├── types/           # TypeScript interfaces
    └── *.ts            # Database queries and business logic
```

### Database Schema
Core tables managed via Supabase:
- **contacts** - Professional network contacts with experience/education JSON fields; `followup_snoozed_until timestamptz` controls auto-followup suppression
- **jobs** - Job applications with status tracking ('interested' | 'applied' | 'interviewing' | 'onhold' | 'offered' | 'rejected')
- **interactions** - Contact communication log
- **email_reminders** - Scheduled email system with timezone support
- **job_contacts** - Many-to-many relationship between jobs and contacts
- **reminder_details** - Extended detail fields for email reminders
- **reminder_logs** - Audit log of reminder send attempts and outcomes
- **reminder_processing_status** - Tracks Edge Function processing state for reminders

### Authentication & Authorization
- Supabase middleware (`middleware.ts`) handles session refresh
- Row Level Security (RLS) enforced via `user_id` field on all tables
- Auth clients live in `src/lib/supabase-ssr/`: `client.ts` (browser,
  `createClient()`) and `server.ts` (`createRouteClient()` for Route Handlers).
  Built on `@supabase/ssr`; the old `@supabase/auth-helpers-nextjs` is
  deprecated and has been removed.
- `middleware.ts` authorizes on `getUser()` (revalidates the token with
  Supabase), never `getSession()` (which only decodes the cookie).

## Key Components

### Landing Page (`src/components/LandingPage.tsx`)
Marketing landing page shown to unauthenticated users:
- **Design**: Split-screen layout with Montserrat Black headlines and Manrope Regular body text
- **Copy**: Tweet-sized (under 280 chars), personality-driven messaging
- **CTA**: "See Who Can Help You in 30 Seconds" - transformational value proposition
- **Preview**: Accurate 3-column grid showing Network tab with 6 anonymized contact cards
- **Authentication**: Modal with Google OAuth (primary) + email/password (secondary)
- **Fonts**: Custom font pairing for impact and readability

### Main Application (`src/app/page.tsx`)
Shows landing page for unauthenticated users, dashboard for authenticated users.

Tab-based dashboard with four main sections:
- **Job Pipeline**: Job application tracking with status filters
- **Network**: Contact management with pagination and search (3-column grid layout)
- **Reporting**: Analytics and insights dashboard
- **Data Hub**: CSV import/export functionality

### API Patterns
All API routes follow consistent patterns:
- User authentication check via Supabase client
- Graceful handling of unauthenticated requests (return empty data vs 401)
- Pagination with offset/limit parameters
- Search functionality via Supabase `ilike` queries
- Proper TypeScript typing for request/response objects

### n8n Automation Integration
**Contact Update via PDF Processing** (`/api/n8n/contacts`):
- **Automated workflow**: PDFs dropped in `/data/resumes/incoming/` are processed every 5 minutes
- **LinkedIn URL matching**: Primary method for identifying existing contacts
  - If LinkedIn URL matches existing contact → **UPDATE** with new data
  - If no match found → **CREATE** new contact
- **Smart data merging**:
  - PDF data takes priority (all fields replaced with new data)
  - Historical data preserved in `notes` field with timestamps
  - Old experience/education entries archived in JSON format
  - User-entered notes preserved after historical data
  - `mutual_connections` are **merged**, never replaced — the PDF carries none, and the extension may have synced some already
- **Placeholder contacts**: `/api/extension/sync-connections` creates a contact (name, headline in notes, `source: 'linkedin extension'`) when no LinkedIn URL matches and the extension sends `name`. It stores the URL as `https://www.linkedin.com/in/<username>` — the exact form the n8n route matches with `.in()` — so a later PDF updates that row instead of duplicating it. Without `name` it still returns 404.
- **Authentication**: API key-based (`x-api-key` header with `N8N_API_KEY` env var), compared in constant time via `secretsMatch` in `src/lib/api-auth.ts`
- **Cost**: ~$0.02-0.03 per resume (Claude API for data extraction)
- **Workflow**: PDF → pdfjs-dist extraction → Claude API → POST to endpoint → Move to processed folder

### n8n Docker Image Notes
- Pull from `docker.n8n.io/n8nio/n8n` (current registry) — `n8nio/n8n` on Docker Hub may lag months behind
- Latest n8n image is **distroless** (no shell, no package manager) — installing tools requires multi-stage Docker build; see `../job-tracker-private/n8n-automation/Dockerfile` for pattern
- When rebuilding custom image after base image update: `docker compose build --pull --no-cache`

### n8n 2.x Breaking Changes (upgraded March 2026)
- **`executeCommand` node removed** — replaced with Code node using Node.js child_process execSync
- **Code node requires env var** to use built-in modules: `NODE_FUNCTION_ALLOW_BUILTIN=child_process` in docker-compose
- **File access restricted by default** — set `N8N_RESTRICT_FILE_ACCESS_TO=/home/node/.n8n-files;/data/resumes` (semicolon-separated) in docker-compose
- **Node name references in Code nodes** — after replacing old `Execute Command` nodes, update any references to `$('Execute Command')` to match the new node names

### Component Architecture
- Client components use `'use client'` directive
- Supabase client created via `createClient()` from `@/lib/supabase-ssr/client`
- Server data is loaded with React Query (`useQuery`); derive lists and stats from query data with `useMemo` rather than copying them into `useState`
- Form handling with controlled components
- Modal dialogs for data entry/editing using right-slide panel design
- Responsive design with TailwindCSS utilities

### Modal Design Pattern
All modals use a consistent right-slide panel pattern:
- **Slide-in animation**: Smooth 300ms transition from right edge
- **Backdrop**: Subtle 20% opacity backdrop (clickable to close)
- **Sizing**: 700-800px wide on desktop, full width on mobile
- **Layout**: Flex-based with fixed header and scrollable content
- **Mobile optimization**: Two-row header layout for better button fit
- **Background visibility**: Main content remains visible during modal interaction

Modal components implementing this pattern:
- `ContactForm.tsx` - Contact creation/editing
- `JobForm.tsx` - Job application management
- `CreateReminderModal.tsx` - Email reminder scheduling
- `ReminderDetailsModal.tsx` - Reminder detail view
- `contacts/ContactModal.tsx` - Contact quick view
- `JobContactManager.tsx` - Job-contact relationship management

### Opening a Contact Detail Modal Programmatically
- Use `getContactById(id)` → `setEditingContact()` → `setShowForm(true)` — do NOT try to select a contact in the grid
- `displayedContactsCount` starts at 20 (paginated); contacts beyond the first page won't be highlighted/visible if selected via `setSelectedContactId`
- On mobile, interactions bottom sheet requires `setShowMobileInteractions(true)` separately from `setSelectedContactId`

### Contact Follow-up Snooze
Per-contact snooze for auto-followup reminders. Controlled by `followup_snoozed_until timestamptz` on `contacts`.

- **Migration**: `supabase/migrations/0008_contact_followup_snooze.sql` — adds column + partial index on `(user_id, followup_snoozed_until) WHERE followup_snoozed_until IS NOT NULL`
- **Edge Function filter**: `runFollowups()` in `sync-google-interactions/index.ts` fetches contacts where `followup_snoozed_until > now()` and excludes them from `detectOpenLoops` results before creating reminders
- **Snooze links in emails**: auto-followup emails include HMAC-signed links for 1w / 1m / 3m / indefinite snooze durations; clicking updates the contact without requiring a login
- **HMAC utility**: `src/lib/snooze-hmac.ts` — `generateSnoozeToken`, `validateSnoozeToken`, `snoozeUntil`; uses Web Crypto API (works in Node 18+, Deno, browser)
- **Snooze link route**: `src/app/api/contacts/[id]/snooze/route.ts` — HMAC-validated GET handler; uses service role key for DB update; HTML-escapes all output + sets `Content-Security-Policy: default-src 'none'`
- **UI entry points** — all three open `ContactModal` which has the snooze dropdown + amber badge + "Clear" link:
  - **Contact card Clock icon** — amber when snooze active; click calls `getContactById` → `setModalContact`
  - **Interactions panel header** (desktop sidebar, visible when a contact is selected) — Clock icon in the panel title bar
  - **ContactModal header** — Clock icon between Edit and X opens the dropdown directly
- **Required env vars**:
  - `SNOOZE_LINK_SECRET` — 32-byte hex (`openssl rand -hex 32`); must match in `.env.local`, Netlify env vars, and Supabase Edge Function secrets
  - `SUPABASE_SERVICE_ROLE_KEY` — in `.env.local` and Netlify env vars
  - `APP_URL` — in Supabase Edge Function secrets; set to `https://job-tracker.kineticbrandpartners.com` (the code falls back to this value but won't use the fallback if the secret is set to a wrong value)
- **Durations**: `1w` (+7 days), `1m` (+1 month), `3m` (+3 months), `indefinite` (year 2099 sentinel)

### Deep-linking from Reminder Emails
Reminder email buttons use URL params to land the user in the correct tab with the right contact or job already open. `page.tsx` reads these params on mount, sets tab + initial ID state, then erases the params with `window.history.replaceState` so the address bar stays clean.

- **URL format**: `/?tab=network&contact=<uuid>` or `/?tab=jobs&job=<uuid>`
- **Tab param**: `network` or `contacts` → Network tab; `jobs` → Job Pipeline tab
- **Contact deep-link**: `initialContactId` prop on `ContactList` — after `cachedContacts` loads, calls `getContactById(id)` → `setModalContact(contact)` to pop the contact modal directly (works even if the contact is beyond the first page of the grid)
- **Job deep-link**: `initialJobId` prop on `JobList` — after `cachedJobs` loads, finds the job in the list and calls `setSelectedJob` + `setShowJobForm(true)` to open the job edit form
- **One-shot guard**: both components use a `useRef(false)` flag so the deep-link fires exactly once per mount even if the query data re-renders

## Development Patterns

### TypeScript Usage
- Strict TypeScript configuration with path aliases (`@/*` maps to `./src/*`)
- Comprehensive type definitions in `src/lib/types/`
- Interface-driven development with proper type exports
- Database types mirror Supabase table schemas

### State Management
- React hooks for local state (useState, useEffect)
- Supabase real-time subscriptions for live data
- Auth state managed globally via Supabase context
- No external state management library (Redux, Zustand) used

### Error Handling
- API routes return appropriate HTTP status codes
- Client-side error boundaries for component failures
- Graceful degradation for authentication failures
- Console logging for debugging (should be replaced with proper logging in production)

### Email Reminders System
Sophisticated scheduling system with:
- Timezone-aware scheduling with user preference storage
- Rate limiting (max 100 active, 15 daily reminders)
- Status tracking (pending/sent/failed/cancelled)
- Integration with jobs and contacts for contextual reminders
- Supabase Edge Functions for email processing (`process-email-reminders`)
- **Deep-link buttons**: "View Contact" → `/?tab=network&contact=<id>`, "View Job" → `/?tab=jobs&job=<id>`, "Open Job Tracker" → `/?tab=network`; all generated from `APP_URL` Edge Function secret
- **Email rendering**: all buttons use inline-styled HTML (not markdown) for email client compatibility; Outlook bulletproof VML fallbacks included

### Gmail/Calendar Auto-Sourced Interactions
Auto-creates interactions from Gmail threads and Calendar events, with a
confidence-gated review queue, learned email aliases, and self-cancelling
follow-up reminders.

- **Edge Function** `sync-google-interactions` runs **daily at 09:00 UTC**
  (`0 9 * * *` = 05:00 ET), scheduled via `pg_cron` + `net.http_post` (same
  mechanism as `process-email-reminders`; the cron SQL is migration
  `0002_sync_google_interactions_cron.sql`, run in the Supabase SQL editor).
- **One-time setup**: `npm run oauth:setup` (interactive; needs
  `GOOGLE_CLIENT_ID/SECRET`, `GOOGLE_TOKEN_ENC_KEY` 32-byte hex,
  `SUPABASE_SERVICE_ROLE_KEY`, `SYNC_USER_ID`). Obtains the Google refresh
  token, encrypts it (AES-256-GCM), seeds `sync_identity`.
- **Token security**: refresh token is AES-256-GCM encrypted at rest;
  `GOOGLE_TOKEN_ENC_KEY` lives only in the Edge Function secret + local setup
  env, never in DB/repo. Rotating the key requires re-running setup. The cron
  job's Supabase anon key is sourced from Supabase Vault secret
  `sync_cron_anon_key` (not hardcoded in migration SQL) — provision it with
  `vault.create_secret(...)` before applying `0005` (see that migration's
  header).
- **Routing**: Calendar events with a confidently-matched contact auto-write
  as interactions; Gmail (always) and any low/no-confidence go to the review
  queue (Network tab → "Detected" card → edit-before-commit panel).
- **Identity matching**: `sync_identity` holds the user's own addresses;
  matching resolves counterparty email → `contacts.email` →
  `contact_email_aliases` (learned on manual assignment) → review.
- **Follow-up rule engine**: tiered open-loop detection (no-reply / post-
  meeting / gone-quiet), thresholds user-editable via the Settings panel
  (`followup_settings`), with a **separate daily budget**
  (`max_auto_followups_per_day`) so automation can't starve manual reminders.
  Auto-followups self-cancel when the contact replies.
- **Observability**: every run records a `sync_runs` row (counts, watermark,
  status); the Detected card surfaces last-sync status / failures.
- **Cron scheduling gotcha** (self-healing as of migration `0006`, hardened
  in `0007`): the `sync-google-interactions` cron has silently failed three
  distinct ways. Symptoms always look identical from the outside — no fresh
  `sync_runs` rows near 09:00 UTC — so the **diagnostic order matters**.
  `cron.job_run_details.status = 'succeeded'` is **not** proof the sync ran;
  it only means `net.http_post()` returned a row id. The actual HTTP response
  lands in `net._http_response`. Always check there.

  **Diagnostic order (fastest-to-truth):**
  1. `select * from sync_runs order by started_at desc limit 5;` — confirms
     no rows at the expected schedule time.
  2. `select jobname, schedule, active from cron.job where jobname like 'sync-google%';`
     — confirms the job exists. If it doesn't → see "missing job" recovery
     below.
  3. **Do not trust `cron.job_run_details`.** Go straight to
     `net._http_response`:
     ```sql
     select id, status_code, timed_out, error_msg, left(content, 400), created
     from net._http_response
     where created > now() - interval '3 days'
     order by id desc;
     ```
     Filter to the relevant hour if there's noise from other crons.
  4. Interpret:
     - `status_code = 401, content = 'UNAUTHORIZED_INVALID_JWT_FORMAT'` →
       Vault secret has whitespace or bad value. Check with
       `select length(decrypted_secret), (decrypted_secret ~ '\s') as ws
        from vault.decrypted_secrets where name = 'sync_cron_anon_key';`.
       `0007` rejects this at schedule time, but a manually-pasted secret can
       still slip in if scheduling is done without `ensure_sync_google_cron()`.
     - `timed_out / error_msg = 'Timeout of 5000 ms reached'` → cron command
       was scheduled without `timeout_milliseconds := 60000`. The default 5s
       is shorter than a real sync (8–12s). `0007` bakes 60s into the
       command; re-run `select public.ensure_sync_google_cron();`.
     - **Job missing entirely** (no row in `cron.job`) → the 2026-05-22
       failure mode. Caused by `0002`/`0005` silently skipping on missing
       Vault secret, plus `cron.unschedule()` *raising* when the job is
       absent, which aborted the unschedule-then-schedule block in `0005`
       entirely. `0006` fixes both with a guarded unschedule and a monthly
       watchdog cron (`sync-google-cron-watchdog`, `0 8 1 * *`) that
       re-asserts the daily job, so a missing job self-repairs within ~1 month.

  **If the daily job is missing or any of the above is wrong**, repair from the SQL editor:
  ```sql
  -- 1. Check the job directly (this is the real diagnostic):
  select jobname, schedule, active from cron.job
  where jobname in ('sync-google-interactions', 'sync-google-cron-watchdog');

  -- 2. Confirm the Vault secret exists (ensure_sync_google_cron needs it):
  select name from vault.decrypted_secrets where name = 'sync_cron_anon_key';
  --    If missing, provision it (paste the anon key directly in the editor):
  -- select vault.create_secret('<NEXT_PUBLIC_SUPABASE_ANON_KEY value>', 'sync_cron_anon_key', 'Anon key for sync-google-interactions pg_cron job');

  -- 3. Re-assert the schedule (idempotent — safe to run anytime):
  select public.ensure_sync_google_cron();

  -- 4. Verify (must show active = true):
  select jobname, schedule, active from cron.job where jobname = 'sync-google-interactions';
  ```
- **Pure logic** lives in `src/lib/google-sync/` (unit-tested with Vitest)
  and is **vendored** into the Edge Function's `_shared/` dir. The two copies
  must stay byte-identical (modulo `.ts` import suffixes);
  `scripts/check-vendored-sync.sh` enforces this and runs as part of
  `npm test`.
- **Migrations**: new convention — timestamped SQL in `supabase/migrations/`,
  applied via `supabase db push`. `0001` schema (+ `interactions.date` widened
  to timestamptz); `0002` cron (Vault-based anon key); `0003` token columns
  bytea→text (base64); `0004` interactions upsert index made non-partial
  (partial indexes can't back `ON CONFLICT` via PostgREST); `0005`
  reschedules the live cron to read the anon key from Vault; `0006` makes cron
  scheduling self-healing — adds `public.ensure_sync_google_cron()` (idempotent,
  guarded unschedule, fails loudly on a missing secret) and a monthly watchdog
  cron that re-asserts the daily job; `0007` hardens the function against the
  two silent failures observed on 2026-05-26 — trims the Vault secret on read,
  rejects non-JWT-shaped values at schedule time, and bakes
  `timeout_milliseconds := 60000` into the cron command (default 5s was
  shorter than a real sync, so the HTTP client disconnected mid-run and no
  `sync_runs` row was written); `0008` adds `followup_snoozed_until timestamptz`
  to `contacts` with a partial index for the snooze filter query; `0009`
  noise filtering (`blocked_senders` per-user dismiss-and-learn table); `0010`
  unique index on `blocked_senders(user_id, pattern, pattern_type)`; `0011`
  normalizes dirty data — rewrites `interaction_review_queue.counterparty_email`
  to bare email, cleans malformed `blocked_senders` patterns, and retroactively
  dismisses already-queued rows matching a block rule (idempotent; ctid
  tie-break in de-dup).
  **Important**: `0002` and `0005` silently skip cron scheduling if the Vault
  secret is absent (and `0005`'s unguarded `cron.unschedule` aborts if no job
  exists). The Vault secret must be provisioned **before** applying these
  migrations. `0006`+`0007` supersede this fragility — if cron is ever
  missing or misbehaving, run `select public.ensure_sync_google_cron();`
  (see Cron scheduling gotcha above).
- **Tests**: `npm test` (Vitest; runs the vendored-drift check first).
- **Thread replies re-open the queue** (migration `0012`): the review queue is
  keyed per Gmail THREAD. The original write used `ignoreDuplicates: true`,
  so accepting a thread once permanently muted every later reply on it —
  a contact's 2026-08-18 email never surfaced because that thread had been
  accepted on 2026-07-09. Two fixes, both in `0012`:
  - **Status rules** now live in `src/lib/google-sync/queue-reopen.ts`
    (`decideQueueWrite`, vendored to `_shared/`): `dismissed` is sticky
    forever (preserves newsletter muting + `blocked_senders`); `skipped`
    is sticky until `skipped_until` expires (a 7-day snooze must not be
    cancelled by new mail); `accepted`/`pending` re-open to `pending` only
    when the thread has a genuinely newer message. That last guard is what
    stops all ~88 accepted threads re-queueing on the next run.
  - **Queue key widened** to `(user_id, source, external_id,
    coalesce(counterparty_email,''))`. `normalizeThread` returns one entry
    per counterparty but all share the thread id, so the old 3-column key
    made multi-recipient threads collide — first counterparty won, the rest
    were silently dropped.
  - **`interactions.external_id` is now the MESSAGE id** (`last_message_id`
    on the queue row), not the thread id. Thread-keyed upserts meant
    accepting the same thread twice OVERWROTE one interaction instead of
    appending, collapsing an ongoing conversation to a single timeline entry.
    Falls back to `external_id` for calendar items and pre-0012 rows.
  - **Gotcha**: `adaptGmailThread` in `index.ts` rebuilds each message and
    must copy `m.id`. It originally dropped it, so `last_message_id` silently
    wrote NULL even though `normalizeThread` was correct. The adapter is not
    unit-tested (it lives in the Edge Function) — verify against a real run,
    not just `npm test`.
  - `items_queued` now counts real writes; suppressed writes count as
    `items_skipped`. Previously the counter incremented before the write, so
    a fully-muted thread still reported as queued and hid this bug.
- **Bare-email invariant**: `counterparty_email` (and `blocked_senders.pattern`
  for senders) must always be a BARE email — never a raw `Name <email>` header.
  Centralized in `parseEmailAddress` (`src/lib/google-sync/identity.ts`, vendored
  to `_shared/`). Block matching is exact-match on bare email / `@`-anchored
  domain on both sides — a raw header breaks it silently. If blocked senders
  reappear in the Detected card, check for bracketed values:
  `select counterparty_email from interaction_review_queue where counterparty_email like '%<%'`.
- **Edge Function deploys SEPARATELY from the app**: a Netlify/app deploy does
  NOT update the sync function. After changing anything under
  `supabase/functions/sync-google-interactions/` (incl. vendored `_shared/`), run
  `supabase functions deploy sync-google-interactions`. Manual trigger:
  `curl -s -X POST "$URL/functions/v1/sync-google-interactions" -H "Authorization: Bearer $ANON_KEY"`.
- **Single-user by design**: the sync runs for one hardcoded `SYNC_USER_ID`;
  other logged-in users see an inert Detected card. Making it multi-user is a
  scoped follow-up project — see
  `docs/superpowers/FOLLOWUP-multi-user-gmail-calendar.md`.
- **Known v1 limitations**: single Google account; self-cancellation has up
  to one daily-run latency; name-only calendar invites are review-only;
  nullable `interactions.user_id` (NULLs distinct in the unique index) means a
  soft-deleted synced row could re-create (not exercised in single-user use).

### Form Validation & Auto-Formatting
- **LinkedIn URL auto-prefixing**: Automatically adds `https://` to LinkedIn URLs without protocol
  - Handles n8n-automation workflow compatibility
  - Applied in `ContactForm.tsx` via `handleChange` function
  - Regex check: `/^https?:\/\//i`
- Form fields use controlled components with real-time validation
- Date pickers with month/year selectors for experience and education
- Array fields (experience, education, mutual connections) support dynamic add/remove

## Dependency Security

`npm audit` must stay at **0 vulnerabilities**. Two transitive packages are held
forward with `overrides` in `package.json` because the parent pins a vulnerable
range:

- `sharp` `^0.35.6` — Next pins 0.34.3 (libvips CVE-2026-33327/33328/35590/35591;
  0.35.6 needed for the Nov 2026 advisory).
- `postcss` `^8.5.28` — Next pins 8.4.31 (path traversal, GHSA-r28c-9q8g-f849).
  npm requires an override to satisfy the direct dependency too, so the
  devDependency is pinned to the same range; bump both together.

Drop an override once Next's own floor moves past it. Next itself must stay
current within 15.5.x — 15.5.15 carried an SSRF, an image-optimization DoS, and
an unauthenticated Server Function disclosure, all fixed by 15.5.25; a critical
advisory against <=15.5.28 is fixed by 15.5.29 (current floor). Keep
`eslint-config-next` on the same version as `next`.

Vitest is on 5.x (2.x pulled vulnerable vite/tinypool). Vitest 5 requires
`@types/node` ^22 or >=24 — we use ^24 to match Netlify's Node 24. Upgrading
vitest in place hits a spurious ERESOLVE; `npm uninstall -D vitest` first, then
install the new major.

## Configuration Notes

### Next.js Configuration
- ESLint and TypeScript errors ignored during builds (see `next.config.ts`)
- Webpack file watching optimized for macOS (native watching, not polling)
- Path aliases configured in `tsconfig.json`
- Incremental TypeScript compilation disabled for better memory efficiency

### Performance Optimizations (2025-11)
The following optimizations have been implemented to reduce CPU and memory usage:
- **Removed Turbopack**: Uses standard webpack bundler for better stability and lower CPU usage
- **Native file watching**: Optimized webpack watchOptions for macOS (ignores node_modules, .git, .next)
- **Memory leak fix**: ExtensionAuthSync component reuses Supabase client instead of creating new instances
- **Disabled incremental compilation**: Prevents TypeScript memory accumulation during development
- **Next.js 15.5.6**: Latest version with memory leak fixes and performance improvements

### Performance Optimizations (2026-02)
Additional runtime and load-time improvements:
- **Image optimization re-enabled**: Removed `images: { unoptimized: true }` from `next.config.ts` — Next.js now serves WebP/AVIF, generates responsive sizes, and lazy-loads images automatically
- **Supabase client moved to module scope** (`src/app/page.tsx`): `createClientComponentClient()` is no longer called inside the component body on every render, eliminating redundant client re-creation
- **Server-side contact search** (`src/components/ContactList.tsx`): Search now delegates to `searchContacts()` (Supabase query with `ilike`) instead of filtering all contacts in JavaScript; debounced search term triggers a fresh server fetch, replacing a 50-line O(n×m) client-side filter across nested arrays

### Bug Fixes (2026-03)
- **Mutual connection link/suggest fix** (`src/components/ContactList.tsx`): Added separate `allContacts` state holding the full unfiltered contact list. Previously `contactNameMap` and the `allContacts` prop to `ContactForm` were built from the search-filtered `contacts` state — when searching for a specific contact, only that contact was in the list, so mutual connection names couldn't be resolved (no blue clickable links) and the auto-suggest dropdown showed no results. Now both use the full list, which is populated on initial load and refreshed after saves/deletes.

### Chrome Extension — Authentication
All four extension endpoints authenticate with the user's Supabase access token
(`Authorization: Bearer <token>`), verified via `authenticateBearer`
(`src/lib/api-auth.ts`), which returns a client bound to that token so queries
run under RLS as that user.

Previously `lookup-contact` and `sync-connections` used a static
`EXTENSION_API_KEY` plus the service-role key (RLS bypassed) and resolved the
tenant from a hardcoded `N8N_DEFAULT_USER_ID` — the shared key was effectively
the identity. That key, its settings UI, and the `extension_api_key` storage
entry have all been removed; the extension reads the session token it already
stores. CORS on these routes is scoped to `https://www.linkedin.com`.

Service-role usage is now limited to two justified cases: the HMAC-signed
snooze link (no user session exists on an email click) and the n8n endpoint
(server-to-server).

### Chrome Extension — LinkedIn DOM Changes (2026-03)
LinkedIn migrated to **fully obfuscated CSS class names** (e.g. `_486a7ca9`). All prior selector-based scraping broke. Files affected: `extension/content/profile.js`.

#### How to diagnose when LinkedIn breaks the extension again
Open DevTools Console on the LinkedIn page and run:
```javascript
// Find the element containing the person's name
document.querySelectorAll('*').forEach(function(el) {
  if (el.children.length === 0 && el.textContent.trim() === 'THEIR NAME HERE') {
    console.log(el.tagName, el.className.substring(0,80));
  }
});
```
Then check the parent chain for any stable `data-*` attributes or IDs to target.

#### Profile name (`getProfileName`)
- LinkedIn dropped `h1` entirely — name now lives in an `h2` (or sometimes `p`) with hashed classes.
- **Fix**: Removed all class-based selectors. Instead, scan all `h1` then `h2` elements and match against a name regex: `^[A-Z][a-zA-ZÀ-ÖØ-öø-ÿ'\-]+(?: [A-Z][a-zA-ZÀ-ÖØ-öø-ÿ'\-]+){1,3}$` (2–4 capitalized words, under 60 chars).
- If this breaks again, run the DevTools snippet above to find what tag/attributes the name now uses.

#### Search results / mutual connections (`extractMutualConnections`)
- LinkedIn dropped all stable `li`/class selectors for search result cards.
- **Fix (Strategy 0)**: Select all `a[href*="/in/"]` links whose **direct parent is a `DIV`** — these are always the card-subject name links. Links with `P` parents are duplicates or mutual-connection previews inside other cards.
- Name is embedded in the link's full text as `"Name • 1stHeadline..."` — split on ` • ` (unicode bullet U+2022) and take the first part.

##### Doubled names & badge text (2026-06) — `cleanLinkedInName`
Symptom: connection pills show the name **twice** ("Tia Cummings-Hopkins Tia Cummings-Hopkins") and badge-holders get extra glued text ("Danny Silverman is hiringDanny Silverman").
- **Cause**: LinkedIn renders a visually-hidden accessibility copy of the name next to the visible one, so `a.textContent` returns it doubled. Status badges ("is hiring", "is open to work") and the degree suffix get concatenated in too. The old ` • ` split didn't help because that separator isn't inside these anchors anymore.
- **Fix**: Strategy 0 now reads the `span[aria-hidden="true"]` inside the anchor (the clean single copy) instead of raw `a.textContent`, then passes it through `cleanLinkedInName()` — which strips badge phrases + degree suffix and de-duplicates an exactly-doubled name (with or without a separating space) as a backstop for when the aria-span is absent.
- If pills look doubled/garbled again, check whether the aria-hidden span still exists; if LinkedIn drops it, `cleanLinkedInName`'s halves-dedup still catches the common cases.
- If this breaks again, run in DevTools:
  ```javascript
  document.querySelectorAll('a[href*="/in/"]').forEach(function(a, i) {
    if (i > 10) return;
    console.log('a[' + i + '] parent=' + a.parentElement.tagName + ' text="' + a.textContent.trim().substring(0,60) + '"');
  });
  ```
  Then identify which parent tag reliably marks the card-subject link vs. duplicates/previews.

**Expected dev server performance:**
- CPU: 10-20% idle, 30-40% during file edits
- Memory: 400-600 MB (previously 1.09 GB)

### Fonts (self-hosted — do not use `next/font/google`)
All fonts load via `next/font/local` from `src/lib/fonts.ts` (Geist, Geist Mono,
DM Sans, Archivo); WOFF2 files + OFL licenses live in `src/fonts/`. Google Fonts
intermittently serves extensionless `/l/font?kit=…` URLs that crash
`next/font/google`'s loader (`TypeError: Cannot read properties of null (reading '1')`
in `loader.js`), which failed Netlify builds at random in Nov 2026. To add a
font: download Google's latin variable WOFF2 into `src/fonts/` with its
`OFL.txt`, then add a `localFont()` export to `src/lib/fonts.ts`.

### Styling
- TailwindCSS 4.x with PostCSS configuration
- Custom gradient backgrounds and modern UI patterns
- Responsive design mobile-first approach
- Lucide React for icons
- Custom animations in `globals.css`:
  - `animate-slide-in-right` - Modal slide-in from right
  - `animate-fade-in` - Fade in effect
  - `animate-slide-up` - Slide up effect
  - `animate-scale-in` - Scale in effect

## Testing & Quality
- **Test runner**: Vitest (`npm test`) — runs vendored-drift check first, then all unit tests
- **Test files**:
  - `src/lib/google-sync/__tests__/` — followup rules, HMAC snooze tokens, identity matching, crypto, calendar/gmail sync, settings validation
  - `src/lib/__tests__/` — filter sanitization, constant-time secret compare
  - `src/app/api/__tests__/` — authorization gates for all 20 route handlers
- **`npm test` also runs `tsc --noEmit`** — type errors fail the suite
- **167 tests** as of 2026-12-06

### API Route Authorization Tests
`src/app/api/__tests__/` covers every non-OPTIONS handler, split by auth
mechanism: `auth-cookie-routes` (session), `auth-bearer-routes` (extension
tokens), `auth-secret-routes` (n8n shared key, HMAC snooze links).

Two things make these worth keeping:

1. **They assert no DB access, not just a status code.** The mock in
   `helpers/supabase-mock.ts` records every `.from()` chain, and the tests
   assert that list is empty for an unauthenticated call — a handler that
   returns 401 *after* querying has already leaked the row.
2. **Only `/api/reminders/*` is covered by `middleware.ts`.** Every other
   route defends itself, so an omitted check is invisible until these tests
   catch it.

When adding a route, add it to the matching table in the relevant file. The
mock returns empty results and is not a database — these tests verify the gate,
not query behavior.

### PostgREST Filter Injection — API Route Pattern
When building `.or()` filter strings with user input, always strip metacharacters first
using the shared helper (do NOT re-inline the regex):
```typescript
import { sanitizeFilterValue } from '@/lib/sanitize'
const safe = sanitizeFilterValue(term)
```
`src/lib/sanitize.ts` has no node builtins, so it is safe to import from client
components; `src/lib/api-auth.ts` (server-only) holds `authenticateBearer` and
the constant-time `secretsMatch`. Covered by `src/lib/__tests__/sanitize.test.ts`.
Never interpolate raw user input into `.or()` filter strings — commas, parens, and quotes can escape the filter and inject arbitrary PostgREST conditions. Use `.in()` for exact-match multi-value lookups instead of `.or()` string building.