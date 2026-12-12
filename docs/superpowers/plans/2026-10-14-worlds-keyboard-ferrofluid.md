# Five worlds, keyboard, ferrofluid hero, drop loader: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task
> (the user wants all work inline: no subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the X-ray projects, the circuit-board skills, Verify it yourself and the hero gradient with the
approved designs, and add the drop loader.

**Architecture:** Each part follows the site's stage pattern: a sticky DOM stage drives pure scroll functions
(`*-scroll.ts`), one R3F canvas per section reads the shared state every frame, real DOM carries text, links and
buttons (laid over 3D where needed). The hero pool and the loader drop share the cursor's ferrofluid look.

**Tech Stack:** Next.js 16, React 19, React Three Fiber 9 + drei 10, three 0.186, GSAP ScrollTrigger + Lenis,
Tailwind 4. Tests: `node --import tsx --test` for pure modules; headless Chrome (puppeteer-core) for the rest.

**Spec:** `docs/superpowers/specs/2026-10-14-worlds-keyboard-ferrofluid-design.md`

## Global Constraints

- `src/proxy.ts` (sha1 efca37d2…) and `next.config.ts` (sha1 f1001520…) byte-identical; admin and Supabase model untouched.
- No CDN fetches at runtime; `Environment` only with `Lightformer`s; images from `/public` via `loadImage`.
- Every canvas: `resize={{ scroll: false, debounce: 0 }}`, `frameloop={running || !warm ? "demand" : "never"}`,
  warm first frame, `webglcontextlost` → fallback, `PerformanceMonitor`.
- Off-ramps: touch, `usePrefersReducedMotion()` (cuts), `useWebGL2() === false` (HTML), no script (static), forced colours.
- Copy: facts only from `content.ts`, the exhibits and `xray-config.ts` lines; small caps for meta; one filled button per section.
- No git: no commits. Snapshot exists at `../portfolio-snapshots/2026-10-14-before-worlds-keyboard.tar.gz`.
- Verify in an APFS clone on :3002 (`npm run build && npm start -- -p 3002`); never touch the user's :3001 server.

## Review Focus

1. Refresh while scrolled mid-page: the loader must not drop onto an off-screen hero, and scroll must unlock.
2. Script slow or broken: the loader overlay must disappear (CSS failsafe at 6 s); no-JS sees every project and skill.
3. Resize or rotate mid-stage: world cameras, keycap button rects and text positions re-fit without a reload.
4. Tab through the stages: focusing a hidden chapter's link or an off-screen keycap scrolls it into view; focus rings show.
5. Number keys / Esc reach the keyboard only while the Skills stage is on screen and nothing editable has focus.

Each line has a probe in Task 9.

---

### Task 1: Remove Verify it yourself

**Files:** Modify `src/components/SecurityChapter.tsx` (import line 13, usages at 110 and 305), `src/app/globals.css`
(`.report*` block, `--color-pass`, `--color-fail`). Delete `src/components/security/HeaderCheck.tsx`, `header-check.ts`.

- [ ] Remove the import and both `<HeaderCheck />`; delete the two files and the CSS.
- [ ] Run `grep -rn "HeaderCheck\|header-check\|report-\|color-pass\|color-fail" src` → no hits (the xray CSS line goes in Task 8).
- [ ] Run `npx tsc --noEmit` → clean.

### Task 2: Pure modules and their tests

**Files:** Create `src/components/worlds/worlds-scroll.ts` (+ `.test.ts`), `src/components/keyboard/model.ts`
(moved from `board/evidence.ts`, + `.test.ts`), `keyboard/selection.ts` (moved), `keyboard/layout.ts` (+ `.test.ts`),
`keyboard/keyboard-scroll.ts` (from `board-scroll.ts`), `src/components/site/intro-progress.ts` (+ `.test.ts`).
Modify `package.json` scripts: `"test": "node --import tsx --test $(find src -name '*.test.ts')"`.

**Interfaces (produced):**
- `worlds-scroll.ts`: `CHAPTER = 1.5`, `EXIT = 0.5`, `BEATS = { inEnd: 0.12, b1: 0.4, b2: 0.66, outFrom: 0.88 }`;
  `worldsTrackFactor(count) = 1 + count * CHAPTER + EXIT`; `chapterStart(i) = (i + 0.14) * CHAPTER`;
  `readWorldsScroll(trackTop, viewport, count): { arrive, u, active, within, exit }` (as `readXrayScroll`);
  `phaseOf(t, still, first): { enter, leave, beat: 0|1|2|3, beatT }` (first chapter: entered by `arrive`, never beat 0);
  `presenceOf(r, i, count, still): number` (text opacity 0–1, zero at every boundary).
- `model.ts`: `Source { index, number, kind: "project"|"role", id, title, detail, accent, href }`,
  `Skill { index, id, name, main, sub, group, row, sources: number[] }`, `KeyboardModel { groups, skills, sources }`,
  `buildKeyboard(rows, projects, roles?)`, `skillSentence`, `sourceSentence`, `sourceName`, `listOf`.
- `selection.ts`: `useKeyboardSelection(model)` → `{ focus, pinned, setHover, toggle, reset, sourceMark, skillMark, isPinned }`
  with `Pick = { kind: "source"; source } | { kind: "skill"; skill } | null`.
- `layout.ts`: `Cap { id, kind: "esc"|"source"|"group"|"skill", ref, row, x, z, w, d, label, sub?, color }`,
  `keyboardLayout(model, "wide"|"tall"): { caps, width, depth, port: { x, z }, engraves }` (units: 1u = 1).
- `keyboard-scroll.ts`: `readKeyboardScroll`, `keyboardTrackFactor(layout)`, `contactAt(layout)`, `travelOf`,
  `connectOf` (same shape as the board's), `arriveOf(r, still)`.
- `intro-progress.ts`: `introProgress({ hydrated, fonts, hero, loaded })` (hero `null` = page has none);
  `introEnds(elapsedMs, progress)`: true when progress ≥ 1 and elapsed ≥ 1100, or elapsed ≥ 3200.

- [ ] Write tests: `readWorldsScroll` at top/mid/exit; `phaseOf` beat boundaries (0.11→0, 0.13→1, 0.41→2,
  0.67→3, 0.9 leave>0) and `still` cuts; `presenceOf` is 0 at `u = i` boundaries and 1 mid-chapter;
  `buildKeyboard` keeps every skill and source (5 projects, roles only when they name a skill); every row of
  `keyboardLayout(model, "wide")` has the same width ±0.001 and caps never overlap; tall rows hold ≤ 3 caps;
  `introProgress` weights sum to 1 and `introEnds(900, 1) === false`, `introEnds(1200, 1) === true`, `introEnds(3300, 0.2) === true`.
- [ ] Run `npm test` → fails (modules missing).
- [ ] Implement the modules (move the board files with the renames; keep their logic).
- [ ] Run `npm test` → all pass.

### Task 3: Verification harness (scratchpad, not product code)

- [ ] `cp -cR` the project to `<scratchpad>/verify/portfolio`, a `sync.sh` that rsyncs `src/ public/ docs/` and
  runs `npm run build`, and restarts `npm start -- -p 3002`.
- [ ] Probes (puppeteer-core, real GPU): `worlds-shots.mjs` (chapter i at t), `keys-shots.mjs` (beats + picks),
  `hero-shots.mjs` (pool with a pointer path + click), `intro-probe.mjs` (timings, events, scroll lock), each
  logging console errors and `securitypolicyviolation` events.

### Task 4: The keyboard (Skills + Let's talk)

**Files:** Create `keyboard/KeyboardCanvas.tsx`, `keyboard/KeyboardStage.tsx`, `keyboard/KeyboardFlat.tsx` (from
`BoardFlat`), `keyboard/keycap.ts` (sculpted cap geometry + legend textures). Modify `src/components/Closing.tsx`,
`src/app/(site)/page.tsx` (props renamed to the keyboard's), `globals.css` (`.kb-*` replaces `.board-*`).

**Interfaces:** consumes Task 2; `KeyboardCanvas` props `{ model, layout, state, still, running, onLayout(rects: Float32Array),
onReady, onInvalidate, onLost }` with `state.current = { scroll, pointer, focus, press: Float32Array, slot }`.

- [ ] Case, plate, sculpted caps (dish, top-left legends, source caps in project colours), underglow per cap,
  the port + braided cable + dock (the board's `Port` logic: plug, LED, camera push), contact shadows.
- [ ] Stage: heading, caption, one DOM button per cap over its projected rect, number keys 1–7 + Esc while on
  screen, focus brings the stage into view, contact section as before.
- [ ] Probe: picks light the right caps (focus `01` → 5 skills down; React and Next.js → sources 01, 04 + roles),
  contact opacity 1 at `contactAt`, no console errors; screenshots wide + phone.

### Task 5: The worlds stage and the generic world

**Files:** Create `worlds/WorldsStage.tsx`, `worlds/WorldsCanvas.tsx`, `worlds/worlds-config.ts` (slug → kind,
captions, stat), `worlds/kit.ts` (text-on-canvas, rounded shapes, damping helpers), `worlds/scenes/Pane.tsx`.
Modify `page.tsx` (`XrayProjects` → `WorldsProjects`), `globals.css` (`.world-*`).

**Interfaces:** `WorldProps { item: WorldItem; index: number; state: RefObject<WorldsState>; layout; still }`;
a world owns the camera while `state.current.scroll.active === index` (useFrame priority -2) and hides itself
(`group.visible = false`) when its phase is fully out. `WorldItem { slug, title, accent, kind, screens, facts }`.

- [ ] DOM: under layer (giant title per world class), canvas, over layer (chrome, tagline, caption by beat, stat,
  CTA row), capsule; noscript CSS unfolds chapters.
- [ ] Canvas mounts active ±1 worlds, precompiles the next, cuts the camera at boundaries.
- [ ] Probe: each chapter's text presence 1 at `chapterStart(i)`, capsule jumps, no errors.

### Task 6: The five worlds

**Files:** Create `worlds/scenes/Chat.tsx`, `Bill.tsx`, `Panels.tsx`, `Mirror.tsx`, `Route.tsx`;
`scripts/make-land-dots.mjs` → `public/worlds/land-dots.bin` (from Natural Earth 110 m land, downloaded into its own
empty folder, never executed). Copy and numbers exactly as in the spec's section 3.

- [ ] One world at a time, each checked with `worlds-shots.mjs` at t = 0.06, 0.25, 0.53, 0.77, 0.94 (wide and
  phone) before the next, and its reduced-motion cuts.

### Task 7: Hero pool and the drop loader

**Files:** Create `hero/PoolCanvas.tsx`, `hero/pool-shader.ts`, `site/IntroDrop.tsx`, `site/drop-renderer.ts`
(the bead shader in a small canvas), `lib/intro.ts` (`introDone()`, `onIntroDone(fn)`, events `intro:impact`
{ x, y }, `intro:done`, `hero:ready`). Modify `Hero.tsx`, `SiteShell.tsx`, `cursor/FluidCursor.tsx` (grow in on
`intro:done`), `globals.css` (`.intro`, failsafe keyframes, hero layout).

- [ ] Pool: displaced plane + studio reflection + name reflection; magnet from pointer/touch; ripples; idle swell.
- [ ] Loader: progress from `introProgress`, `introEnds`; fall → `intro:impact` → pool ripple → `intro:done`;
  skip on click/key; scroll held; reduced motion cross-fade; failsafe; no-WebGL CSS drop.
- [ ] Probe: overlay gone by 3.4 s, never before 1.1 s; scroll unlocked; a refresh at scrollY 3000 ends without a
  fall; `?no-webgl` and reduced motion paths.

### Task 8: Cleanup and docs

- [ ] Delete `components/xray/`, `components/board/`, their CSS; grep for leftovers; update `DESIGN.md`/`README.md`
  sections that describe the X-ray, the board or Verify it yourself.

### Task 9: Whole-site verification

- [ ] `npm test`, `npm run lint` (0 errors), `npx tsc --noEmit`, `npm run build`.
- [ ] Review Focus probes 1–5; CSP: zero `securitypolicyviolation`; `shasum src/proxy.ts next.config.ts` unchanged.
- [ ] Screenshots of every new part (wide 1440×900, phone 390×844), looked at critically for jank, then fixed.
