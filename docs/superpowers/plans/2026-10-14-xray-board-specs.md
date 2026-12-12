# X-ray projects, the board, Verify it yourself, Tech Specs: implementation plan

> Executed natively in one session (the user asked for no subagents). The repo has no test runner and isn't under
> git: each task is verified with `npx tsc --noEmit`, `npm run lint`, a production build in an APFS clone served on
> :3002, and headless Chrome checks (scratchpad scripts). The user's own server on :3001 is never touched.

**Goal:** build the four approved directions (spec: `docs/superpowers/specs/2026-10-14-xray-board-specs-design.md`).

**Architecture:** two new sticky 3D stages (`components/xray/`, `components/board/`) that follow the existing stage
pattern (pure scroll functions shared by DOM and canvas, a memoised R3F canvas fed by a state ref, DOM overlays for
text and controls), one client component in the Security chapter, and one server-rendered page.

**Tech stack:** Next.js 16, React 19, React Three Fiber 9, drei 10, three 0.186, GSAP ScrollTrigger, Lenis, Tailwind 4.

## Global constraints

- Security files byte-identical: `src/proxy.ts`, `next.config.ts` (cmp against the 2026-10-14 snapshot).
- No new dependencies. Images only from `/public`; textures drawn on canvases.
- Canvases: `frameloop={running || !warm ? "demand" : "never"}`, `resize={{ scroll: false, debounce: 0 }}`,
  `invalidate()` when `running` turns true.
- Reduced motion: same scenes, cuts. No WebGL 2: flat fallbacks. No script: static layout via `<noscript>` CSS.

## Review focus

- A project or skill added in /admin with no config entry: the stages must still render (generic capture/X-ray,
  generic part), never crash.
- Fast nav jumps into a stage: first frame already drawn (warm on mount), text in sync with the scene.
- Phones: text never overlaps the pane or the board; every part button is tappable (≥ 44 px where possible).
- Keyboard: Tab through key list and part buttons scrolls the right beat in; focus is always visible.
- The header check on a server without some headers (dev mode, other hosts): reports fail/info honestly, no throw.

---

### Task 1: Verify it yourself

**Files:** create `src/components/security/header-check.ts` (from the 2026-10-13 snapshot's
`companion/security-check.ts`, neutral voice), `src/components/security/HeaderCheck.tsx`; modify
`src/components/SecurityChapter.tsx` (both the chip stage and `FlatSecurity` render `<HeaderCheck />` after their
content), `src/app/globals.css` (`.report-*`).

**Interfaces:** `checkSecurity(): Promise<Report>`; `type Report = { checks: Check[]; status: number; path: string; csp: string }`;
`type Check = { id: string; name: string; ok: boolean | null; line: string }`; `CHECK_NAMES: string[]` (idle rows).

- [x] Port the checker; idle rows name every check.
- [x] Component states: idle, running, done (summary "N of M passed"), error. `aria-live="polite"` summary.
- [x] Verify: on :3002 click "Run the check" → every row passes, nonce differs, 0 violations; no console errors.

### Task 2: Tech Specs page

**Files:** create `src/app/(site)/specs/page.tsx`, `src/components/specs/SpecsPage.tsx`,
`src/components/specs/PrintButton.tsx`; modify `src/components/site/GlobalNav.tsx` (Tech Specs link, current page
state), `src/app/globals.css` (`.specs-*`, `@media print`).

**Interfaces:** `SpecsPage({ content }: { content: SiteContent })`.

- [x] Rows: At a glance, Projects, Experience, Education, Credentials, Security, Skills (footnotes link to project
      rows by `#spec-<slug>`), Contact.
- [x] Print: white paper, no nav/footer/buttons, one page at Letter size.
- [x] Verify: page renders from the database; `page.pdf({ format: "letter" })` has exactly one page.

### Task 3: X-ray projects stage

**Files:** create `src/components/xray/{xray-config.ts, xray-scroll.ts, xray-film.ts, XrayCanvas.tsx, XrayStage.tsx}`;
modify `src/app/(site)/page.tsx` (render `XrayProjects`), `src/app/globals.css`; delete `stage/HomeStage.tsx` and
`stage/shots.ts` once unused (StageCanvas, poses, stage-config, screen-deck stay for the case-study hero).

**Interfaces:**
- `readXrayScroll(trackTop: number, viewport: number, count: number): XrayScroll` with
  `{ u, active, within, exit }`; `beatOf(within, still): { scan: number; break: number; beat: "build" | "scan" | "break" }`;
  `xrayTrackFactor(count)`, `chapterStart(i)`.
- `xrayFor(slug): XrayEntry | null`; `XrayEntry = { nodes, links, zones, finding: { at, label }, scan, breakLine }`.
- `drawFilm(entry, w, h): HTMLCanvasElement` (the X-ray texture).
- `XrayState = { scroll: XrayScroll; pointer: {x,y}; lens: { x, y, on } }` written by the stage, read per frame.

- [x] Scroll math + beats (chapter 1.3 viewports; transitions ±0.12 around boundaries; exit 0.8).
- [x] Film textures per project from config; generic film for unknown slugs.
- [x] Scene: rails, carriage, head with light line and a rect light, glass pane (UI/X-ray shader with scan edge,
      glow band, lens, finding pulse), pane swap motion, camera framing per layout, cursor light.
- [x] DOM: chapters with beat line, shades, capsule, ARIA; FlatProjects fallback; reduced motion cuts.
- [x] Verify: screenshots at build/scan/break for two projects, lens on hover, phone layout, warm first frame.

### Task 4: The board (Skills and Contact)

**Files:** create `src/components/board/{evidence.ts, selection.ts, BoardKeys.tsx, board-layout.ts,
board-textures.ts, board-scroll.ts, BoardCanvas.tsx, BoardStage.tsx, BoardFlat.tsx}`; modify
`src/components/Closing.tsx`, `src/app/globals.css` (`.board-*` replaces `.vault-*`); move `slab` to
`three/shapes.ts`; delete `src/components/vault/` once unused.

**Interfaces:**
- `buildBoard(rows, projects, roles): BoardModel` with `{ groups, parts, keys }`, `partSentence`, `keySentence`.
- `useBoardSelection(model)` → `{ focus, keyActive, partPinned, partHover, setHover, toggle, reset, keyMark, partMark, isPinned }`.
- `boardLayout(model): BoardLayout` (part rects, chip, port, routed traces).
- `readBoardScroll(trackTop, viewport, layout): BoardScroll` `{ arrive, board, travel, connect, rest }`.

- [x] Evidence/selection/key list ported from the vault with part naming; captions in plain words.
- [x] Layout: chip centred, four zones, parts sized by group, traces routed with 45° bends, port on the right edge.
- [x] Scene: board slab + silkscreen/solder-mask texture, parts with etched names, socketed chip (lowers on arrive),
      lit trace ribbons (wave out on selection), USB-C port + plug + LED, camera rig (arrive pull-back, board,
      travel, connect push), lights.
- [x] Stage DOM: skills heading, key list, caption, part buttons from projected rects, contact layer, anchors
      (#skills, #contact), noscript static CSS; BoardFlat fallback.
- [x] Verify: pick a key lights its parts; pick a part lights its keys; travel/connect shows the contact; phone
      two-beat pan; no CSP violations.

### Task 5: Cleanup, docs, final verification

- [x] README, DESIGN.md, footer credit text if needed; memory files.
- [x] Full check suite on a fresh build; security files byte-identical; screenshots for the summary.
