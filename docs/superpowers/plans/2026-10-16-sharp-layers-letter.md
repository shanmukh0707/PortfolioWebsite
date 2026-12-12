# Sharp 3D, Skills by layer, sealed letter: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user wants this done inline, no
> subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** crisp 3D everywhere, a Skills chart with no blank wall, and a Let's talk scene that makes sense.

**Architecture:** one shared adaptive-DPR guard replaces drei's PerformanceMonitor on every canvas; the compare model
switches from skill rows to layer rows built from each column's full stack; the contact stage swaps the cable and
dock for a hand-built envelope, card, wax seal and brass stamp, driven by scroll and by the Copy / Email me buttons.

**Tech Stack:** Next.js 16, React 19, React Three Fiber, three, GSAP ScrollTrigger, node:test (`npm test`).

**Spec:** `docs/superpowers/specs/2026-10-16-sharp-layers-letter-design.md`

## Global Constraints

- `src/proxy.ts`, `next.config.ts`, admin panel, Supabase schema: byte-identical (diff against
  `../portfolio-snapshots/2026-10-16-before-letter-layers-sharp.tar.gz`).
- No new origins; textures drawn on canvases or served from `public/`; glTF via the CSP-safe loader.
- Verify 3D in a production build in the APFS clone on :3002 (the user's :3001 server stays up).
- Lint rules: mutate three objects through refs inside useFrame; setState only in callbacks.
- Copy: no em dashes in UI text; sentence case; the name is "Shanmukh Chavvakula".

## Review Focus

- A 1× monitor: canvases supersample (DPR 1.5), never drop below 1.25 on desktop.
- An idle canvas (no frames for seconds, then a scroll burst) must not lower DPR.
- Admin adds a tech entry no rule knows ("Bun"): it lands in the last group, never vanishes.
- A role with no `stack_<slug>` and no named skill: no column for it.
- Email me pressed twice, or while the card is still sliding out: the seal plays once and stays sealed.

---

### Task 1: Adaptive DPR and texture resolution

**Files:** Create `src/components/three/dpr.ts`, `src/components/three/dpr.test.ts`, `src/components/three/DprGuard.tsx`.
Modify the canvases (`product/ProductCanvas.tsx`, `experience/CipherCanvas.tsx`, `security/ChipCanvas.tsx`,
`compare/CompareHeads.tsx`, hero canvas if it caps DPR) and textures (every `anisotropy = 8` → 16, `kit.ts`'s
`Math.min(8, …)` → the GPU max; `Bill.tsx` PX 52 → 128 wide / 84 small screens; lens target 640 → 1280 / 900;
phone screens → 1179 / 900; Badge 540 → 1080; Travel PX 110 → 160). Replace `public/models/clipboard.glb` with
Poly Haven's 2k glTF packed by `scripts/pack-gltf.mjs`; CREDITS.md says 2k.

**Interfaces (produces):**
- `dprRange(device: number, phone: boolean): { start: number; max: number; floor: number }`: desktop
  `{ start: clamp(device, 1.5, 2), max: 2, floor: 1.25 }`, phone `{ start: clamp(device, 1, 2), max: 2, floor: 1 }`.
- `createDprMonitor(r: { start: number; max: number; floor: number }): { push(dt: number): number | null }`: counts a
  frame only when `dt < 0.1`; after 60 counted frames, mean > 1/30 s → value − 0.25 (not below floor), mean < 1/50 s
  and value < max → value + 0.25; returns the new value on change, else null; window resets after each verdict.
- `<DprGuard range={…} onChange={(dpr: number) => void} />` inside a Canvas (useFrame delta → monitor).

- [ ] Test `dpr.test.ts`: `dprRange(1,false).start === 1.5`; `dprRange(2,false).start === 2`;
  `dprRange(3,true).start === 2`; `dprRange(1,true).start === 1`; 200 pushes of 0.5 → always null (gaps ignored);
  60 pushes of 0.05 from start 2 → 1.75; repeated slow windows stop at 1.25; then 60 × 0.01 → 1.5.
- [ ] Run `npm test` → fails (module missing). Implement. Run → passes.
- [ ] Swap PerformanceMonitor for DprGuard on each canvas; CompareHeads DPR `min(3, max(2, devicePixelRatio))`.
- [ ] Raise texture sizes/anisotropy as listed; swap the clipboard GLB.
- [ ] `npm run lint && npx tsc --noEmit` clean.

### Task 2: Compare model by layer

**Files:** Modify `src/components/compare/compare-model.ts`, `compare-model.test.ts`, `src/app/(site)/page.tsx`
(roles get `stack`), `src/lib/content.ts` (settings `stack_oracle`, `stack_coderschool`).

**Interfaces:**
- Consumes: `SkillRow` (`lib/skill-proof.ts`), `tokens`, `mentions`.
- Produces: `Entry = { text: string; key: string }`; `Layer = { slug: string; name: string; cells: Entry[][]; count: number }`;
  `CompareModel = { columns: Column[]; layers: Layer[] }`; `CompareRole` gains `stack: string[]`;
  `placeEntry(text: string, rows: SkillRow[]): { layer: number; key: string }`;
  `buildCompare(rows, projects, roles)` (same signature); `columnSentence(model, col)`; `entrySentence(model, key)`.
- Rules: best skill-name match wins (longest token; alias `OCI` = Oracle Cloud Infrastructure); else kind by keyword
  (language / data / framework / everything else = cloud and tools) mapped to the group whose slug or name says so
  (`lang`, `data|back`, `frame|front`, `cloud|tool`), else the last group. Key = matched skill token, else the text
  without a trailing version. Roles: skill tokens their text names + `stack`, deduped by key (case-insensitive).
  Layers with no entries anywhere are dropped. Seeds: `stack_oracle` = Oracle APEX, SQL, Oracle Cloud
  Infrastructure, Python, MongoDB, Tailwind CSS (the two internship projects); `stack_coderschool` = Python, Java,
  JavaScript, HTML, CSS, Scratch, Unity (its summary).

- [ ] Rewrite tests: `placeEntry("Snowflake SQL API")` → Data; `"Tailwind CSS 4"` → Frameworks, key "Tailwind CSS";
  `"OCI"` → Cloud and tools, key "Oracle Cloud Infrastructure"; `"Vite 5"` → Frameworks, key "Vite";
  `"Firebase Storage"` → Data; `"Twilio Verify"` → Cloud and tools; `"Bun"` → last group (Review Focus);
  buildCompare: every layer has one cell per column; no entry keyed "Node.js"; Oracle column holds Oracle APEX,
  MongoDB and SQL; TheCoderSchool's Python appears once; a role with no stack and no named skill has no column.
- [ ] Run → fail; implement; run → pass. Wire `stack` in page.tsx.

### Task 3: Chart UI and heads

**Files:** Modify `compare/CompareChart.tsx`, `compare/CompareHeads.tsx`, `src/app/globals.css` (`.cmp-*`).

- Row header = layer name; cell = list of entries (column order); empty cell = quiet dash. Hovering an entry (mouse)
  sets `hot = key`: matching entries in every column take the column accent, heads of those columns lift. Pinning a
  column, Esc, phone pickers and the caption link behave as before; captions use the new sentences.
- Head row taller (objects larger), bill pose fully inside the strip, nothing cropped.
- [ ] Implement; `npm run lint`; screenshot check in Task 6.

### Task 4: Letter models

**Files:** Create `src/components/contact/models/{Envelope,Card,Seal,Stamp}.tsx`, `contact/letter-textures.ts`.
Delete `product/models/Dock.tsx` once nothing imports it.

- Sizes (cm): envelope A7 18.4 × 13.3, paper 0.035 thick; card 17.8 × 12.7, 0.06 thick; seal Ø 3.0; stamp 9 tall.
- Envelope: back panel built from the side flaps and bottom flap (overlapping layers with thickness and soft shadow
  lines), V flap on a hinge (`flap` 0 closed → 1 open, bends through a rounded crease), gum strip, security-tint
  liner inside, cotton paper colour/normal/roughness maps, `address` 0–1 drives an ink + deboss decal of the email.
- Card: bevelled slab, letterpress letterhead (name) as colour + normal, blue painted edge.
- Seal: `press` 0 hidden → 0.5 molten dome → 1 flattened disc with an irregular rim and the embossed monogram.
- Stamp: lathe-turned walnut handle (beads, grooves, clear coat), brass collar and die, knurl.

### Task 5: Letter scene and stage

**Files:** Modify `contact/contact-scroll.ts` (+ test), `contact/ContactCanvas.tsx` (rewrite), `contact/ContactStage.tsx`,
`closing/ContactParts.tsx` (optional `onCopy` / `onSend`), `Closing.tsx` comment. Create `contact/letter-timeline.ts` (+ test).

**Interfaces:**
- `openOf(r: { connect: number }, still: boolean): { flap: number; slide: number; push: number; contact: number }`
  (flap 0.05–0.4, slide 0.3–0.75, push 0.2–1, contact 0.76–1; still = cut at 0.5).
- `sealOf(t: number, still: boolean): { slide: number; flap: number; stamp: number; wax: number }` for seconds since
  Email me: card back in 0–0.55, flap shut 0.45–0.95, stamp down 0.9–1.35, wax 1.15–1.45, stamp up 1.5–2.1; still
  = final state at once. `addressOf(t)`: 0 → 1 over 0.6 s.
- Stage state: `{ scroll, copiedAt: number | null, sentAt: number | null }`; cleared when the stage leaves the view.

- [ ] Tests: `openOf` 0 → zeros, 1 → ones, still cut; `sealOf(0)` = open state, `sealOf(3)` = sealed,
  `sealOf(1.2, true)` = sealed; a second Email me keeps the first `sentAt` (Review Focus).
- [ ] Implement scene, wire buttons, keep #contact anchor, focus handling and noscript CSS.

### Task 6: Verify and hand over

- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit`, clone build on :3002.
- [ ] Headless at DPR 2: Alivio beats (crop the bill and lens), every product shot, the chart (plain, entry hovered,
  column pinned, phone pair), the letter (arrive, open, after Copy, after Email me), reduced motion, no WebGL,
  390 × 844; zero CSP violations and console errors.
- [ ] Diff proxy.ts / next.config.ts against the snapshot; update README/DESIGN mentions and memory.
