# Portfolio redesign: 3D stage, case studies, sections, polish

Date: 2026-10-03. Status: approved in conversation (parts 1–2 reviewed; the owner asked for the rest to be built without per-part reviews and will judge the final result).

## Goal

Make the portfolio competitive with high-end developer portfolios (reference: shamitbasu.com) for Summer 2027 cybersecurity internship recruiting, while keeping the Apple dark product-page identity: #000 canvas, #1d1d1f tiles, SF type, Apple blue links, the 3D MacBook hero. Prefer real 3D and motion over flat HTML/CSS wherever the device can run it.

## Constraints (unchanged from earlier sessions)

- `src/proxy.ts` (nonce CSP), `next.config.ts` headers, the MFA admin panel, and the Supabase content model stay byte-for-byte unchanged. No schema changes in this work.
- 3D works inside the CSP: no WebAssembly (no Draco, meshopt, KTX2/Basis), textures load through `<img>`, no CDN fetches (no drei `Environment preset`). Verify 3D in a production build.
- No phone number anywhere. Display name "Shanmukh Chavvakula".
- One home per fact: homepage teases, case-study pages hold depth.
- Don't copy Shamit Basu's site layout (he's a teammate and shares two projects); borrow craft, not structure.

## Part 1: Projects sticky stage (homepage)

**Experience.** The Projects section is a sticky stage. The hero's MacBook returns: it rises out of the dark with the lid open and a light sweep, presents each project, and closes its lid as the section ends (the hero opens it, Projects closes it). Scroll position chooses the active project; transitions play in real time (~0.9 s), so text is never half-faded.

Per project: a screen (slides in like switching desktops), an accent glow behind the stage, a pose, and a companion.

| Project | Laptop screen | Companion | Accent |
|---|---|---|---|
| Silent Consensus (`hush`) | silentconsensus.world capture | 3D phone, mobile capture | violet #5B3DF5 |
| Alivio | alivio.ink capture | 3D phone | green #30D158 |
| SpatialSurge | Home panel recreation | five floating spatial panels | steel cyan #AAB8C8 |
| SaathiFly | the real waitlist page | 3D phone | saffron #E8630A |
| This portfolio | this site's hero | 3D phone | blue #2997FF |

A project added later in /admin without stage config gets a generated title-card screen in Apple blue.

**Layout.** Desktop (≥1024px): text column left (eyebrow, title, tagline, one stat, Learn more + outside link), canvas full-bleed with the laptop right of centre, glass index capsule bottom-left (five segments, active one fills; click jumps). Tablet/phone: same sticky stage, laptop in the top ~55%, text below, capsule bottom centre. ~65vh of scroll per project plus entry and lid-close exit.

**Modes.** `stage` (WebGL2 + capable): full 3D with motion. `still` (reduced motion): same stage, instant cuts, no sweep, parallax, float or lid animation. `flat` (no WebGL2): the HTML list with screenshots; also the SSR/SEO layer.

**Accessibility.** All chapters are real DOM in reading order (inactive ones transparent and pointer-inert but readable); focusing into a chapter scrolls the stage to it; canvas `aria-hidden`. Tour stops on each project ("Projects · Alivio").

## Part 2: Case-study pages

- 3D hero: the project's devices (MacBook + phone or spatial panels) with its accent glow; the laptop screen scrolls through the full-page capture as you scroll the hero. Fallback: the existing cover exhibit.
- Highlight numbers count up when they enter view (single numbers only; ranges stay static).
- Accent colour per page for glows and small details; links stay Apple blue.
- Next-project card gets the next project's accent glow and screen.

## Part 3: Other homepage sections

- **Experience:** editorial rows alternate text and a live signature visual per role, joined by a progress rail:
  - KSU research: a simulated event-camera stream (pixels fire only on brightness change, the v2e/ESIM principle) of a rotating 3D wireframe.
  - TheCoderSchool: generated lesson plans and starter code fanning out in 3D perspective ("generated weekly").
  - Oracle: an APEX-style credit-score card with an animated gauge and payment-history bars.
  - Education and activities stay as compact cards with a pointer spotlight.
- **Security, in practice.:** a 3D "Secure by design" chip (Apple-silicon style render) beside the four practices. Scrolling explodes it into four layers (Application Security, Cryptography & Data Protection, Linux & System Hardening, Threat Modeling); the active practice's layer lifts and lights. Credentials below. Flat fallback: the current list.
- **Skills:** a backlit Space Black keyboard. Each skill is a keycap that presses on hover/focus; skills with proof (matched against published projects' stacks) carry a backlight dot and reveal "Used in …" links.
- **Contact:** availability with a live dot, local time in Marietta, Email me, Copy email (toast), Resume, GitHub/LinkedIn when set.

## Part 4: Sitewide polish

- ⌘K / Ctrl+K / "/" Spotlight palette (macOS Spotlight look): sections, projects, copy email, download resume, take the tour. Search button in the navs. Accessible combobox.
- Scroll-progress hairline on the sticky navs; pointer spotlight on cards; shared toast; reduced-motion respected everywhere.

## Assets

`scripts/capture-screens.mjs` (puppeteer-core, dev-only, drives the installed Chrome; forced reduced motion) writes WebP files to `public/projects/<slug>/`: `laptop.webp` (2560×1656, the MacBook screen's 1.546 aspect), `laptop-sm.webp` (1280×828), `phone.webp` (1179×2556), `full.webp` (full-page, capped height). SpatialSurge panels and Home screen come from static HTML recreations in `scripts/screens/` built from the app's Kotlin source (`HolographicPanels.kt`, `Theme.kt`).

## Architecture

- `components/stage/`: `ProjectsStage` (mode, sticky track, progress → active chapter, text, capsule, glow, tour hooks), `StageCanvas` (lazy R3F: MacBook via `three/macbook-kit`, `ScreenDeck` texture compositor, procedural `Phone`, `SpatialPanels`), `poses.ts` (pure pose table, like `hero/journey.ts`), `stage-config.ts` (per-slug accent, screens, companion).
- CSS `position: sticky` + ScrollTrigger progress (no GSAP pin spacers in new sections).
- Canvas mounts ~1 viewport ahead, renders on demand (only while something moves), pauses off-screen. Hero canvas is paused by then.
- Failures: missing image → title card; WebGL context lost → flat mode; slow GPU → PerformanceMonitor drops DPR.

## Verification

Typecheck, lint, production build + start (CSP), behaviour via JS state (active chapter, sticky progress, aria), keyboard, tour, phone preset, `?no-webgl` / `?reduce-motion` in dev, no CSP violations in the console, and a hash diff of the security files against the pre-change baseline.

## Build order

1. Capture pipeline and assets.
2. Projects stage (stage, still, flat).
3. Case-study 3D hero, count-up, next card.
4. Security chip.
5. Experience visuals and rail.
6. Skills keyboard, Contact.
7. Spotlight palette, toast, scroll progress, card spotlight, tour steps.
8. Full verification, docs (README, DESIGN.md), memory.

## Addendum, 2026-10-04: one laptop, the signal, chip close-ups

Feedback on the first build: the sticky section bar appeared in the middle of the opening, the `whoami` dive repeated the resume, the experience rail looked generated, and the chip needed more detail and better transitions between practices. Changes (DESIGN.md describes the result):

- **One laptop, start to finish.** The hero and the Projects stage are one sticky stage (`stage/HomeStage.tsx`, `stage/poses.ts`): the laptop loads in, opens, wakes on a wallpaper, glides down and aside into the projects, presents each one as before and closes. The dive, the terminal and the Overview window are gone (`components/hero/` deleted, `ProjectsStage.tsx` folded in). The local bar and chapter row now sit after the stage, so they only appear once the opening sequence is over.
- **Experience on a signal** (`experience/Signal.tsx`, `Odometer.tsx`): a trace lit to the reading line, a pulse and rolling year that follow the reader, nodes that ignite, dates that decode, statements that brighten word by word. Replaces the rail and the per-role visuals.
- **Hackathon record replaces the KSU research role.** The research entry is unpublished (kept in the database); a new `hackathons` activity with a statement joins the timeline (activities with a statement go on the timeline). "AP Scholar with Distinction", whose only home was the Overview, moved to the South Forsyth card. Both changes were made in `content.ts` and the live database.
- **Chip stage with close-ups** (`SecurityChapter.tsx`, `security/chip-scroll.ts`): the title over the assembled chip, the chip opening, then a camera close-up per practice with the layers above moving out of the shot and the text crossfading beside it (no dividing lines), then the chip closing. Layer faces redrawn at 2048px with etched (bump-mapped) detail, copper edges and package capacitors.
- **Tour:** stops on each role as well as each project and practice.
