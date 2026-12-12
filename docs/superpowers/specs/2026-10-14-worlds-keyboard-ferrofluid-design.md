# Five worlds, the keyboard, the ferrofluid hero and the drop loader: design

Approved on 2026-10-14 in chat (the user picked every recommended option): Projects as **five worlds**, Skills as
**the keyboard**, the hero background as a **ferrofluid pool**, the loader as **the drop**. Also asked: remove
**Verify it yourself**; keep the USB-C cable plugging into Let's talk.

## Why

- The X-ray was "good in theory but practically repetitive": the same rails and scan for every project, and the
  same "details on the left, model on the right" split as everything before it. The user wants each project to be
  one composition across the whole screen, unique to that project.
- The circuit board's traces were hard to follow, the parts didn't look detailed, and it used the same split.
- Verify it yourself "doesn't add to the experience".
- The hero's gradient should become something interactive and intuitive; a loader should play on every refresh.

## Constraints (unchanged)

- `src/proxy.ts`, `next.config.ts`, the MFA admin panel and the Supabase content model stay byte-for-byte unchanged.
  Per-project scene data lives in code (like `stage-config.ts` and the exhibits), not in the database.
- 3D inside the CSP: textures drawn on canvases or loaded from `/public`, procedural lighting (drei `Environment`
  with `Lightformer`s only), no CDN fetches, no `wasm-unsafe-eval`, no `blob:` in connect-src.
- Every scene: warm first frame on mount, `resize={{ scroll: false, debounce: 0 }}`, invalidate when it comes on
  screen, render only while on screen, `PerformanceMonitor` dpr.
- Off-ramps: touch (taps, no hover), reduced motion (same scenes, every change a cut), no WebGL 2 (HTML versions),
  no script (static sections, never a stuck overlay), forced colours / more contrast.
- Facts come from the content (`content.ts`), the case-study exhibits and the X-ray's sourced lines. Illustrative
  screens (chat lines, bill lines, the boarding pass) use the projects' own demo material, never invented numbers.
- ORYZO rules: small caps for meta, dashed hairlines only inside lists, one filled button per section, no CSS
  shadows, one large sentence as the reading voice. Apple-dark palette on the graphite page.
- Work inline (no subagents). Verify on :3002 from an APFS clone; the user's :3001 server stays up.

## 1. Loader: the drop (`components/site/IntroDrop.tsx`, `intro-drop.ts`)

- Every full page load of the public site (mounted once in `SiteShell`; client navigations don't replay it).
- Server-rendered overlay in the page colour with a CSS drop, so it covers the page from the first paint. Hidden
  without script (`<noscript>` style) and by a CSS failsafe at 6 s; once hydrated, script owns it.
- A drop of the cursor's ferrofluid (the same shader, larger) sits just above centre; a small tabular percentage
  under it shows real progress: hydration, fonts, the hero pool's first frame (homepage), the window load event.
  As progress rises the field builds (spikes grow). Shown at least 1.1 s, at most 3.2 s after navigation start.
- Done: the spikes settle, the drop falls (stretching into a teardrop) onto the hero pool as the overlay fades;
  at impact the pool ripples from that point (`intro:impact` event) and the hero text rises in. With a mouse the
  cursor's bead then grows in at the pointer (`intro:done`). Refreshed mid-page: the drop fades where it is.
- Click, tap or any key skips. Scroll is held while it shows. Reduced motion: no fall, a 200 ms cross-fade.
  No WebGL 2: the CSS drop does the same fall.

## 2. Hero: the ferrofluid pool (`components/hero/PoolCanvas.tsx`, `pool-shader.ts`)

- The lower part of the hero is a glossy black ferrofluid surface seen at a low angle, receding to a soft
  horizon; the name, copy and buttons sit above it, untouched. The surface reflects the same procedural studio
  as the cursor bead (key softbox upper right, strip lights) and, blurred and broken by the liquid, the name.
- The pointer is a magnet: its ray meets the surface (or the horizon, when the pointer is over the text) and
  Rosensweig spikes rise there in a hexagonal pattern, following it with a little lag; a click sends a ripple.
  Touch: the finger is the magnet while down; a tap ripples. Idle, the surface swells very slightly.
- Geometry: a dense plane displaced in the vertex shader (spikes, ripples, swell), normals per pixel from the
  same height function. Fades into the page at the horizon and toward the hero's bottom edge.
- Reduced motion: no swell or ripples; spikes still follow the pointer, without the lag. No WebGL 2: the
  existing studio gradient. The canvas renders only while the hero is on screen.

## 3. Projects: five worlds (`components/worlds/`)

One sticky stage, one canvas. Each project is a chapter with its own world, built from what the project does; the
world assembles from the graphite, plays three beats as you scroll, and clears before the next one arrives (so the
camera cuts between worlds while the screen is empty). DOM in two layers around the canvas:

- under the canvas: the project's title set very large, placed per world, so the 3D overlaps it;
- over the canvas: the shared chrome in fixed places (`Projects 02 / 05` and the context/award top left; Learn
  more + the outside link bottom left; the capsule of project dots bottom centre) and, per world, the tagline,
  one beat caption that changes with the beats (from the project's steps), and one stat.

Beats per chapter: in 0–0.12, beat 1 to 0.40, beat 2 to 0.66, beat 3 to 0.88, out to 1. Chapter = 1.5 viewport
heights. The capsule jumps to a chapter's settled start. Phones get their own compositions (title top, scene
middle, text bottom). Projects without a world (added later in /admin) get a generic glass pane with their capture.

1. **Silent Consensus — the chat** (violet `#5B3DF5`). Glossy 3D message bubbles. Beat 1: a group chat stacks
   up (members shown as P1–P4, as Hush's prompts see them). Beat 2: Hush (violet) says it will ask privately and
   the thread splits into four private lanes across the screen, each with Hush's question (budget, food, timing,
   getting around) and a frosted, locked answer ("Under $15, please", "I don't drink" from Hush's demo). Beat 3:
   the lanes fold back and one plan card posts to the group: "Picnic and food truck night · 4 of 4 are in".
2. **Alivio — the bill** (teal `#14C8A8`). A long itemized statement on paper feeds up through a teal scan line
   that runs the full width of the screen. Beat 1: the bill arrives. Beat 2: each line is checked against the
   Medicare rate as it crosses the line; the real overcharges from the team's deck are struck in red with their
   rate beside (ER visit level 5 $2,850 vs $600; cardiac catheterization $8,200 vs $700; coronary PCI $12,000 vs
   $800). Beat 3: the dispute script card prints, EN / ES.
3. **SpatialSurge — the panels** (steel `#AAB8C8`). The camera stands inside the headset's space. Beat 1: the
   Home panel floats in front of the title. Beat 2: four panels (the real captures) unfold around you in an arc.
   Beat 3: the coach panel listens and answers (a voice ring: Scribe listens, Gemini answers, ElevenLabs speaks).
   The pointer looks around a little (head look).
4. **This portfolio — the page inside itself** (blue `#2997FF`). A browser window showing this site; scrolling
   dives into its screen, which holds the window again, three levels deep. Each level is one layer that checks
   the authenticator code: the proxy (a fresh CSP nonce per request, shown masked), server actions (aal2 + Zod),
   Postgres (row level security). Each gate lights as you pass it; the innermost page is this one again.
5. **SaathiFly — the route** (orange `#E8630A`, with the project's own amber/paper tokens). A dotted world map
   tilted across the screen; ATL and HYD light, a route arc rises between them. Beat 1: a traveler's route and a
   companion's trip appear. Beat 2: they match on the same route and the line turns amber (the app's own rule).
   Beat 3: the flight runs the arc; a boarding pass in SaathiFly's paper and mono type carries ATL → HYD,
   12 OCT 2026 · AI 126 (the mockup's sample), and the match state.

Fallbacks: no WebGL 2 keeps `FlatProjects`; no script unfolds the stage into static chapters.

## 4. Skills: the keyboard (`components/keyboard/`)

- One detailed custom mechanical keyboard spans the stage (machined aluminium case with a chamfer and a front
  lip, a plate, sculpted keycaps with dished tops and doubleshot legends, a USB-C port at the back with a braided
  cable). The heading "Skills" sits above it; one caption line below it. No side column.
- Top row: the projects as keycaps in their own colours (01–05), then the roles (06–07), and an Esc key that
  clears. Rows below: one row per skill group, each led by a modifier-style key with the group's name, then
  one keycap per skill, widths filling the row by label length.
- Press (click, tap, Enter/Space, or the number keys 1–7 while the section is on screen) a project: its key
  stays down and the keys of every skill it used press down in a quick ripple from left to right, lit from
  underneath in the project's colour. Press a skill: it goes down lit white and the projects and roles that used
  it light. Hover previews; a second press, Esc, or a tap elsewhere releases.
- Real DOM buttons are laid over each keycap (projected rects), so keyboard focus, screen readers and taps drive
  the 3D; focus rings follow the caps. Phones: the keyboard reflows into a tall macro-pad layout (three keys per
  row, group names engraved between groups) so every legend stays readable.
- Beats: arrive (the camera settles over the keyboard and the backlight sweeps on once), play, travel (the camera
  follows the cable off the back of the keyboard across the desk to a small aluminium dock), connect (the plug
  slides into the dock's USB-C port and seats, its light comes on, the camera pushes in, "Let's talk." arrives
  — the part the user liked, kept as it was), rest.
- The board's evidence model, selection and flat fallback move here, renamed for the keyboard (skills and
  sources). No WebGL 2: the flat lists and contact as before.

## 5. Removed

- Verify it yourself (`security/HeaderCheck.tsx`, `security/header-check.ts`, the `.report` styles, the pass/fail
  tokens). The Security chapter otherwise stays.
- The X-ray (`components/xray/`) and the board (`components/board/`, after moving what the keyboard reuses), and
  their CSS. Snapshot first: `../portfolio-snapshots/2026-10-14-before-worlds-keyboard.tar.gz`.

## Calls made without asking (for the user to check)

- The loader plays on every full load of every public page, not on client navigations.
- Chat bubbles, bill lines and the boarding pass reuse each project's own demo material; nothing new is claimed.
- SaathiFly's map dots are generated once from Natural Earth's public-domain 110 m land outlines and shipped as
  a small file under `/public` (no runtime fetch).
- The keyboard listens to the number keys 1–7 and Esc only while the Skills stage is on screen and no text field
  has focus.
- The dock the cable plugs into is a small aluminium block, so the MacBook doesn't come back.
