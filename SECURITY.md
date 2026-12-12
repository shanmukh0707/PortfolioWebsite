# Security notes

What's in place, why, and what you should do on your side.

## Authentication

- **Two factors, always.** Password sign-in only gets a session at assurance level 1 (`aal1`). Every `/admin` route requires `aal2`, which only exists after a TOTP code is verified. An account with no authenticator app enrolled is forced to `/admin/security` and can go nowhere else until it has one.
- **Enforced in three places:** `src/proxy.ts` (every request), `requireAdmin()` in every server action, and Postgres row level security (`is_admin_aal2()` checks the `aal` claim inside the JWT). Bypassing the app entirely with the anon key still hits RLS.
- **No self-signup.** Users are created only in the Supabase dashboard, and only ids listed in `public.admins` can write. Turn off "Allow new users to sign up" in Supabase (README step 2).
- **Session cookies are httpOnly, Secure, SameSite=Lax.** No Supabase client runs in the browser, so tokens are never readable by page JavaScript (`AUTH_COOKIE_OPTIONS` in `src/lib/env.ts`).
- **Tokens are verified server-side** with `auth.getUser()` (a round trip to Supabase), never trusted from the cookie alone.
- **Rate limiting** on login, MFA verify and enrollment (`src/lib/rate-limit.ts`), on top of Supabase Auth's own limits. Error messages don't reveal whether an email exists.
- **CSRF:** Next.js server actions reject requests whose `Origin` doesn't match the host, and `form-action 'self'` in the CSP blocks forms posting elsewhere.

## Browser hardening

- **Content Security Policy** with a per-request nonce and `strict-dynamic` (`src/proxy.ts`). Inline scripts without the nonce won't run. `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`.
  - `style-src` allows `'unsafe-inline'` because Framer Motion and react-three-fiber set inline styles. This is the standard trade-off for these libraries.
  - `img-src` allows any `https:` so project screenshots can be hosted anywhere. Tighten to your storage host if you like.
- **HSTS** (2 years, preload), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, restrictive `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `X-Powered-By` removed (`next.config.ts`).
- `/admin` and `/login` are `noindex` and disallowed in `robots.txt`.

## Studio renders under the CSP

The CSP was not loosened for the redesign. The public site ships no 3D runtime at all:

- The clean photographic plates are generated offline; the real project screens are rendered offline by
  `scripts/render/`. All delivery images are same-origin AVIF/WebP. The render tooling has its own `package.json`
  (three.js, the path tracer) and is never part of the site's bundle.
- The hero uses one photograph per orientation, fetched from this origin (`connect-src 'self'`), decoded with
  `createImageBitmap`, and drawn with a continuous camera crop on a 2D canvas. Its resting light is a small WebGL 1
  program with a neutral depth plane: no WebAssembly, no `eval`, no blob URLs.
- Fonts (Instrument Serif, Geist, Inter, IBM Plex Mono) are self-hosted; nothing loads from another origin.
- The contact form only writes a `mailto:` link in the browser: there is no form endpoint and no new server action.

## Data

- Every table has RLS enabled. Public can only `select` rows with `published = true` (and settings). The `anon` role has `insert/update/delete` revoked outright.
- All admin input is validated with Zod (`src/lib/admin/models.ts`) and again by `check` constraints in Postgres. URLs must be `http(s)`; `javascript:` links are rejected. Slugs and setting keys are restricted to `[a-z0-9_-]`.
- React escapes all rendered content; nothing uses `dangerouslySetInnerHTML`.
- The service role key is only used by `scripts/seed.ts` on your machine. It must never be set on the hosting platform.
- Nothing that identifies a person lives longer than 24 hours (`src/lib/retention.ts`): auth and theme cookies expire after 24 h, and an hourly `pg_cron` job (`supabase/migrations/0004_*`) deletes login logs, MFA challenges and sessions older than that. Visitors are never tracked; the contact form only opens their own mail app.
- `anon` and `authenticated` hold no TRUNCATE, TRIGGER or REFERENCES rights (TRUNCATE would skip RLS). Public sign-up is off; the admin account is created from the dashboard.
- The login limiter keys on Cloudflare's `CF-Connecting-IP`; a forged `X-Forwarded-For` is ignored in production (`src/lib/client-ip.ts`).

## Cloudflare vs. the app (no duplicates)

Cloudflare (Free plan) takes these, so the app has no code for them:

- **DDoS and bad bots:** always-on DDoS protection, Bot Fight Mode.
- **Known exploit payloads** in URLs, bodies and cookies: the Free Managed Ruleset. The OWASP Core Ruleset is Pro and up. The app's real defences stay in place: parameterized queries, React escaping, the nonce CSP.
- **Scanner noise and odd methods:** custom rules (Free allows 5) that block:
  - methods other than GET, HEAD and POST
  - POSTs outside `/login*` and `/admin*`
  - paths like `/.env`, `/.git`, `/wp-*` and `*.php`
- **Login floods across all instances:** one rate-limiting rule on `POST /login*`. On Free it counts per IP over 10 s and blocks for 10 s.
- **A second gate in front of `/admin*` and `/login*`:** Cloudflare Access, free for up to 50 users.

The app keeps these, because Cloudflare can't see who is signed in:

- per-account MFA attempt limits
- Supabase session checks, AAL2 and RLS
- CSP nonces and security headers (`public/_headers` covers static files on Workers)
- the 24-hour cookie and data retention

Leave these Cloudflare features off, because each would duplicate or break something:

- **HSTS:** the app already sends it, and two copies fail header checks.
- **Email Address Obfuscation and Rocket Loader:** their injected scripts carry no nonce. The CSP blocks them, and the contact email breaks.
- **Hotlink Protection:** the CORP header already does this.

**IP bans** are built once the Cloudflare account exists. The Free plan can't keep an IP banned for 24 hours: rate-limit blocks last 10 s, and the managed VPN and proxy lists are Enterprise-only. The plan:

1. Trap paths are allowed through to the Worker.
2. The Worker stores the IP in Workers KV with a 24-hour TTL and emails the owner the path, time and IP.
3. Any request from that IP gets a 403 until the entry expires.

A ban covers only the IP an attacker used. Behind a VPN, that's the VPN's shared exit address.

## Things you should do

1. Use a long, unique password from your password manager for the admin user.
2. Keep the authenticator secret backed up (most apps can export). If you lose it, delete the factor from the Supabase dashboard (Authentication → Users → your user → MFA) and enroll again.
3. Run `npm audit` and `npm update` every month or two, and enable Dependabot on the repo.
4. In Supabase, keep an eye on **Authentication → Logs** for failed sign-ins.
5. `public/resume.pdf` has the phone number redacted (text and icon removed from the file). Keep it that way when you replace it. The site itself never shows it.
6. If you ever add file uploads, use a private Supabase Storage bucket with RLS policies mirroring `is_admin_aal2()`, and validate MIME types server-side.

## Known limits

- The in-memory rate limiter is per server instance. On Vercel that means per-lambda; Supabase's own auth rate limits are the real backstop. For stricter limits, swap in Upstash Redis in `src/lib/rate-limit.ts`.
- There is no password reset UI on purpose (one admin, no public users). Reset from the Supabase dashboard if needed.
- Settings are public by design. Don't store secrets in the `settings` table.
