# SOC 2 readiness

**Short version:** a website can't be "SOC 2 compliant". SOC 2 is an attestation report that a licensed CPA firm
issues about an *organization's* controls, measured against the AICPA Trust Services Criteria (TSC). A **Type I**
report checks that controls are designed properly at one point in time; a **Type II** checks that they actually
operated over a period of 3 to 12 months. Code contributes evidence for some controls, but most of SOC 2 is about
people, process, and records over time.

For a personal portfolio with no customers and no customer data, nobody will ask for a report and an audit wouldn't
be worth the cost. What *is* useful, and what this document does, is map the site's technical controls to the
Security criteria (the only mandatory category) and be honest about the gaps. That is the same readiness assessment
a real SOC 2 project starts with.

Scope: the public site, the `/admin` panel, the Supabase project, and the hosting platform. Visitors can't submit
anything, and there are no analytics, forms or visitor cookies, so the only sensitive data is the admin account and
site content.

## Controls in place

| Criteria | Control | Evidence in this repo |
|---|---|---|
| CC6.1 Logical access | Password + TOTP required for every admin write, enforced at three layers: request proxy, each server action, Postgres RLS (`is_admin_aal2()` checks the JWT `aal` claim) | `src/proxy.ts`, `src/lib/auth.ts`, `supabase/migrations/0001_init.sql` |
| CC6.2 Provisioning | No self-signup; admin users are created in the Supabase dashboard and must be listed in `public.admins` | README step 2, `admins` table |
| CC6.3 Least privilege | `anon` role has insert/update/delete revoked; public reads limited to published rows; no Supabase client in the browser; the service role key is local-only for seeding | `0001_init.sql`, `SECURITY.md` |
| CC6.6 External threats | Nonce-based CSP with `strict-dynamic`, `frame-ancestors 'none'`, HSTS preload, `nosniff`, restrictive Permissions-Policy, COOP | `src/proxy.ts`, `next.config.ts` |
| CC6.7 Data in transit | HTTPS only (HSTS, `upgrade-insecure-requests`); session cookies are httpOnly, Secure, SameSite=Lax | `src/lib/env.ts` |
| CC6.8 Unauthorized code | CSP blocks injected scripts; new dependencies reviewed before install and pinned (e.g. `rigged-macbook-3d`); 3D assets load without loosening the CSP | `SECURITY.md` "3D assets under the CSP" |
| CC7.1 Vulnerabilities | Input validated twice (Zod, then Postgres `check` constraints); `javascript:` URLs rejected; no `dangerouslySetInnerHTML` | `src/lib/admin/models.ts` |
| CC7.2 Monitoring | Supabase Auth logs record sign-ins and failures | Supabase dashboard |
| CC6.1 / CC7.2 Brute force | Rate limiting on login, MFA verify and enrollment; generic error messages prevent account enumeration | `src/lib/rate-limit.ts`, `src/app/login/actions.ts` |
| CC9.2 Vendors | Supabase and Vercel both publish SOC 2 Type II reports | Request them from each vendor's trust portal |

## Gaps

In rough priority order. None of these were changed as part of the redesign, which was scoped to leave the admin
panel, database policies and security headers exactly as they were.

1. **No version control (CC8.1 Change management).** The project isn't a git repository, so there's no record of
   who changed what, no review before deploy, and no rollback. This is the biggest gap. Fix: `git init`, push to a
   private GitHub repo, protect `main`, and deploy only from it.
2. **No CI (CC8.1).** Add a workflow that runs `npm run lint`, `npm run typecheck`, `npm run build` and `npm audit`
   on every pull request, and turn on Dependabot (`SECURITY.md` already recommends monthly updates; automation is the
   evidence that it happens).
3. **No audit trail of admin changes (CC7.2).** Supabase logs sign-ins but not content edits. An append-only
   `audit_log` table filled by Postgres triggers on the content tables (who, when, table, row id, old/new values;
   inserts only, no update/delete grants) would cover this without touching the admin panel code.
4. **No alerting (CC7.3, CC7.4).** Nothing notifies you about repeated failed sign-ins, an MFA factor being
   removed, or the site being down. Add an uptime monitor and a Supabase log alert.
5. **Backups and recovery (A1.2, A1.3).** Confirm the Supabase plan's backup retention, or schedule a `pg_dump`.
   Write down how to restore and test it once. `npm run seed` rebuilds content, but not admin edits made since.
6. **Rate limiting is per instance.** The in-memory limiter resets per serverless instance (see `SECURITY.md`
   "Known limits"). Supabase's own auth limits are the real backstop; move to a shared store (e.g. Upstash Redis)
   for a limit you can point an auditor to.
7. **Policies and risk assessment (CC1–CC5).** SOC 2 expects written, reviewed documents: information security
   policy, access control, change management, incident response, vendor management, and a risk register. For a
   one-person site these can be a page each; the point is showing they exist and get reviewed.
8. **Access reviews (CC6.2).** Record a quarterly check of `public.admins`, Supabase dashboard members, and hosting
   team members.
9. **Personal data in the resume (P-series, if Privacy is in scope).** Publish a resume PDF without your phone
   number; the site itself never shows it.

## If you ever need a real report

A company would usually buy a compliance automation platform (Vanta, Drata, Secureframe) to collect evidence
continuously, run a readiness assessment, fix the gaps, then have a CPA firm do a Type I followed by a Type II. Both
Supabase and Vercel can be carved out as subservice organizations because they have their own reports.
