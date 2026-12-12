# Forge revamp: implementation plan

Rebuild the public site as a near-exact replica of forgeautomotive.co.uk, carrying your content. Your answers:
studio renders replace the car photography, the hero says your headline, the gate keeps a single Enter on every
full load, and the light/dark switch and the probe pointer survive. Attack surface stays, restyled.

## What REA found on Forge

Captured with headless Chrome (homepage, /builds, /builds/fa001, /contact; 1440×900, 160 scroll frames) and
`rea analyze-javascript-application` over its 34 bundles (Evidence `ev_a9bf9bd8…f86786`).

- **Stack**: Next.js (Turbopack) on Netlify, Sanity CMS, styled-components, GSAP + ScrollTrigger + SplitText, Lenis
  (wrapper mode), its own nonce CSP. No three.js at runtime.
- **Hero video**: a scroll-scrubbed frame sequence on a 2D canvas. Frames come from two ~3 MB `.af` files decoded
  with WebCodecs `VideoDecoder` (`window.ActiveFrame`, `setFrame(round(progress × (totalFrames − 1)))`, cover-fit
  draw, canvas fades out at the segment's end).
- **WebGL, 2 shaders**: depth-map parallax (colour + depth texture, offset by depth − 0.5) and a cursor point light
  ("flood lit at rest, spot under the pointer") over a photo with a depth map.
- **Type**: display serif at weight 200, 90–96 px, line-height 1.2, tracking −2 px; labels Geist 10 px / 600 /
  3 px tracking / uppercase; body Geist 18 px / 300 / 1.4 / −0.5 px at 80% white.
- **Palette**: #0C0C0C page, #161616 surface, #410306 oxblood (contact), #C5A064 gold, #F2F1ED paper, red letter
  sweeps. **Eases**: `cubic-bezier(.8,0,0,1)`, `(.43,.195,.02,1)`, `(.5,0,0,1)`; page beat 1.2 s,
  enter `cubic-bezier(.2,.7,.2,1)`.
- Their display font (PP Editorial New) and photos are licensed, so neither is copied: **Instrument Serif** (already
  self-hosted, the closest free cut) and **Geist** (OFL, new) stand in.

## Section by section

| Forge | Yours | Content source |
| --- | --- | --- |
| Gate: logo, loading line, sentence typing in, Accept/Reject & Enter | Your mark, the real loading line, one sentence typing in, **Enter**, fine print "No trackers, no third-party scripts." | new copy |
| Header: socials · FORGE mark · NAVIGATE ≡ | email, resume (+ GitHub/LinkedIn once set) · mark + SHANMUKH CHAVVAKULA · NAVIGATE ≡ | settings |
| Full-screen menu, giant serif links | Home · Projects · Specs · Contact, email/resume row, **theme switch** | |
| Hero: three cars, "For Those Who Refuse Ordinary", camera pushes into the red car | Render: phone · MacBook · phone in a dark studio, **"Secure By Design"**, `hero_copy` caption; the camera pushes into the MacBook's screen; cursor light + depth parallax at rest | `hero_headline`, `hero_copy` |
| "We Don't Modify Vehicles / We Build Them For You", blur-in letters | "I Don't Bolt On Security / I Build It In" | new copy |
| Small image grows to full-bleed → "Our Approach To Every Build", brand-logo marquee, paragraph, CTA | Macro render grows → "My Approach To Every Build", marquee of where the work happened (HackGT 13 · SHPE Vibra ATL · ImmerseGT · Oracle · TheCoderSchool · Kennesaw State), paragraph, CTA | new copy + contexts |
| Sticky 01/03 stepper (Identity, Insight, Cohesion) over a blurred photo | Sticky **01/04**: Application Security, Cryptography & Data Protection, Linux & System Hardening, Threat Modeling, each with its evidence line and "See it in …" | `security_1…4`, `_detail`, `_project` |
| Statement, words fill grey → white with a red edge; wheel photo in parallax | "Software Should Earn Trust Before Anyone Tests It…" intro to the projects; cipher-wheel render in parallax | new copy |
| Services: text column + sticky photo stack wiping up (6) | **Projects** (5): context label, title, tagline, award/status tag, VIEW PROJECT; each a studio render of that project on its device | projects |
| "Ordinary" → top-down car drives through → "Ends Here" | "Attack" → the surface map rises through the frame and draws its rings → "Surface", then the map is yours to explore | Attack surface (kept) |
| (contact page) "A Considered Process", 01/02/03 glass cards over a photo | **Experience**: glass cards for work, education, activities and credentials | experiences |
| Two full-bleed panels: Previous Builds, Available Stock | **Tech Specs** (→ /specs) and **Available** (your availability → resume) | `availability` |
| Footer CTA: "Are You Ready To / Refuse Ordinary", rear-view photo, Back to top | "Are You Ready To / Build Something Secure", rear view of the same three devices, Start a conversation → /contact | |
| Footer links, sitemap, credits | Links, **probe pointer switch**, theme switch, model credit (CC BY), © | |

**Other pages**

- **/contact (new)**, Forge's contact page: "Every Project Starts With A Conversation" over a render; contact cards on
  oxblood (email with Copy, resume, location with local time, .vcf contact card, GitHub/LinkedIn when set); a "Tell Me
  About The Role" form that writes the email in your mail app (`mailto:`, no server, no new server action).
- **/projects/<slug>**, Forge's build page: write-up ID tag (SC-2026-01, like #FA001), big italic title, tagline,
  meta columns (context, status, role); the hero render scales to full-bleed; the description as a centred serif
  paragraph; Visit / Source links; a two-column parallax gallery of your real captures; problem, how it works, numbers,
  "Under the hood" (security), what I learned, team and stack in Forge type; "Next Project".
- **/specs** and the 404 keep their content, restyled.
- **/admin and /login are untouched.**

## Motion (all GSAP + ScrollTrigger + SplitText, Lenis smooth scroll)

Gate typing with scramble; Enter smears the line out and lifts the header and hero in; hero title blurs out word by
word as the frame sequence scrubs; blur-to-sharp letters on the manifesto; clip-path image growth; seamless marquee;
sticky stepper with red→white title sweeps; scroll-linked character fill; sticky image stack wiping up; the
Attack/Surface pass; staggered glass cards; stacked panels; menu clip-open; 1.2 s page transitions; the outlined
small-caps CTA. Reduced motion: no scrubbing or blur, cuts and fades only, the hero shows its first frame. No JS:
everything readable, gate skipped.

## Studio renders

Rendered offline in headless Chrome (real M1 GPU) with three.js, path-traced where it pays off, from your own
assets: the CC-BY MacBook, a detail pass on the procedural phone, the cipher wheel, the Security chip, glass panels
for SpatialSurge, a paper sheet for Specs. Screens show your real captures. Dark wet-concrete studio floor and Poly
Haven CC0 HDRI/textures (offline only; nothing third-party ships to visitors).

- Hero sequence: ~90 frames, 1600×900 and a 720×1280 phone cut, WebP, loaded coarse-to-fine (first frame, every 6th,
  then the rest); plus a depth map for the cursor light. Budget ≈ 3 MB desktop, ≈ 1.5 MB phone (Forge: ~3 MB).
- ~16 stills: manifesto macro, 4 stepper shots, statement wheel, 5 project shots, experience backdrop, 2 panels,
  footer rear view, contact hero. AVIF with WebP fallback, 2560 and 1280 wide.
- The render scripts live in `scripts/render/` so you can re-shoot after content changes.

## Files

**[NEW]**
- `src/components/forge/`: `Gate`, `Header`, `Menu`, `HeroSequence` + `frame-sequence.ts` (+ test), `depth-light.ts`,
  `Manifesto`, `Marquee`, `Stepper`, `Statement` + `char-fill.ts` (+ test), `ProjectStack`, `SurfaceSection`,
  `ExperienceCards`, `LinkPanels`, `FooterCta`, `Footer`, `Cta`, `SplitTitle`, `PageTransition`, `copy.ts` (all new
  section copy in one place)
- `src/app/(site)/contact/page.tsx`, `src/components/forge/contact/*`
- `scripts/render/*` (scene, cameras, shot list, encoder); `public/studio/**` (renders)
- `docs/BACKEND.md` (done), `docs/forge-revamp/task.md` (checklist once approved)

**[MODIFY]**
- `src/app/(site)/page.tsx`, `src/app/(site)/layout.tsx`, `src/components/site/SiteShell.tsx`, `SmoothScroll.tsx`
- `src/app/globals.css` (site tokens, type and components; admin theme untouched), `src/app/layout.tsx` (Geist)
- `src/components/project/ProjectPage.tsx`, `src/app/(site)/projects/[slug]/page.tsx`, `src/components/specs/*`,
  `src/app/not-found.tsx`
- `src/components/skills/SurfaceMap.tsx` (+ CSS): same model, map and file trace, restyled and animated the Forge way
- `src/components/net/NetLayer.tsx`: keep the probe; the field draws only behind plain sections, in the new palette
- `src/lib/content.ts`: seed fallbacks for any new settings keys (no database writes)
- `package.json`: `@fontsource-variable/geist`; dev-only `three-gpu-pathtracer` + `three-mesh-bvh` for the renders
- `README.md`, `DESIGN.md`, `PRODUCT.md`, `CREDITS.md`, `SECURITY.md` (3D section) to match

**[DELETE]** (snapshot taken first: `../portfolio-snapshots/2026-10-28-before-forge.tar.gz`)
- `components/ring/`, `components/experience/` (cipher), `components/security/` (chip, Live fire, jewels),
  `components/hero/` (Action Button), `components/contact/NameDrop.tsx` (vCard + text helpers kept), `components/stage/`,
  `components/project/{ProjectHero3D,CloserLook,exhibits/}`, `components/three/` (no 3D left at runtime),
  `site/{Hero,GlobalNav,IntroPill,InkTransition,DossierHead,PointerSpotlight,ScrollProgress}`, `Experience.tsx`,
  `SecurityChapter.tsx`, `Closing.tsx`, plus their tests
- Runtime deps no longer imported (`@react-three/*`, `rigged-macbook-3d`, `framer-motion` if unused) move out of the
  bundle; three stays as a dev dependency for the renders

## Unchanged (verified byte-identical at the end)

`src/proxy.ts`, `next.config.ts`, `src/app/login/**`, `src/app/admin/**`, `src/components/admin/**`,
`src/lib/admin/models.ts`, `src/lib/auth.ts`, `src/lib/rate-limit.ts`, `src/lib/supabase/*`, `supabase/`. The CSP is
not loosened: the renders are same-origin images, the cursor light is plain WebGL, nothing loads from other origins.

## Verification

`npm test`, `tsc`, `lint`, production build; headless probes at 1440×900, 1440×790, 390×844 phone, reduced motion,
no-JS and light theme: gate + Enter, menu, hero frames, every section's motion, the surface map's picks and traces,
contact form (mailto intercepted), project pages, keyboard and focus; 0 CSP violations and 0 console errors; frame
times while scrolling; first-screen transfer size; impeccable detect and the Web Interface Guidelines.

## Defaults I'll use unless you say otherwise

- **Accent is Forge's red** (letter sweeps, probe ring, active states) with oxblood on the contact page. Your Apple
  blue goes; say if you'd rather keep it.
- Copy marked "new copy" above is a first draft in `copy.ts`, written from your existing content; edit freely.
- A small "Design reference: Forge Automotive" credit is **not** added to the footer.
