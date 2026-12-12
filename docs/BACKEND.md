# How the backend works

This site has two halves. The **public site** (`/`, `/projects/<slug>`, `/specs`, `/contact`) only ever reads
published content (the contact page writes your email in the visitor's own mail app; nothing is posted to the site). The **private half** (`/login`, `/login/mfa`, `/admin/**`) is where you edit that content, and only you can
get in: a password alone is never enough, and every write is checked three times.

Everything below runs on the server. No Supabase client exists in the browser, so the page's JavaScript never holds
a token it could leak.

```
Browser ──► src/proxy.ts (every request)
             │  1. fresh CSP nonce + Content-Security-Policy header
             │  2. refreshes the Supabase session cookie (httpOnly)
             │  3. /admin and /login only: who are you, did you pass MFA?  ──► redirect if not
             ▼
   Public pages ──► anon Supabase client ──► Postgres (RLS: published rows only)
   Admin pages  ──► server actions ──► requireAdmin() ──► Postgres (RLS: admins with aal2 only)
                                                          │
                              if Supabase is unreachable  ▼
                              the public site falls back to src/lib/content.ts
```

## The private routes

| Route | What it is | Who gets there |
| --- | --- | --- |
| `/login` | Email + password | Anyone (signed-in users are bounced to the right next step) |
| `/login/mfa` | 6-digit code from your authenticator app | Signed in with a password, authenticator enrolled, code not yet entered |
| `/admin` | Overview: what needs attention, ⌘K jump to any record | Fully signed in (password **and** code) |
| `/admin/content/<type>` | List of projects, experience, skills or site settings | Fully signed in |
| `/admin/content/<type>/<id>` | The editor for one record | Fully signed in |
| `/admin/security` | Add or remove your authenticator app | Signed in; also where an account with no authenticator is forced to go |

All of them are `noindex`, disallowed in `robots.txt`, and rendered per request (`dynamic = "force-dynamic"`) so the
CSP nonce reaches their scripts.

## Signing in, step by step

1. **`/login`** posts to the `signIn` server action (`src/app/login/actions.ts`).
   - Zod checks the input first: a real email (max 254 chars) and a password of 8–256 chars.
   - Rate limit: 8 tries per 15 minutes per IP (`src/lib/rate-limit.ts`, keyed on the first `x-forwarded-for` hop).
   - Supabase checks the password. A wrong email and a wrong password get the same message, so the form never
     reveals which emails exist.
   - Success gives a session at assurance level **aal1** ("knows the password"). That is not enough for anything.
2. **First time only: `/admin/security`.** An account with no authenticator can't go anywhere else.
   `startEnrollment` throws away any half-finished factor, asks Supabase for a new TOTP secret and shows it as a QR
   code plus the text secret. `confirmEnrollment` takes the first 6-digit code (rate limit: 6 per 10 minutes per
   user) and, once it matches, upgrades the session to **aal2**.
3. **Every other time: `/login/mfa`.** `verifyMfa` takes the current 6-digit code (6 tries per 10 minutes per user)
   and upgrades the session to **aal2** ("knows the password and holds the phone").
4. **Signing out** (`signOut`) ends this browser's session only.

The session lives in Supabase's auth cookies, which this site rewrites as `httpOnly`, `Secure` (in production),
`SameSite=Lax`, path `/` (`AUTH_COOKIE_OPTIONS` in `src/lib/env.ts`). Page JavaScript can't read them.

## The three locks on every write

A single bug shouldn't be enough to let someone in, so the same rule ("an admin who passed MFA") is enforced in three
independent places:

1. **The proxy** (`src/proxy.ts`) runs before any `/admin` page renders. It validates the session with
   `supabase.auth.getUser()` (a round trip to Supabase, never just trusting the cookie) and reads the assurance level:
   - no session → `/login`
   - password done, code not entered → `/login/mfa`
   - no authenticator enrolled → `/admin/security`
2. **`requireAdmin()`** (`src/lib/auth.ts`) runs at the top of every admin server action. It repeats the session and
   aal2 checks and also requires your user id to be in the `admins` table. Server actions are POST endpoints that can
   be called without the page, so they can't rely on the proxy having run.
3. **Postgres row level security** (`supabase/migrations/0001_init.sql`). Every write policy calls
   `is_admin_aal2()`, which is true only when your user id is in `admins` **and** the `aal` claim inside your JWT is
   `aal2`. The database itself refuses the write otherwise, even to someone calling Supabase's REST API directly with
   the public anon key. As a final backstop the `anon` role has insert/update/delete revoked on every table.

The admin layout (`src/app/admin/layout.tsx`) also checks the `admins` table, so a valid account that isn't an admin
sees "This account isn't an admin" and a sign-out button, and nothing else.

## What happens when you press Save

`saveRecord` in `src/app/admin/content/actions.ts`:

1. Looks up the content type from the form (`getModel`): only the four known types exist, so the form can't name a
   table of its own choosing.
2. Checks the record id is a UUID.
3. `requireAdmin()` (lock 2).
4. `parseForm` validates every field with Zod (`src/lib/admin/models.ts`): required fields, URLs must be `http(s)`
   (so no `javascript:` links), slugs and setting keys are `[a-z0-9_-]`, lists max 60 lines of 300 chars.
5. Writes through **your** session, so the database sees your JWT and RLS (lock 3) has the final say. Postgres
   `check` constraints validate lengths and formats a second time.
6. `revalidatePath("/")` and the admin list, then back to the list. The homepage renders per request anyway, so the
   change is live on the next page load.

`deleteRecord` follows the same steps. **Move to drafts** is just `published = false`: the row stays in the
database, hidden from the public by RLS. Reordering (drag the ⋮⋮ grip or ↑ ↓) saves `sort_order` one row at a time
through the same `saveRecord`.

## The database

Five tables, all with RLS enabled:

| Table | Public can read | Who can write |
| --- | --- | --- |
| `projects` | rows with `published = true` | admins with aal2 |
| `experiences` | rows with `published = true` | admins with aal2 |
| `skill_groups` | rows with `published = true` | admins with aal2 |
| `settings` | every row (settings are public by design: never store a secret here) | admins with aal2 |
| `admins` | nothing; a signed-in user can read only their own row | nobody through the app (add yourself in the SQL editor) |

Every table has `updated_at` maintained by a trigger, `sort_order` (lower first) and, for content, `published`.
Migrations: `0001_init.sql` (tables, RLS, `is_admin_aal2()`), `0002_redesign_fields.sql` and
`0003_project_pages.sql` (optional columns only, no policy changes). `supabase/backups/` holds the rows from before
`0002`/`0003` were applied.

**Settings** are key/value rows. The site's code asks for keys by name (`hero_headline` and `hero_copy` for the hero,
`security_1`…`security_4` with `_detail` and `_project` for the homepage's four security practices, `availability`,
`email`, `resume_url`, `location`, `github_url`, `linkedin_url`, `stack_<role>` for the attack-surface map, …).
A key that has no row in the database falls back to its value in `src/lib/content.ts`, so new keys work before you
ever add them; to override one, add a row with that key in **/admin → Site settings**.

## How the public site reads content

`getSiteContent()` in `src/lib/data.ts` uses a session-less anon client (`src/lib/supabase/public.ts`), so RLS
decides what it sees: published rows and settings, in sort order, fetched in parallel once per request.

If anything fails (no env vars, a query error, or the free-tier project is paused and its hostname stops resolving),
the site quietly renders the built-in copy in `src/lib/content.ts` instead. A paused project costs about 7 seconds
of DNS timeout per page until you resume it in the Supabase dashboard. Because `/admin` edits only reach the
database, `content.ts` and the live data drift apart over time: don't run `npm run seed` again without comparing
first (it overwrites rows by slug).

## Browser hardening that protects the admin too

- **Content Security Policy** (per request, `src/proxy.ts`): scripts only with this request's nonce
  (`strict-dynamic`), nothing from other origins, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`
  (forms can't post anywhere else), `frame-ancestors 'none'` (no clickjacking), `upgrade-insecure-requests`.
  `connect-src` allows only this site and your Supabase project.
- **Headers** (`next.config.ts`): HSTS for 2 years with preload, `nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, a Permissions-Policy that turns off camera, mic, location,
  payment and USB, `Cross-Origin-Opener-Policy: same-origin`, no `X-Powered-By`.
- **CSRF**: Next.js rejects server action calls whose `Origin` doesn't match the host, and `form-action 'self'`
  backs that up.

`SECURITY.md` keeps the full list of protections and the to-do list for you.

## Secrets and settings you deploy

| Variable | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | host | Public by design |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | host | Public by design: RLS is what protects the data, not this key |
| `NEXT_PUBLIC_SITE_URL` | host | Your domain |
| `SUPABASE_SERVICE_ROLE_KEY` | **your machine only**, for `npm run seed` | Bypasses RLS. Never put it on the host; remove it after seeding (`npm run secrets -- rm SUPABASE_SERVICE_ROLE_KEY`) |

On your Mac all four live in the login Keychain, never in a file: see [SECRETS.md](SECRETS.md).

## Running it

- **Create your admin account** (not done yet): Supabase dashboard → Authentication → Users → Add user, with a long
  password from your password manager and "Auto confirm" ticked. Then, in the SQL editor:
  ```sql
  insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
  ```
  Keep "Allow new users to sign up" **off** (Authentication → Providers → Email) and TOTP **on** (Authentication →
  Multi-factor). Then open `/login`, sign in, scan the QR code, enter the code.
- **Lost your phone?** Delete the factor in the dashboard (Authentication → Users → you → MFA), sign in again and
  you'll be sent to `/admin/security` to enroll a new one. Back up the authenticator secret to avoid this.
- **Free tier pauses** after about a week without activity. The site keeps working on the built-in copy; resume the
  project from the dashboard to edit again.
- **Rate limits** are counted in memory per server instance, so they're a first line only; Supabase Auth applies its
  own per-IP limits behind them. On Cloudflare, add a rate-limit rule for `/login*` as well.
- **Watch** Authentication → Logs in Supabase for failed sign-ins.

## Check it yourself

Replace `SITE` with your domain (or `http://localhost:3001`):

```bash
curl -sI SITE/admin | grep -i -E "^HTTP|^location"          # 307 → /login: no session, no admin
curl -sI SITE/ | grep -i content-security-policy             # a new nonce on every request
```

With the anon key (treat it as public; it's designed to be), Supabase's REST API returns an empty list for
`admins`, only published rows for content, and refuses every insert, update or delete.

## Which file does what

| File | Job |
| --- | --- |
| `src/proxy.ts` | CSP nonce, session refresh, the `/admin` and `/login` gate |
| `next.config.ts` | Static security headers |
| `src/lib/env.ts` | Supabase env vars, cookie flags |
| `src/lib/auth.ts` | `requireAdmin()`, client IP for rate limits |
| `src/lib/rate-limit.ts` | In-memory rate limiter |
| `src/lib/supabase/server.ts` | Session-aware client for admin pages and actions |
| `src/lib/supabase/public.ts` | Anon, session-less client for the public site |
| `src/lib/data.ts` | Reads content for the public site, with the `content.ts` fallback |
| `src/lib/admin/models.ts` | The four content types, their fields and the Zod validation |
| `src/app/login/**` | Sign-in and MFA pages and their actions |
| `src/app/admin/**` | The admin pages, content actions and authenticator management |
| `src/components/admin/**` | The admin UI (lists, editor, preview, ⌘K) |
| `supabase/migrations/*.sql` | Tables, RLS policies, `is_admin_aal2()` |

The security-critical files (`proxy.ts`, `next.config.ts`, `src/app/login/**`, the admin actions, `models.ts`,
`auth.ts`, `rate-limit.ts`, `src/lib/supabase/*`, `supabase/`) are kept unchanged by design redesigns.
