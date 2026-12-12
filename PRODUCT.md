# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two audiences, weighted equally (confirmed 2026-10-22):

- Recruiters and engineers screening a cybersecurity student for internships and co-ops. They skim on a laptop between other candidates and need proof of shipped, secured work fast.
- Builders: hackathon judges, teammates and startup partners who want to see what Shanmukh makes and how it works, and will open the case studies.

## Product Purpose

The personal portfolio of Shanmukh Chavvakula, B.S. Cybersecurity student at Kennesaw State University. It presents his projects, experience, security work and skills, gives each project a case study at `/projects/<slug>`, and gets visitors to reach out. Success: a visitor leaves knowing what he built, how it is protected, and how to contact him.

## Positioning

A security student whose portfolio is itself a security artifact: a nonce-based CSP, an MFA-protected admin panel and row level security run the site that describes them, and every project is a shipped product (most from 2026 hackathons) with real security decisions behind it.

## Operating Context

- Visitors arrive on laptops (tested at 1440×900 and 1440×790) and phones (390 px wide).
- Load time outranks spectacle: heavy 3D was removed from several sections in October 2026 because it took too long to appear.
- Content lives in Supabase and is edited through the site's admin panel; `src/lib/content.ts` is the seed and the fallback.

## Capabilities and Constraints

- Protected and byte-identical: `src/proxy.ts` (nonce CSP), `next.config.ts` headers, `src/app/login/**`, admin server actions, `src/lib/admin/models.ts`, `src/lib/auth.ts`, `src/lib/rate-limit.ts`, `src/lib/supabase/*`, `src/components/admin/ui.tsx`, `MfaSetup.tsx`, `supabase/`.
- New content arrives as additive columns or new `settings` keys, never schema rewrites. Live database writes need Shanmukh's OK.
- The CSP allows no `'wasm-unsafe-eval'` and no `blob:` in `connect-src`; WebGL work has to fit inside it.

## Brand Commitments

- Display name "Shanmukh Chavvakula" everywhere. The phone number never appears.
- The visual world (since 2026-11-06, later) replicates nues-exorcist.com: charcoal and smoke, Cormorant serif, one blood red, ink-edged colour-field scenes (DESIGN.md, docs/nue-revamp/notes.md). Keep the pen-stroke loader, the probe pointer, the interactive Attack Surface and the light/dark switch.
- His manga interest shows as craft (ink, brush, calligraphic strokes, vertical type, credits), never as dots, kana, SFX, panels, cards, characters, logos or series names. Sections flow in one column; nothing sits in a box beside other content.

## Evidence on Hand

- Resume: `../../Shanmukh_Chavvakula_Resume_2026-09.pdf` (public copy `public/resume.pdf`, phone redacted).
- Real product captures per project in `public/projects/<slug>/`.
- Personal facts (hobbies, hometown, homelab, teardowns) are not on the site: an "Outside of work" section was tried and removed on 2026-10-22 at his request. Don't add one back unasked.

## Product Principles

1. Every fact has one home; sections reveal something new instead of repeating.
2. An effect must improve the experience and come with an off-ramp: touch, reduced motion, no WebGL, no JavaScript.
3. Show security in practice, with specifics, rather than claiming it.
4. Real material over invention: captures, measured numbers, source facts.

## Accessibility & Inclusion

Keyboard access for every control, `prefers-reduced-motion` honoured (same scene, cuts instead of motion), readable fallbacks without WebGL or JavaScript, AA contrast on the dark page.
