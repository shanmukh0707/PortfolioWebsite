# Cipher timeline, Vault, Bit, and the ferrofluid cursor (2026-10-06)

Approved direction (user, 2026-10-06). Four features are built in parallel by separate builders, each in its own
clone of the project, then merged. This document is the shared brief: read it fully before touching code.

## What the user asked for

1. Remove the sticky header that appeared after the hero MacBook closes. **Done already** (LocalNav and
   SectionAnchors are no longer rendered; the small "SC" GlobalNav above the hero stays and scrolls away).
   Navigation now comes from Bit (below) and ⌘K.
2. The experience timeline is "basic": replace it with something unique and integrated → **Cipher wheel**.
   Education and Activities fold into it as chapters (no more card grid).
3. Code Coach: say how the workflow kept students' personal/confidential information out. **Done already**
   (second highlight in `src/lib/content.ts` and in the live database).
4. Skills + Let's talk used the MacBook again ("macbook everywhere", "redundant") → **Vault**.
5. A cute companion that follows you around the whole site, with genuinely useful jobs → **Bit**, a highly detailed
   glass bot with OLED screen eyes (the "agent" experience).
6. A ferrofluid drop integrated **into the cursor itself**, enhancing the cursor experience (separate from Bit).

The user's overriding rule: **everything must add to the user experience and never hinder it in exchange for
looking cool.** Every effect needs a reason a visitor benefits (affordance, orientation, feedback, speed), must not
add input latency, must not hide content, and must have an off-ramp (touch, reduced motion, no WebGL,
forced colors/high contrast, or a user toggle).

## Standing preferences (from past feedback; do not violate)

- Apple dark product-page look: `#000` canvas, `#1d1d1f` tiles, `#f5f5f7` text, `#86868b` secondary,
  `#2997ff` links/accent, `#0071e3` buttons. Tokens live in `src/app/globals.css` (`@theme`). Display/Text/Mono
  font stacks there too.
- The user dislikes anything that looks "vibecoded" or generated: chip/pill clusters, cards in grids, glow blobs,
  pinging dots, gratuitous gradients, terminal gimmicks that just restate info. Check your output for that look.
- ORYZO rules adopted site-wide: small caps labels for meta (`.caps-label`), dashed hairlines only inside lists
  (`.rule-dash`), never divider lines between sections, one filled button per section, **no CSS box-shadows**,
  one large sentence as the reading voice (`.type-voice`).
- One continuous 3D object per scene, scroll-linked motion that follows you, zoomed close-ups that move between
  parts. Chrome (counters, nav, floating UI) only appears once a cinematic sequence is over.
- **Real 3D everywhere it can run**: phones and reduced motion included. Reduced motion = the same 3D with cuts
  instead of animation. HTML-only versions are only for no-WebGL (or context loss).
- No repetition: each fact has one home. Don't restate content another section owns.
- Copy style: plain, concrete, sentence case, no hype. No em or en dashes in visible copy; date ranges use "to"
  ("Aug 2024 to May 2025"). Name is always "Shanmukh Chavvakula". The phone number never appears.

## Hard constraints

- **Never modify**: `src/proxy.ts` (nonce CSP), `next.config.ts` (security headers), anything under
  `src/app/admin`, `src/app/login`, `src/components/admin`, `src/lib/auth.ts`, `src/lib/env.ts`,
  `src/lib/rate-limit.ts`, `src/lib/supabase`, `src/lib/admin`, `supabase/`. No schema changes.
- Work inside the CSP: script-src is nonce + strict-dynamic (no inline scripts you write by hand; React's own
  are fine), no `'wasm-unsafe-eval'`, `connect-src 'self'` + Supabase only (no `blob:` fetches), `img-src` allows
  `data: blob: https:`, `worker-src 'self' blob:`, `style-src 'unsafe-inline'` (inline styles are fine).
  So: draw textures on `<canvas>` (see `components/security/chip-textures.ts`), no external fonts/HDRs/CDNs,
  never drei `<Environment preset>` (use `<Environment>` with `<Lightformer>` children, as
  `components/closing/ClosingCanvas.tsx` does, or plain lights). No new npm dependencies.
- Dev mode adds `'unsafe-eval'` to the CSP, so **verify in a production build** (`npm run build && npx next start -p <port>`).
- Accessibility: every interactive thing is keyboard reachable with visible focus; 3D canvases are `aria-hidden`
  with the information also in the DOM; `prefers-reduced-motion` handled via `usePrefersReducedMotion()`
  (`src/lib/use-reduced-motion.ts`); WebGL2 detection via `useWebGL2()` (`src/lib/webgl.ts`); context loss
  falls back to HTML (see how `Closing.tsx` / `SecurityChapter.tsx` do `onLost`).
- Performance: `frameloop="demand"` (invalidate on change) or park the loop when off screen (see the
  `armed`/`running` IntersectionObserver pattern in `ClosingStage.tsx` and `SecurityChapter.tsx`), DPR capped
  (≤ 2, lower on phones), `PerformanceMonitor` where useful. Don't run rAF loops when nothing changes.

## Existing patterns to reuse (read these first)

- Sticky 3D stage driven by scroll: `components/SecurityChapter.tsx` + `security/chip-scroll.ts` +
  `security/ChipCanvas.tsx`; `components/closing/ClosingStage.tsx` + `closing-scroll.ts` + `ClosingCanvas.tsx`.
  Track height comes from CSS generated from the scroll module (page height right before hydration), state is a
  ref written by a ScrollTrigger `onUpdate`, the canvas reads it in `useFrame`, `invalidate()` on change.
- Lighting/materials: `components/three/macbook-kit.tsx` (`StageLighting`, rect area lights), `three/shapes.ts`
  (`roundedRect`, `planeFrom`).
- Smooth scroll: Lenis via `components/SmoothScroll.tsx`; in-page anchors glide and focus the target.
  `useLenis()` for programmatic scroll. The guided tour is `components/tour/Tour.tsx` (stops are sections or
  `[data-tour-stop]` markers inside them, with `data-tour-label` / `data-tour-offset`).
- ⌘K palette: `components/site/Spotlight.tsx` (`openSpotlight()`), toasts and clipboard: `components/site/Toast.tsx`
  (`copyText(text, message)`), active section: `components/site/use-active-section.ts`, section list:
  `components/site/sections.ts` (ids `projects`, `experience`, `security`, `skills`, `contact` must keep existing).
- Cursor hints from 3D: `src/lib/cursor-hint.ts` (`setCursorHint({ kind: "interactive", accent? } | null)`). Call it
  when the pointer is over a clickable 3D part (vault doors, ruler marks drawn in 3D) and clear it on leave.
- Headless verification quirks (the desktop pane freezes rAF when hidden): verify with `puppeteer-core` (already a
  dev dependency) driving `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` headless with
  `--enable-unsafe-swiftshader --use-angle=swiftshader` (WebGL works but frames are slow: wait several seconds
  before screenshots), load puppeteer with `await import("<your clone>/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js")`,
  record `securitypolicyviolation` events (must be zero), and console errors (must be zero). Scroll with
  `window.scrollTo` and wait; Lenis is attached. After each `npm run build`, restart your `next start`.

## Feature A: Cipher wheel timeline (`#experience`)

**Idea.** A machined Jefferson-disk cipher (the US Army's M-94 was a 25-disk version) lies horizontally across the
section. Each disk has the alphabet engraved around its rim in a different scrambled order. Reading across the
disks along one row gives a message. As you scroll from chapter to chapter, every disk spins (shortest path,
staggered left to right, settling like a mechanism) until the reading row spells the current chapter's label;
the rows above and below read as ciphertext. It's the existing "decrypt" theme made physical.

**Chapters.** All published experiences except credentials (credentials stay in Security), in `sort_order`:
hackathons, coderschool, oracle, ksu, south-forsyth, cyberpatriot, beta-club today. Work, research, activities and
education all appear; the old Education/Activities card grid is removed. Chapters with a `statement` get the
full treatment (statement, summary, highlights with project links, as today); chapters without one (education,
most activities) are shorter: dates, role, organization, summary. Use a small caps kind label
(Work, Hackathons/Activity, Education) rather than any chip.

**Disk label rule** (deterministic from data, ≤ the disk count, say 14 disks; pick the count so the longest
current label fits and letters stay legible): education → organization with trailing "University", "College",
"High School", "School" removed ("Kennesaw State", "South Forsyth"); activity with a statement → role
("Hackathons"); otherwise organization ("TheCoderSchool", "Oracle", "CyberPatriot", "BETA Club"); if still too
long, fall back to role, then truncate at a word boundary. Uppercase, centered, padded with blank faces. The
alphabet per disk: A–Z plus a blank face (and any other glyph a label needs).

**Time ruler.** Under the cylinder: a ruler spanning the earliest to latest year in the data, with every chapter's
span as a faint bar in lanes (so overlaps are visible: Oracle overlaps CyberPatriot and high school) and the
active chapter's bar bright, its dates labelled. Parse periods robustly: "Apr 2026 to Sep 2026", "Dec 2025 to
present" (present = today), "2023 to 2025", "Expected Dec 2027" and "Class of 2025" (end point only: draw a
marker, not an invented span; "Expected" is a hollow/dashed future marker). The ruler marks are real buttons
(DOM, not only 3D) that jump to that chapter, which makes the ruler a chapter index. This must be genuinely
readable and useful, not decoration.

**Layout.** Text stays in normal document flow (readable, selectable, no fixed-height overflow). Wide (≥1024px):
two columns, chapter text on the left, the cylinder and ruler in a sticky right column vertically centred.
Phones/tablets: a sticky top band holding the cylinder and a compact ruler, chapters scroll beneath it (the band
masks text that slides under it). The active chapter is whichever crosses a reading line (see
`experience/Signal.tsx` for the reading-line approach you are replacing). Each chapter is a tour stop.
Keep the dates "decrypting" from noise the first time a chapter activates if it stays tasteful; keep or drop the
statement's word-by-word brightening based on how it reads next to the wheel.

**3D detail bar** (the user loved the chip's detail): brushed aluminium disks (radial brushing on the faces),
letters engraved into the rim (darker recess plus bump/normal), thin darker separator washers between disks, an
axle with knurled end nuts, a polished reading guide rail along the reading row with a fine `#2997ff` index line,
soft studio lighting, a contact shadow. On activation the reading row's engraving catches light subtly (no glow
blob). Subtle pointer parallax on fine pointers. Reduced motion: disks cut to the target. No WebGL: an HTML row of
engraved-looking letter tiles plus the same ruler.

**Files.** Owns `src/components/Experience.tsx` (keep its export and props) and new files under
`src/components/experience/` (e.g. `CipherCanvas.tsx`, `cipher-scroll.ts`, `cipher-textures.ts`, `periods.ts`).
Remove `Signal.tsx`/`Odometer.tsx` and their CSS if unused. CSS goes in `src/app/globals.css` in one clearly
delimited block (`/* Cipher timeline */ … /* end Cipher timeline */`); delete the old `.signal-*`/`.odometer`
rules you no longer use.

## Feature B: Vault (`#skills` then `#contact`)

**Idea.** One sticky stage replaces the MacBook closing scene. First, a wall of brushed steel safe-deposit box
doors: one column per skill group with an engraved group plate on top, one door per skill with the skill
engraved on it, number plates and keyholes, hinges, fine machining. Below/beside the wall, the project "keys":
each published project numbered (01 Silent Consensus …) in the projects stage's order, plus the roles that used
skills (Code Coach, Oracle) if their text names them. Choosing a project (hover/focus, tap on touch) swings open
the doors of every skill it used (25–35°, interior lit softly, the project's accent from
`stage/stage-config.ts` on a tag inside). Choosing a door opens it fully and shows, inside and in an aria-live
caption, which projects/roles used it. Skills nobody used in a listed project stay closed but readable (honest).
The skill→project evidence comes from `src/lib/skill-proof.ts` (`skillRows`), extended to roles if needed.

Then, scrolling on, the camera moves along the vault to a big round vault door: bolt work, spoked handwheel,
hinge, a combination dial, fine engineering detail. Scroll turns the handwheel, the bolts retract, the door swings
open, and the contact appears in the opened doorway (HTML over the canvas): "Let's talk." headline, the
availability sentence in the reading voice with location and local time, the email on its underline with Copy,
and the actions (one filled "Email me" button, others outlined). Reuse `closing/ContactParts.tsx`.
`#contact` (anchor jumps, the tour, ⌘K) must land with the door fully open.

**UX bar.** The wall must be scannable without interacting: door labels are large enough to read at a glance.
Interaction must be obvious (the cursor reacts via `setCursorHint`; a one-line caps hint like "Pick a project to
open what it used" is fine). Keyboard: real focusable buttons for projects and skills (they can be visually
hidden and drive the 3D, but focus must be visible somewhere, e.g. the door's outline/caption), Escape clears.
Touch: tap to select, tap elsewhere to clear. Phones: the wall reads in beats (two columns, then two) or pans;
the vault door scene still works. Reduced motion: cuts. No WebGL: a typographic version (groups, skills,
projects with cross-highlighting) and the contact block.

**Files.** Owns `src/components/Closing.tsx` (keep export and props, or change them and update `page.tsx`) and
new files under `src/components/vault/`. Remove `closing/ClosingStage.tsx`, `ClosingCanvas.tsx`,
`closing-scroll.ts`, `SkillsSheet.tsx` and their CSS (`.skill`, `.skill-refs`, `.project-ref`…) if unused; keep
`ContactParts.tsx`. CSS in one delimited block in `globals.css` (`/* Vault */ … /* end Vault */`).

## Feature C: Bit, the glass companion (agent experience, whole site)

**Look: ultra detailed, not primitive shapes.** A palm-sized bot: a smoked black glass shell (physical
transmission/clearcoat, internal reflections) over a visible machined aluminium frame with a fine chamfer and a
parting seam; a curved OLED face behind the glass with a visible pixel grid; a small multi-element camera lens
above the face (iPhone-like, with layered reflections); side "ear" modules with knurled rims; a tiny status LED;
small screws; antenna nubs; a soft contact shadow. Build it from lathe/extrude geometry, bevels and canvas-drawn
normal/roughness maps, not spheres and boxes. It must read as a premium object at ~100px.

**Face.** Eyes drawn on the OLED (canvas texture or shader with the pixel grid): they follow the cursor (or, on
touch, look toward the content being read), blink at natural intervals, and emote: happy arcs (a project
opened, the tour finished), curious tilt (hovering something new), focused (while working on a request),
sleepy lines and a dimmed screen after ~30 s idle (wakes on input), surprised circles (fast scroll), and small
glyphs for status (✓ when a check passes, an arrow while guiding). The whole bot tilts slightly toward the cursor
and floats gently (cuts under reduced motion).

**Where it lives.** Fixed bottom-right (desktop ~96px, phones ~64px, respecting safe areas), above content,
never covering text it can avoid. On the homepage it arrives once the hero MacBook sequence is over (the moment
the old header used to appear); on project pages, shortly after load. It can be tucked away (minimised to a
small edge tab) and that choice persists (`localStorage`, wrapped in try/catch).

**Jobs (all must be genuinely useful):**
1. **Wayfinding** (replaces the removed header): shows where you are ("Experience · 2 of 5" / on a project page,
   the project); the panel lists sections to jump to (gliding via Lenis, focus moves like `AnchorScroll`), plus
   Search (⌘K → `openSpotlight()`), Resume, Copy email, Take the tour (homepage). On project pages: back to all
   projects, next project, and the same tools.
2. **One tip per section, once**: a short line the first time you reach a section, explaining how to use it
   (e.g. "The ruler under the wheel jumps between chapters." / "Pick a project to open the doors it used.").
   Auto-hides after a few seconds, never repeats (remembered), and there's a "Tips off" toggle. Never a tip that
   merely restates content.
3. **30-second summary** ("In a hurry?"): availability, location, the strongest projects (one line each, linked),
   current role, and the resume/email actions. Composed from data, not hardcoded.
4. **Match a job post**: paste a job description; Bit extracts the technologies/skills it mentions, matches them
   against skills, project stacks and role text, and lists each requirement as matched (with where it was used:
   project or role, linked) or not listed (honest, no spin). Runs entirely in the browser; say "nothing is sent".
   Handle synonyms sensibly (JS/JavaScript, Postgres/PostgreSQL, Next/Next.js, GCP, AWS…).
5. **Check this site's security**: fetches the current page's own response headers (same-origin `fetch`, HEAD or
   GET, `cache: "no-store"`) and explains each in one plain line: CSP with a per-request nonce and
   strict-dynamic, object-src none, frame-ancestors none, base-uri; HSTS; X-Content-Type-Options; Referrer-Policy;
   Permissions-Policy; COOP; plus the number of CSP violations seen this session (`securitypolicyviolation`).
   Shows ✓/✗ honestly from the real headers.
6. **Tour guide**: when the tour runs, Bit narrates each stop in its bubble (the tour's own pill can be replaced
   by Bit's narration with a Stop control; keep the tour's behaviour of handing control back on any input).
7. **Cursor toggle**: a "Classic cursor" switch that turns the ferrofluid cursor off (dispatch/store the setting;
   the cursor builder listens to `localStorage` key `cursor:classic` = "1" and a `cursor-classic` window event).

**Interaction details.** Bit is a `<button aria-label="Open Bit, site assistant">` (keyboard shortcut: `.`, not
while typing in a field). The panel is a non-modal dialog anchored to Bit: Escape closes and returns focus;
Tab stays sensible; it never traps scroll (use `data-lenis-prevent` on scrollable areas). Bubbles use an
aria-live polite region. Panel styling: Apple glass (`bg-glass` + backdrop blur), no box-shadows, no chip
clusters: lists and plain text buttons. No sound. No WebGL: a crisp SVG version of Bit with the same face states
and every job still works.

**Files.** Owns `src/components/companion/**` (`Companion.tsx` is already mounted on the homepage and project
pages with `data: CompanionData` from `src/lib/companion-data.ts`; you may extend the type/builder),
`src/components/tour/Tour.tsx` (narration hook), and may add small exports to `site/Spotlight.tsx` /
`site/Toast.tsx`. CSS in one delimited block in `globals.css` (`/* Bit */ … /* end Bit */`).

## Feature D: Ferrofluid cursor (cursor experience, whole site)

**Idea.** The pointer becomes a bead of black ferrofluid: liquid-metal look with studio reflections and a fine
rim, little spikes standing on its surface like real ferrofluid in a magnetic field. It enhances the cursor:

- **Zero added latency for aiming.** The exact hotspot is drawn by the OS: hide the system arrow only by setting a
  tiny crisp dot as a CSS cursor image (`cursor: url("data:image/svg+xml,…") x y, auto`; `img-src` allows
  `data:`), so aiming is as precise and immediate as the native cursor. The WebGL bead surrounds the dot and
  follows on a tight spring (it should feel attached, never laggy; ≤ ~50 ms settle).
- **Affordance:** over anything clickable (links, buttons, `[role=button]`, `label`, `summary`, `[data-cursor="interactive"]`,
  or a `setCursorHint` from 3D) the bead's spikes reach toward the target like a magnet and the bead swells
  slightly; `data-cursor-accent` (or the hint's accent) tints the reflections. The visitor sees what's
  clickable before precise aiming. Do not move the real pointer or change hit areas.
- **Feedback:** stretches with velocity (teardrop), compresses on press, a small ripple on click.
- **Text fields:** over inputs/textareas/contenteditable the native I-beam returns and the bead shrinks away.
- **Never in the way:** pointer leaves the window → hide; touch/coarse pointers, `forced-colors: active`,
  `prefers-contrast: more`, no WebGL2, or the "Classic cursor" setting (Bit's toggle: `localStorage`
  `cursor:classic` = "1", and a `cursor-classic` window event) → native cursor, nothing rendered.
  Reduced motion → the bead snaps to the pointer with no trailing or splash, spikes change without animation.
- **Cheap:** a small transparent canvas (e.g. ~220 CSS px square, DPR ≤ 2) moved with `transform`, rendering a
  raymarched SDF (or equivalent) only while something is changing; idle = no frames after it settles (or a very
  slow breathing at a few fps at most). Re-evaluate the element under the pointer on scroll (content moves under
  a still pointer; Lenis is smooth), not just on pointermove. Not on admin/login pages (it's only mounted on the
  homepage and project pages).

**Files.** Owns `src/components/cursor/**` (`FluidCursor.tsx` is already mounted on the homepage and project pages)
and reads `src/lib/cursor-hint.ts`. CSS (the cursor-image rules) in one delimited block in `globals.css`
(`/* Ferrofluid cursor */ … /* end Ferrofluid cursor */`). You may add `data-cursor-accent` attributes to
project links in other components only if trivial; prefer leaving other files alone.

## Process for each builder

- Work **only in your own clone directory** (given in your task). Never edit
  `/Users/shanmukh/Downloads/Projects/Other/portfolio` directly, never touch port 3001 (the user's own server)
  or other builders' ports.
- `npx tsc --noEmit` and `npx eslint <your files>` must pass. `npm run build` must pass. Then `npx next start -p
  <your port>` (background) and verify with headless Chrome at 1440×900 and 390×844 (and reduced motion via
  `page.emulateMediaFeatures`): screenshots at the key scroll positions/states, zero CSP violations, zero console
  errors. Look at your screenshots critically, as the user would, and iterate until it is genuinely beautiful
  and clearly useful; check for the "generated" look. Save screenshots to `<clone>/.verify/`.
- Finish with a report: what you built, every file created/changed/deleted, how each UX requirement is met,
  screenshots taken (paths), and anything unfinished or uncertain. Do not claim something works unless you saw it.
