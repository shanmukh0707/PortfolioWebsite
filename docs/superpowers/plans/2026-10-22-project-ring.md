# Project ring, Outside of work, hidden symbols — execution plan (2026-10-22)

Source: REA of https://emotion-agency.com/projects (evidence `ev_cd2206b2…f854` capture, `ev_ecdf3428…de4b` script export,
plus a puppeteer shader/interaction probe in the session scratchpad). Decisions (one AskUserQuestion round): the ring
**replaces** the homepage Projects section; "Outside of work" = **website teardowns** only; the Yu-Gi-Oh, Beyblade and
Hajime no Ippo interests appear as **visual symbols** on the landing page, never as text; audience = recruiters and
builders equally (PRODUCT.md).

## What emotion's /projects does (observed)

- Camera outside a ring of glass slabs: R = (slab + 2·gap) / (2·sin(π/slots)) ≈ 7.03 for 48 slots, camera at
  (0, 0.35, R + 3.3) looking at (0, −0.2, R − 0.04), 60° vertical FOV. Centre card ≈ 30% of the viewport height.
- Slabs: 12:16 content, 0.055 thick, corner 0.07; glass body alpha 0.07 (purple tint), edge alpha 0.72, border glow
  width 0.045 ×1.1, ×1.4 on the active card; Fresnel 0.5, iridescence 0.4, two light sweeps around the ring.
- Content: atlas texture; inactive cards dimmed to 0.72 behind 22-rib fluted glass; active card +22% and clear.
  Cards turning away get a cell-noise grid shift, smear, liquid wobble and chromatic aberration; fade out past the
  silhouette. Hover: radial ripple with chroma from the card centre; info text scramble-decodes onto the card.
- Floor 0.03 under the band: planar reflection (blurred) + a glowing rail at R with a breathing halo; ceiling beam
  grid at y 2.4 with accent light strips every 3 cells; fireflies; vignette.
- Input: wheel (×1), drag (×2.2, touch ×5), lerp 0.08 per frame, max lag 0.05, release momentum 0.18.
- DOM: "Work" h1, "Showing X — project 1 of 16" live text, list of project links, tick toolbar "Project N: name",
  Filter pill, hovered project's name bottom-left (serif) with a mono caps tagline.

## Our version (own touch)

- One card per project, `slots = n·k` (k = ⌈18/n⌉, 20 for five projects), so the five front cards are all different.
  Apple-dark ground; each card glows in its own project's accent instead of emotion's purple.
- Scroll stays the page's: the section pins and each scroll step turns the ring one project (no wheel hijack).
  Drag/flick, ← →, the tick bar and prev/next turn it too, by moving the page underneath.
- Cards are drawn on a 2D canvas atlas (no downloads beyond the existing screen captures), WebGL 2 renders the ring
  in one canvas (CSP-safe: no eval, no blob, images from same origin). Reduced motion: same scene, cuts.
  No WebGL 2 / short screen / no JS: the list of projects as today.
- Symbols (no text): **Yu-Gi-Oh** card anatomy on every card (name bar, level pips = the project's real security
  layers from jewels.ts, art window, set code under the art, type line in [brackets], 8-digit code, holographic
  seal bottom-right) and the Konami code "draws" a random project. **Beyblade**: the active tick is a spinning-top
  rotor that spins with the ring; a hard flick launches the ring for extra turns and it settles with a precession
  wobble; stadium grooves in the floor. **Hajime no Ippo**: the drag hint is a figure-8 (Dempsey roll) weave; the
  glass light sweep travels a figure-8.

## Files

- [NEW] `src/components/ring/ring-math.ts` — slots, radius, scroll↔position, settle/flick, picking (ray vs ring), Konami matcher, passcode/set code.
- [NEW] `src/components/ring/ring-math.test.ts` — unit tests for the above.
- [NEW] `src/components/ring/card-face.ts` — draws card faces into the atlas canvas.
- [NEW] `src/components/ring/ring-gl.ts` — WebGL 2 renderer: band (cards + reflection), glass slabs, floor rail, ceiling.
- [NEW] `src/components/ring/ProjectRing.tsx` — section: DossierHead, pinned stage, caption, controls, list fallback.
- [NEW] `src/components/ring/ring-config.ts` — per-project type lines.
- [NEW] `src/components/outside/Teardowns.tsx` + `teardowns.ts` (+ test) — "Outside of work" from a `teardowns` settings key with a seed default.
- [MODIFY] `src/app/(site)/page.tsx` — ring instead of HiddenProjects; Outside between Skills and Contact.
- [MODIFY] `src/components/Closing.tsx` — slot for the Outside section.
- [MODIFY] `src/components/site/sections.ts` — "Outside" nav entry.
- [MODIFY] `src/components/contact/NameDrop.tsx` — header index §05 → §06.
- [MODIFY] `src/lib/content.ts` — seed `teardowns` setting.
- [MODIFY] `src/app/globals.css` — remove `.sg*`, add `.rg*` and `.od*`.
- [DELETE] `src/components/stego/*`, `public/stego/*`, `scripts/blue-noise.mjs` (snapshot kept).
- [MODIFY] `DESIGN.md` — Projects and Outside sections describe what is built.
- Protected files untouched (diffed at the end).

## Checklist

- [x] Snapshot `../portfolio-snapshots/2026-10-22-before-ring.tar.gz`
- [x] ring-math + tests
- [x] card-face atlas
- [x] ring-gl renderer
- [x] ProjectRing section + CSS + fallbacks
- [x] Teardowns section + CSS + tests
- [x] Wire page, nav, indexes; delete stego
- [x] typecheck, lint, tests, build (verify clone on :3002)
- [x] Headless checks: 1440×900, 1440×790, 390 phone, reduced motion, no WebGL, CSP violations, console errors
- [x] Interaction checks: scroll steps, drag/flick, keys, ticks, hover, click-through, Konami
- [x] impeccable detect; protected files identical; DESIGN.md + memory updated

## Outcome (2026-10-22)

Built and checked on the :3002 verify clone: 79 tests pass, tsc clean, lint 0 errors (1 pre-existing warning in
stage/StageCanvas.tsx), impeccable detect clean, 0 CSP violations and 0 console errors at 1440×900, 1440×790, 390 phone,
reduced motion and no WebGL; protected files byte-identical (22 hashes). The ring adds ~5 ms/s of main-thread script
and no load-time long tasks (atlas in idle slices, parallel shader compile, warm-up frame in idle time).
