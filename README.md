# Shanmukh Chavvakula — personal site

Apple-style dark portfolio (layout and components from `DESIGN.md`, recoloured to Apple's dark product-page palette). It opens on the hero: the name set large, one sentence, what I'm looking for, and two ways in (the work, the resume). A loader first: the Action Button fills with light as the page loads and glides onto the hero's button. Then the projects, as macOS Mission Control: every project as its real window in a grid; scroll and the first grows to fill the stage, the camera and a spotlight move to the part of the real capture each caption talks about, the next project slides in like switching desktops, and at the end it all pulls back into the grid (2D only, nothing to compile). Experience is a Jefferson-disk cipher whose disks spell the chapter you're reading, over a time ruler. Security builds a 3D "Secure by design" chip layer by layer as it arrives, opens it, flies in close to each layer as you read its practice, and turns it over at the end to show the credentials marked on its underside. Skills is macOS Spotlight: search everything each project and role was built with (it types a few searches for itself until you do), and every result shows exactly where it was used. Let's talk is iOS NameDrop: two phones meet, the light wave runs, and the contact poster rises with Email me, Copy and Save contact (a vCard). A Tech Specs page (`/specs`) gives the whole site on one printable sheet. The site shell stays mounted between pages, so smooth scrolling and the cursor carry over instead of reloading. The pointer works the way visionOS shows where you're looking: a soft light follows it across whatever you can press, buttons lift a little, and the hero, Mission Control's desktops and the Skills and contact cards move with it in parallax (a "Pointer effects" switch in the footer turns it all off). Every project has its own page at `/projects/<slug>` (a case study laid out like an Apple product page, opening on its devices with the laptop scrolling through the real site, and a "Take a closer look" viewer). Content is edited in a password + authenticator-app protected admin panel.

**Stack:** Next.js 16 (App Router, TypeScript) · React Three Fiber + Three.js · GSAP ScrollTrigger · Lenis · Framer Motion · Tailwind CSS 4 · Supabase (Postgres, Auth with TOTP MFA, row level security) · Zod

```
src/
  app/
    (site)/layout.tsx         the public site's shell (smooth scrolling, the cursor); stays mounted between the
                              pages below
    (site)/page.tsx           homepage
    (site)/projects/[slug]/   one page per project (/projects/spatialsurg redirects to /projects/spatialsurge)
    (site)/specs/             Tech Specs: everything on one page, printable on one sheet (components/specs/)
    login/                    password step, then /login/mfa for the authenticator code
    admin/                    overview, /admin/content/<type> (list + editor), /admin/security
  components/mission/         the homepage projects as Mission Control: MissionStage (sticky stage, three bands, the
                              overview grid, the camera, words, capsule), spaces.ts (each project's windows and
                              beats), Windows.tsx (browser, phone, visionOS panel, layer), camera.ts (framing and
                              moves, tested), mission-scroll.ts (scroll → overview, beats, swipes, outro; tested),
                              copy.ts (the captions)
  components/hero/            the hero's Action Button: ActionButton (picker, pinned scroll), ActionCanvas + titanium.ts (the 3D side, made in code), picker.ts (motion, tested)
  components/stage/           the case-study hero's 3D devices: StageCanvas, poses.ts, shots.ts, screen-deck
                              (screens as textures), Phone, SpatialPanels, stage-config.ts (accent and screens per
                              project)
  components/project/         ProjectPage (case-study layout), ProjectHero3D, CloserLook (accessible tab viewer),
                              exhibits/ (hand-built visuals per project: tile mark, cover, closer-look facets)
  components/security/        ChipCanvas (the 3D chip), chip-textures (its faces and the credentials underside,
                              drawn in code), chip-scroll (scroll → arrive, intro, layer close-ups, outro, flip)
  components/experience/      CipherTimeline (the cipher stage and ruler), CipherCanvas (the 3D Jefferson disks),
                              CipherRuler, periods.ts (dates → ruler)
  components/skills/          Skills as macOS Spotlight: Spotlight (field, results, the self-typing demo), spotlight-search.ts
                              (index, ranking, most used; tested), stack-model.ts (columns, layers, entries; tested)
  components/contact/         Let's talk as iOS NameDrop: NameDrop (phones, wave, contact poster), vcard.ts (Save contact;
                              tested), contact-text.ts (mailto, Georgia's time, your time; tested)
  components/three/           shared 3D helpers, including dpr.ts / DprGuard (the pixel ratio every canvas renders at)
  components/three/           macbook-kit (model loading, studio lighting, floor glow), GLBModel
  components/site/            SiteShell, Hero, IntroPill (the loader) + intro-progress, GlobalNav,
                              Toast, ScrollProgress, PointerSpotlight, LocalTime, SiteFooter
  components/cursor/          the pointer, visionOS style: GazeHover (the light that follows it, the lift), use-pointer-tilt
                              (cards that tilt toward it), use-pointer-effects + effects.ts + EffectsToggle (the footer's
                              "Pointer effects" switch), targets.ts
  lib/pointer.ts              the shared mouse (cursor light)
  components/                 Experience, SecurityChapter, Closing (the closing stage, or plain sections without
                              WebGL), CountUp
  components/admin/           list (drag to reorder), editor with live preview, MFA enrollment UI
  lib/content.ts              starter content (seeded into the database, also the offline fallback)
  lib/admin/models.ts         what the admin panel can edit; add a new content type here
  lib/data.ts                 loads site content from Supabase with fallback
  proxy.ts                    CSP nonce, session refresh, /admin gate
supabase/migrations/          database schema + RLS policies (0002 adds the redesign's fields, 0003 the case studies)
scripts/seed.ts               pushes lib/content.ts into Supabase
scripts/decode-model.mjs      rebuilds the CSP-safe copy of the MacBook model
scripts/capture-screens.mjs   captures the project screens shown on the 3D devices (see "Project screens")
scripts/screens/              SpatialSurge's headset UI rebuilt as HTML for those captures
public/models/                macbook-rigged.glb (source) and macbook-rigged.decoded.glb (served)
```

## 1. Run it locally (no database needed)

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase configured the site renders the built-in content from `src/lib/content.ts` and `/admin` shows a setup notice.

## 2. Set up Supabase (about 10 minutes)

> Already done for the `shan-portfolio` project: schema applied, `0002` and `0003` applied and `content.ts` seeded on 2026-10-03 (the rows from before that are in `supabase/backups/2026-10-03-before-0002-0003/`), keys in `.env.local`. Free-tier projects pause after about a week without activity; while paused the site quietly shows the built-in content, and you resume it from the Supabase dashboard. Steps 2, 3, 5 and 6 still need to happen in the dashboard.

1. Create a project at https://supabase.com (free tier is fine).
2. **Authentication → Providers → Email:** keep Email enabled. Turn **off** "Allow new users to sign up" so nobody can self-register. Leave "Confirm email" on.
3. **Authentication → Multi-factor:** make sure **TOTP** is enabled.
4. **SQL Editor:** paste and run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_redesign_fields.sql`.
5. **Authentication → Users → Add user:** create your admin user with a strong, unique password (generate one in your password manager). Tick "Auto confirm user".
6. Make that user an admin. In the SQL editor:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
7. Store the URL and publishable key from **Project Settings → API Keys** in your Keychain: `npm run secrets -- set NEXT_PUBLIC_SUPABASE_URL`, then the same for `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL` (hidden input; nothing goes in a file, see [docs/SECRETS.md](docs/SECRETS.md)). For seeding only, also store a secret key as `SUPABASE_SERVICE_ROLE_KEY`.
8. Seed the starter content, then remove the secret key (`npm run secrets -- rm SUPABASE_SERVICE_ROLE_KEY`):
   ```bash
   npm run seed
   ```
9. `npm run dev`, go to http://localhost:3000/login, sign in, scan the QR code with your authenticator app, enter the code. You're in.

## 3. Deploy

**Vercel (recommended):** push to GitHub, import the repo in Vercel, add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` as environment variables. Never add the service role key. Deploy.

Then in Supabase **Authentication → URL configuration** set the Site URL to your domain.

Any Node host (Railway, Fly, a VPS behind Caddy/nginx) works the same way: `npm run build && npm start` with those three environment variables.

`public/resume.pdf` is the resume the "Download resume" buttons serve: a copy of the 2026-09 resume with the phone number redacted (removed from the file, not just covered). When you update your resume, replace it with another phone-free copy, or point the `resume_url` setting elsewhere.

### Upgrading an existing database to the redesign

The redesign adds a few optional columns (project security line, award, status label; experience statement, status label, image), and the project pages add more (event and date, my role, team, the problem, how it works, highlight numbers, what I learned). Run `supabase/migrations/0002_redesign_fields.sql`, then `supabase/migrations/0003_project_pages.sql`, in the SQL editor **before deploying this code**: saving a project or experience in `/admin` fails until those columns exist. Both migrations are additive only (no policy or existing-column changes). Until they run, the site shows the built-in copy for any column the database doesn't have yet.

To load the resume-based content from `src/lib/content.ts`, run `npm run seed` (it upserts by slug and overwrites those rows, so do it before editing in `/admin`), or enter it by hand in `/admin`. The seed also hides rows that were retired (the old `spatialsurg` slug and the Skills "Security" group, which the Security chapter covers). New site-settings keys (hero name and headline, availability, security chapter and its `security_N_project` links) fall back to the values in `content.ts` until you override them. The old `look_*` settings, `full_name` and `awards` (they filled the resume window the homepage used to open on) are no longer used and can be deleted.

## 4. Editing content

Everything on the site is editable at `/admin`:

- **Projects** — every published project gets a panel in the homepage's project stack (in sort order, with the
  studio shot from `public/studio/`) and its own page at `/projects/<slug>` (case-study fields: event and date, the
  problem, how it works, highlight numbers `value | label`, Highlights under "Under the hood", my role, team, stack,
  what I learned). Gallery screens come from `public/projects/<slug>/`.
- **Experience** — every published row is a card in the homepage's experience section (work, education, activities,
  credentials).
- **Skills** — groups of skills, drawn as the attack-surface map.
- **Site settings** — `hero_headline` and `hero_copy` (the hero), `security_1`…`security_4` with `_detail` and
  `_project` (the four security practices), `availability`, email, GitHub/LinkedIn, `resume_url`, `location`.
  Section headings and connective lines live in `src/components/forge/copy.ts`.

**Move to drafts** hides something without deleting it (drafts sit folded under each list) and **Publish** puts it back. Drag a row's ⋮⋮ grip, or focus it and press ↑ ↓, to change the order the site shows. Editing a project shows a live preview of its hero button, product shot caption and project page buttons, with counters for the lines that have to stay short. The Overview lists what needs attention (projects with no links, empty GitHub or LinkedIn settings, settings still coming from `content.ts`), and ⌘K jumps to any record.

### Adding a new content type later

1. Add a table in Supabase following the pattern in `supabase/migrations/0001_init.sql` (same RLS policies).
2. Add an entry to `models` in `src/lib/admin/models.ts` describing its fields. The list and editor appear automatically at `/admin/content/<slug>`; to group its fields, add it to `src/components/admin/sections.ts` (fields not named there go under "More").
3. Load it in `src/lib/data.ts` and render it in a component.

### Adding a 3D model

Put an optimized `.glb` in `public/models/` and render it inside a `<Canvas>`. Under this site's CSP, don't use meshopt or Draco compression (both decode with WebAssembly, which needs `'wasm-unsafe-eval'`) and load it the way `three/macbook-kit.tsx` does, so embedded textures decode through `<img>` rather than a blocked `fetch(blob:)`:

```tsx
import { GLBModel } from "@/components/three/GLBModel";
<GLBModel path="/models/mini-pc.glb" scale={1.2} />
```

## Testing the fallbacks

Visitors with Reduced Motion turned on get the same 3D stage, case-study heroes and security chip, but every change is a cut: each project holds the middle of its shot, the chip is already built and turns over at once, and the cursor ring and button lean are off, with no smooth scrolling or decoding; visitors without WebGL 2 get the page without 3D (the tile grid, the covers, the plain security list). Browsers can't easily fake either, so in development you can force them: `http://localhost:3000/?reduce-motion` and `http://localhost:3000/?no-webgl`. The switches are compiled out of production builds.

### Project screens

The 3D devices show real captures from `public/projects/<slug>/` (`laptop.webp` at the MacBook display's 1.546:1, `laptop-sm.webp` for phones, `phone.webp`, `full.webp` for the case-study scroll, and SpatialSurge's `panel-N.webp`). Recapture after a project's site changes:

```bash
npm run build && npm start -- -p 3001   # only needed for the "portfolio" capture
node scripts/capture-screens.mjs          # or: node scripts/capture-screens.mjs hush alivio
```

It drives the Chrome installed on this machine through `puppeteer-core` (a dev dependency; nothing is downloaded). Set `SAATHIFLY_WAITLIST` if the waitlist page isn't at `~/Downloads/Projects/SaathiFly/saathifly_waitlist.html`. A production server only lists `public/` files at startup, so restart it after capturing. To give a new project screens, add a target in the script and an entry in `stage-config.ts`.

## Studio renders

The hero, keyboard, cipher, chip and rear-view plates are clean generated photography. Source images and normalized
generation briefs live in `scripts/render/photography/`. The project-device shots use real screen captures and are
path-traced offline in headless Chrome, at native delivery resolution with a sharp focal plane:

```bash
npm --prefix scripts/render install      # its own deps; never part of the site bundle
node scripts/render/fetch-assets.mjs     # CC0 studio HDRI and floor textures (Poly Haven)
scripts/render/all.sh                    # renders to scripts/render/.out/final (SAMPLES=… for cleaner)
node scripts/render/encode.mjs           # denoise + AVIF/WebP into public/studio/
```

Shots are defined in `scripts/render/shots.js`.

`node scripts/render/photography.mjs` rebuilds the responsive photographic plates. The hero animates one decoded
photograph per orientation through a continuous camera crop, rather than loading the retired 41-frame sequence.
Fonts and all delivery images remain self-hosted. In environments where Turbopack's internal worker port
is restricted, `npm run build -- --webpack` provides the verified production build without changing security rules.

## Scripts

| command | what it does |
|---|---|
| `npm run dev` | local dev server |
| `npm run build` | production build |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run seed` | push `src/lib/content.ts` into Supabase (needs service role key) |

See `SECURITY.md` for how the site is protected and what to keep an eye on.
