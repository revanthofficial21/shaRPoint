# SHARPOINT

An AI-powered student collaboration and academic management platform for **students,
teachers and platform administrators**, built on React + TypeScript + Supabase.

> **Status: complete.** Foundation, student experience, teacher experience, admin/owner
> console, the advanced layer (realtime messaging, notifications, global search, AI
> assistant), and the quality pass — 119 tests, an RLS verification suite, an
> accessibility pass and full deployment docs.
>
> **Every route resolves to a real page.** There are no placeholder screens left —
> account settings and the privacy/terms pages were the last two, and a test now fails
> if a route is ever wired to a stub again.
>
> **Start here:** [DEPLOYMENT.md](DEPLOYMENT.md) for the ordered setup walkthrough.
>
> **Verified against the live database** (2026-10-20): all seven migrations are applied,
> and the RLS suite passes **14 of 14** assertions. The security guarantees below are
> measured, not assumed — see [Verification](#verification).

---

### Previewing the signed-in shell

The authenticated pages need a session, so they cannot be screenshotted from a
plain build. `preview.html` renders the real `AppShell` and the three dashboards
with a fake session and a seeded query cache:

```bash
PREVIEW=1 npm run build && npx vite preview
# then open /preview.html?as=student | teacher | admin
```

It is opt-in, so a normal `npm run build` does not emit it and it never reaches
production.

## Verification

What has actually been checked, and how. Anything not on this list is reviewed, not
proven.

| Check | How | Result |
|---|---|---|
| Migrations applied | `admin_user_directory`, `my_conversations`, the grade guard, 4 audit triggers and realtime membership all present | ✅ `1, 1, 4, 1` |
| **Security model** | `supabase/tests/rls.sql` against the live database | ✅ **14 / 14 PASS** |
| Application logic | `npm run test` — 119 tests | ✅ pass |
| Types | `npm run typecheck` | ✅ clean |
| Lint | `npm run lint` | ✅ 0 errors |
| Production build | `npm run build` | ✅ succeeds |
| Bundle boots | built output executed in a DOM | ✅ no console errors |
| Hosting config | `src/test/deployment.test.ts` | ✅ SPA fallback present and ordered |

### Known advisories

`npm audit` reports one high-severity advisory: **GHSA-mrhx-c7xc-m3w5**, "Zod can
exhaust memory while validating oversized constrained collections" (`zod <4.6.6`).

**It is not reachable in this codebase.** The advisory requires validating a
constrained *collection*, and every schema here validates strings and objects only —
there is no `z.array()` anywhere. Validation is also client-side, so the worst case
would be a visitor exhausting their own tab's memory.

The fix is `zod@4`, a breaking major that would rewrite six form schemas, so it is
deferred rather than rushed. Re-check this note if any schema starts validating an
array.

### What the RLS suite proved

Each of these was actively attempted and refused by the database:

- a student cannot read submissions for a course they are not enrolled in
- a student sees exactly their own submission, and a course teacher sees the ones for
  their course
- **a student cannot write their own score or release their own results**
- an outsider cannot read a private conversation
- a student cannot self-grant the admin role
- an administrator cannot grant the owner role
- the last owner account cannot be removed
- a student cannot delete a course, or read the audit log
- a suspended account cannot create a post
- an anonymous visitor can read no profiles and no courses
- a student cannot edit another user's post

### Not verified

- **The AI assistant**, which needs the Edge Function deployed and a provider key.
- **Live UI paths end to end** — the interface is covered by tests and a boot check, but
  no automated browser run has exercised every screen against the live backend.
- **The privacy and terms pages**, which are a starting point and need legal review.

---

## Testing

```bash
npm run test     # 119 tests, vitest + Testing Library
npm run verify   # typecheck → lint → test → build
```

| Suite | Covers |
|---|---|
| `src/lib/permissions.test.ts` | Capability derivation per role, multi-role, empty |
| `src/lib/storage.test.ts` | Upload validation — extension allow-list, size limit, dotfiles, images-only |
| `src/lib/utils.test.ts` | Formatting, relative time, and error-message translation |
| `src/lib/auth-errors.test.ts` | Supabase auth errors translated into actionable messages |
| `src/features/auth/guards.test.tsx` | Route guards: anonymous redirect, suspended/deactivated blocks, role refusals |
| `src/app/theme.test.tsx` | Dark default, stored preference, toggle persistence |
| `src/components/common/states.test.tsx` | Empty and error states |
| `src/test/deployment.test.ts` | Hosting invariants: SPA fallback ordering, theme script, no stub routes, every lazy import resolves |
| `src/test/schema.test.ts` | Every column selected from `profiles` exists in the migrations |

Two of these guard bugs that no other check can see, and both caught real ones:
`deployment.test.ts` covers the SPA fallback (whose absence 404'd every deep link),
and `schema.test.ts` covers select strings (where a non-existent column took down the
Leaderboard page).

`supabase/tests/rls.sql` is the security suite — run it in the Supabase SQL editor. It
seeds a scenario, attempts to break each guarantee, prints PASS/FAIL, and rolls back.

CI runs typecheck, lint, test and build on every push (`.github/workflows/ci.yml`).

### Accessibility

- A **skip-to-content** link is the first tab stop on every signed-in page.
- Every icon-only control carries an accessible name; dialogs have `sr-only` titles.
- One `:focus-visible` ring for all keyboard-reachable controls.
- `prefers-reduced-motion` collapses animation.
- Charts and status colours are semantic, not decorative, and the palette is checked
  for contrast in both themes (see below).

---

## Hero backdrop

The landing hero layers **two supplied images**:

| Layer | File | Size |
|---|---|---|
| Student illustration (alpha) | `public/avatars/campus-student-hero.webp` | 167 KB |
| Painted campus | `public/avatars/campus-hero.webp` | 316 KB |

Both are WebP rather than PNG — 1341 KB → 167 KB and 2436 KB → 316 KB, with no visible
loss at the sizes they render. That is a ~9× saving on the two largest assets in the app.

They are positioned in `src/pages/LandingPage.css`:

```css
.sp-hero-art {
  background-image: url('/avatars/campus-student-hero.webp'),
                    url('/avatars/campus-hero.webp');
  background-size: auto 88%, cover;
  background-position: right 26% bottom, center;
}
```

A `.sp-hero-shade` overlay sits on top. It is not decoration — it is what makes the
headline legible over the painting, and it is tuned so the lit buildings still read
through on the left.

**There is a generated fallback, on demand.** `scripts/generate-campus-backdrop.py`
draws a stylised night campus — Milky Way, lit windows, wet-paving reflections — from a
seed. It is *not* committed, because the painting supersedes it; run it and it writes
`public/avatars/campus-night.svg`, then point the first `url()` above at that file.

```bash
python3 scripts/generate-campus-backdrop.py
```

**Swapping in a different photograph:** drop it in `public/avatars/`, change that one
`url()`, and keep the shade overlay. Render it through a browser rather than an SVG
rasteriser — `cairosvg` silently ignores SVG filters, which makes the backdrop look far
worse than it does in a real engine.

---

## Theme

**Nebula — electric blue to violet. Light by default, with a dark mode. Five accents to choose from.**

### Measured palette

These are **sampled from the design reference**, not eyeballed:

| Element | Value |
|---|---|
| Page background | `#011032` — `222 96% 10%` |
| Panel / sidebar | `#0b2044` — `218 72% 15%` |
| **Brand gradient** | `#3755f7` → `#5e27fa` — `231 92% 59%` → `256 95% 57%` |
| Headline gradient | violet → blue → **cyan** `#44bdf5` |
| Dashboard content | `#f1f6fd` — `215 75% 97%` (light) |
| Dashboard card | `#ffffff`, divider `#dae0ef` |
| Tile hues | blue `#3755f7`, violet `#5e27fa`, sky `#44bdf5`, green, amber, pink, purple |

Note the two gradients differ on purpose: the **button** sweeps blue → violet, the
**headline** sweeps violet → blue → cyan. Both are in the reference; they are separate
tokens (`--brand-from/--brand-to` and the `.text-brand-gradient` utility).

The reference's dashboards are **light**, so the light theme is tuned to match them
exactly. Dark is still the default — flip `DEFAULT_PALETTE`/the inline script if you want
light as the default instead.

Every colour is a CSS variable in `src/styles/globals.css` — there are no hardcoded
colours in components, so the whole app restyles from that one file.

### Accent presets

Five presets ship, switchable live from **Settings → Appearance**. Each overrides only the
tokens that carry the personality (accent, ring, charts, canvas tint) and inherits the
rest, so adding a sixth is about ten lines of CSS.

| Preset | Brand gradient |
|---|---|
| **Nebula** *(default)* | Electric blue → violet on deep navy. |
| **Ember** | Warm amber → orange. |
| **Aurora** | Teal → sky on a marine canvas. |
| **Rose** | Crimson → magenta. |
| **Slate** | Monochrome, no accent hue. |

### The three ideas that carry it

1. **Gradients, not flat fills.** Buttons, headlines, the logo mark and the active
   nav item all read from `--brand-from` / `--brand-to`, so switching preset retints
   every one of them at once.
2. **Colourful tiles.** Statistics and feature icons each get their own hue from
   `--tile-blue|violet|sky|green|amber|pink|purple`. These are **deliberately independent of
   the brand** — a dashboard where every icon wears the accent colour is unreadable,
   and finding a tile should not require reading it.
3. **Glow.** A soft aurora wash sits behind the whole app, with drifting orbs behind
   the hero.

To change the default for everyone, edit `DEFAULT_PALETTE` in `src/app/theme.tsx`.
The choice is applied by the inline script in `index.html` before first paint, so there
is no flash of the wrong palette.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--primary` | blue `228 85% 52%` | blue `231 92% 62%` | buttons, links, active nav, focus ring |
| `--background` | pale blue-white `220 60% 98%` | deep navy `222 96% 10%` | page canvas |
| `--success` | green `152 58% 40%` | green `160 75% 55%` | “Enrolled”, “Submitted”, released grades |
| `--warning` | amber `33 90% 46%` | amber `38 95% 60%` | drafts, pending grading, overdue |
| `--destructive` | coral `358 78% 58%` | red `0 72% 58%` | errors, suspensions, delete |
| `--chart-1…4` | blue / violet / green / coral | brighter equivalents | Recharts series |
| `--brand-from` → `--brand-to` | `228 85% 52%` → `262 84% 62%` | `231 92% 59%` → `256 95% 57%` | every gradient in the app |

Two deliberate choices worth knowing before you edit them:

- **The headline gradient is not the button gradient.** The button sweeps blue → violet;
  the headline sweeps violet → blue → cyan and ends on `#57c9fb`. Both are in the design
  reference, and collapsing them into one token loses the headline's character.
- **`warning` is amber, not blue.** The brand is blue, so a warning badge in the brand
  colour would be indistinguishable from a primary button.

### Craft, not just colour

What makes the surfaces feel designed rather than flat:

- **Elevation.** `shadow-card` and `shadow-pop` replace the default Tailwind shadows —
  layered, low-opacity, larger blur, with a heavier variant for dark mode. Cards lift off
  the canvas instead of sitting on it.
- **A hairline top highlight.** `.surface-highlight` draws a 1px gradient along a card's
  top edge — the "lit from above" cue that reads as depth.
- **Optical type.** Headings get `letter-spacing: -0.03em`. Large text at default tracking
  looks loose; this is most of what separates "designed" from "default".
- **A faint accent wash.** A fixed radial gradient behind the page content gives the flat
  canvas depth without any extra markup.
- **Subtle borders.** Cards, dialogs and menus use `border-border/70` rather than full
  strength, so structure is implied rather than outlined.
- **Brand utilities.** `.text-brand-gradient` (gradient headline), `.glow-brand` (the
  radial glow behind the hero) and `.border-brand-gradient` (the gradient-bordered panel)
  all read from `--primary`, so they follow whichever accent is selected.

### Switching light/dark

Dark is the default. The preference is applied by a small inline script in `index.html`
*before first paint* (so there is no flash of the wrong theme), then owned by
`ThemeProvider` in `src/app/theme.tsx` and persisted to `localStorage` under
`sharpoint-theme`. A toggle sits in the app header and on the landing page.

To change the default, edit the fallback in the inline script in `index.html` **and**
`readInitialTheme()` in `src/app/theme.tsx` — both must agree.

To swap the whole palette, change the HSL triples in `globals.css`; nothing else needs
to move.

---

## Stack

| Layer | Choice |
|---|---|
| Frontend | React 18, Vite, TypeScript |
| Styling | Tailwind CSS, shadcn-style components (Radix primitives + CVA) |
| Icons | lucide-react |
| Routing | React Router |
| Server state | TanStack Query |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Backend | **Supabase only** — Auth, Postgres, RLS, Storage, Realtime, Edge Functions |
| Lint/format | ESLint (flat config, typescript-eslint) + Prettier |

Supabase is the single backend. There is no Firebase, no Clerk and no separate
Express server.

---

## Architecture

```
Browser (React + TS)
   │
   ├── Supabase Auth      → sign up / in / out, email verification, password reset
   ├── PostgREST          → every query, authorized by RLS
   ├── Realtime           → messages & notifications (phase 6)
   └── Storage            → avatars, resources, submissions (private buckets)

Supabase Edge Functions  → AI proxy + privileged server operations (phase 6)
```

Authorization is enforced in the **database**, not the interface. The client only
decides what to *show*; RLS decides what is *allowed*. Hiding a button is never
treated as a security control.

### Identity model

- `auth.users` — Supabase's own table. `profiles.id` is a foreign key to it, so the
  signed-in user is always `auth.uid()`.
- `profiles` — general profile data. Carries **no** authorization fields.
- `user_roles` — authorization, in its own table. Read-only to users.
- `account_statuses` — `active` / `suspended` / `deactivated`, separate from the
  profile so a profile edit can never change it.

Privileged checks resolve through `SECURITY DEFINER` helpers (`has_role`, `is_admin`,
`is_owner`, `teaches_course`, `enrolled_in`, `in_conversation`) that pin
`search_path` to prevent hijacking.

---

## Getting started

```bash
npm install
cp .env.example .env      # fill in the two Supabase values
npm run dev               # http://localhost:3000
```

### Environment variables

Only **two** client variables are needed. Both come from
Supabase → **Settings → API**.

```
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon / publishable key>
```

> The anon key is designed to be public — RLS is what protects the data. The
> **service-role key and any AI provider secret must never appear here**; they
> belong in Supabase Edge Function secrets (`supabase secrets set ...`).

Vite only exposes variables prefixed with `VITE_`. Anything else is invisible to
the browser bundle — so the build also accepts the equivalent names many hosts are
already configured with, and picks the first one it finds:

- **URL:** `VITE_SUPABASE_URL` → `SUPABASE_URL` → `NEXT_PUBLIC_SUPABASE_URL`
- **Key:** `VITE_SUPABASE_ANON_KEY` → `SUPABASE_ANON_KEY` →
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` → `SUPABASE_PUBLISHABLE_KEY`

You do not have to rename anything. The build prints which variable name each value
came from (never the value itself), so a misconfiguration is visible in the build log.
Only publishable values are considered — `SUPABASE_SERVICE_ROLE_KEY` and
`SUPABASE_SECRET_KEY` are deliberately excluded and must never be added to those lists.

---

## Database

Migrations live in `supabase/migrations/` and are applied in order:

| File | Contents |
|---|---|
| `0001_schema.sql` | 28+ tables, enums, indexes, constraints, seed settings |
| `0002_rls.sql` | Helper functions, escalation guards, and 83 RLS policies |
| `0003_storage.sql` | New-user provisioning trigger + storage buckets and policies |
| `0004_phase3.sql` | Resource bookmarks, opportunity applications, protected download counter |
| `0005_phase4.sql` | Teacher course-edit policy, grading guard trigger, analytics RPC |
| `0006_phase5.sql` | Audit triggers, last-owner guard, admin RPCs, moderation policy |
| `0007_phase6.sql` | Realtime, notification triggers, messaging RPCs, AI usage quota |
| `0008_public_stats.sql` | `public_platform_stats()` — five aggregate counts for the landing strip |

`supabase/tests/rls.sql` is not a migration — it is the RLS verification suite (see [Testing](#testing)).

### Apply them

**Option A — Supabase SQL editor.** Paste each file, in order, into a new query.

**Option B — Supabase CLI**

```bash
supabase link --project-ref <project-ref>
supabase db push
```

### What the schema enforces

- UUID primary keys, foreign keys, `created_at` / `updated_at` on every table.
- Unique constraints prevent duplicate likes, enrollments, memberships and bookmarks.
- Indexes on the foreign keys and filter columns used by the app.
- A trigger (`handle_new_user`) provisions the profile, account status, rewards row
  and a default role on sign-up — clamped to `student` or `teacher`, never `owner`.
- `guard_user_roles` blocks self-granted roles and reserves owner changes to the owner.
- `award_activity_points` accepts only a fixed set of activities with fixed point
  values, so users cannot award themselves arbitrary points.
- `audit_logs` is append-only for administrators (no UPDATE/DELETE policy).

---

## Owner provisioning

There is **no public admin or owner registration** — by design.

1. Sign up normally (student or teacher) and confirm your email.
2. In the Supabase SQL editor, promote that account:

```sql
select public.grant_role_by_email('you@example.com', 'owner');
```

`grant_role_by_email` is `SECURITY DEFINER` with `EXECUTE` revoked from `anon` and
`authenticated`, so it is callable only from the SQL editor or a service-role
context — never from the browser.

---

## Roles and permissions

| Role | Stored as | Summary |
|---|---|---|
| Student | `student` | Community, courses, assignments, resources, groups, opportunities, messages |
| Teacher | `teacher` | Everything a student can, plus owned-course management and grading |
| Administrator | `admin` | User management, moderation, academic management, reports, audit |
| Owner | `owner` | Platform-wide authority; only the owner may manage owner privileges |

Selected RLS guarantees:

- A user may edit only their own profile; `profiles` carries no role fields.
- Grades and submissions are readable by the submitting student, the teacher of that
  course, or an administrator — nobody else.
- Students **cannot write their own grades**: a `BEFORE` trigger forces every
  non-staff write back to safe values and blocks edits once a submission is graded.
- Teachers may edit only the courses they are assigned to; course creation and
  archiving remain administrative.
- Private conversations are readable only by their participants.
- Suspended accounts are blocked by `is_active_user()` on write policies.
- Storage objects are namespaced `<user-id>/…`; users cannot write into another
  user's folder.

---

## Scripts

```bash
npm run dev        # dev server
npm run build      # typecheck + production build → dist/
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run format     # prettier
npm run test       # vitest
```

---

## Deployment

### Vercel / Netlify

- Build command `npm run build`, output directory `dist`.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables for
  **Production** (and Preview), then redeploy.

Without those two variables the app renders a **“Configuration required”** screen
naming exactly what is missing — it will not show a blank page.

### AI assistant (optional)

The assistant runs as a Supabase Edge Function. The provider key lives in the
function's environment and never reaches the browser.

```bash
supabase functions deploy ai-assistant
supabase secrets set AI_API_KEY=sk-... AI_PROVIDER=openai AI_MODEL=gpt-4o-mini
# optional:
#   AI_BASE_URL   — any OpenAI-compatible endpoint
#   APP_ORIGIN    — lock CORS to your deployed origin
```

Without `AI_API_KEY` the function returns **503 `not_configured`** and the assistant page
says so plainly instead of hanging. Each user's daily quota comes from the `ai` setting
in Platform settings and is enforced server-side by `consume_ai_quota()`, so it cannot be
bypassed from the client.

### Realtime

`messages`, `conversations`, `conversation_members` and `notifications` are added to the
`supabase_realtime` publication by `0007_phase6.sql`. If messages don't arrive live,
confirm that migration ran — Realtime silently does nothing for tables outside the
publication.

### Supabase Auth settings

- **URL Configuration** — set the Site URL to your deployed origin and add it (plus
  `http://localhost:3000`) to the redirect allow-list. Email confirmation and
  password-reset links depend on this.
- **Providers → Email** — for quick testing you may turn *Confirm email* off;
  for a real launch leave it on.

---

## Project structure

```
src/
  app/            router + providers
  components/
    ui/           shadcn-style primitives
    layout/       app shell, navigation config
    common/       boot screens, placeholders
  features/
    auth/         provider, context, guards, pages
    profiles/     profile queries + page
    community/    feed
    dashboard/    student / teacher / admin home
  integrations/
    supabase/     single client
  lib/            env, permissions, utils
  pages/          public pages
  styles/         tailwind entry + design tokens
  types/          typed database model
supabase/
  migrations/     SQL migrations
```

---

## Troubleshooting

**“Configuration required” screen** — `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
aren’t reaching the build. Set them in the host and redeploy.

**Can’t sign in after registering** — email confirmation is on. Confirm via the
emailed link, or disable *Confirm email* in Supabase for testing.

**A query returns nothing** — that is usually RLS working correctly. Check the row
actually belongs to the caller, or that the caller has the required role.

**`permission denied for table …`** — RLS is blocking the write. Confirm the policy
for that table and action in `0002_rls.sql`.

**Uploads fail** — confirm the buckets exist and the `storage.objects` policies from
`0003_storage.sql` were applied.

**`Cannot read properties of undefined (reading 'forwardRef')` on startup** — the JS
chunks are initialising in the wrong order. This is almost always caused by a
`manualChunks` rule that splits React into its own chunk while libraries that depend on
it (or that React depends on, like `scheduler`) land elsewhere: the two chunks then
import each other. This project deliberately does **not** hand-roll chunk boundaries —
see the note in `vite.config.ts` before adding any. Rollup's automatic splitting is
cycle-free; a hand-written rule is not.

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Inspect repository, confirm clean slate | ✅ done |
| 2 | Foundation: toolchain, schema, RLS, auth, role routing, shell | ✅ done |
| 3 | Student experience: courses, assignments, resources, groups, opportunities, leaderboard | ✅ done |
| 4 | Teacher experience: course management, materials, grading, analytics | ✅ done |
| 5 | Admin & owner: users, roles, moderation, reports, audit logs, settings | ✅ done |
| 6 | Advanced: Realtime messaging & notifications, storage, AI assistant, search | ✅ done |
| 7 | Quality: tests, RLS verification, accessibility, deployment docs | ✅ done |

---

Built by Revanth Kumar.
