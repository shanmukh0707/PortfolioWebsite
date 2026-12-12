# Halftone press: implementation plan (awaiting approval)

Chosen 2026-11-06 from the researched references:
- Direction: **Halftone press** ([aldermare.netlify.app](https://aldermare.netlify.app), Studio375 "Ten Years Away")
- Projects: **develop from screentone**
- Loader: **pen stroke**

Palette black / warm white / blood red. No kana, SFX, panel boxes or cards. One flowing column.
Snapshot before this round: `../portfolio-snapshots/2026-11-06-before-noir.tar.gz`. The rejected "noir" pass is the
starting code (tokens, fonts, flowing rows), restyled below.

## The engine (new)
**[NEW] `components/manga/tone/`**: one screentone renderer, 2D canvas only (no WebGL, so nothing to compile and fast
first paint).
- `tone-core.ts` (pure, tested): sample a source (an image, or text drawn offscreen) to a cell grid of luminance.
  - Dot radius ∝ ink, on a 45° screen.
  - The brush field is a low-res grid. The pointer adds to it and it decays over about 1.2 s.
  - Where the field is high, the cell is cleared and the real image shows. At its edge, the dots turn blood red.
- `tone.worker.ts`: draws on an OffscreenCanvas in a Web Worker (CSP allows `worker-src 'self'`), so the main thread
  only sends pointer points. If there's no OffscreenCanvas, it falls back to drawing on the main thread.
- `<Tone src | text>`: the real `<img>` (or heading) sits underneath for accessibility and no-JS, with the canvas on
  top. It only draws while it's on screen and something changed; idle costs 0 ms.
- Touch: a band develops while it's held centred in the viewport, and drag inks.
- Reduced motion: no decay animation; the brush simply reveals, and the tone returns on leave.

**[NEW] Dissolve**: sections and images enter through a dot mask whose dots grow until they merge (CSS
`mask-image` dot pattern, with `@property --dot` driven by `animation-timeline: view()`). Browsers without
scroll-driven animations just show the content.

## Sections (my defaults in this direction; change any)
1. **Loader** (`LaunchGate`): one pen stroke draws the SC monogram (an SVG path, `stroke-dashoffset` follows the real
   font and asset progress). Crop marks ✛ snap into the four corners, then the page appears through the dot dissolve.
   Esc skips; there's no button.
2. **Hero**: the name is set very large and printed in screentone across the screen. The pointer inks it solid,
   with red at the brush edge. "Secure by design." and the two actions sit under it in clean type. The real `<h1>`
   stays for screen readers and no-JS.
3. **Statement** ("Cybersecurity student… I build products… and then try to break them."): words start as dotted
   tone text and ink to solid as you scroll. The last line inks red.
4. **Work** (develop from screentone): full-width bands, number + name + context over the capture printed in tone.
   - Moving across a band inks the real screenshot through.
   - Click opens the case study. The facts (stats, my part, links) unfold under the band, in the column, not beside it.
5. **Security**: each practice is a row. The defence line runs red through its guards when it scrolls in, and the
   dots are screentone dots that fill solid.
6. **Attack surface**: kept as it works, recoloured black, white and red (no per-project colours).
7. **Experience**: rows that unfold in place. Hovering a row sweeps a fine tone band across it.
8. **Contact**: the availability line is printed in tone and inks under the pointer, with the email large and
   Copy / Write a message under it.
9. **Case study** (`/projects/[slug]`):
   - The hero capture is printed in tone and inks under the pointer. The build screenshots develop as each reaches the
     centre of the screen.
   - Text passages are separated by hairlines.
10. **Nav, menu, page transition, footer**: kept from the noir pass.
    - Island pill with a numbered index menu.
    - Route changes become a dot dissolve instead of the curtain.
    - The scroll line stays.

**Kept as the standing preferences require:** the probe pointer and the network field (in red), the theme switch
(the light theme is ink dots on paper), the CSP and headers, admin, login and the data.

## Files
- **NEW:** `components/manga/tone/{tone-core.ts, tone.worker.ts, Tone.tsx, tone-core.test.ts}`,
  `components/manga/Monogram.tsx`
- **MODIFY:**
  - `Hero.tsx`, `Work.tsx`, `Security.tsx`, `Experience.tsx`, `Contact.tsx`
  - `shell/LaunchGate.tsx`, `shell/SlashTransition.tsx`
  - `project/ProjectPage.tsx`
  - `(site)/manga/{base,shell,home,pages}.css`
  - DESIGN.md, PRODUCT.md
- **DELETE:** nothing further (the manga components were already removed in the noir pass).

## Verify
- Tests (tone-core), tsc, ESLint, a production build in an APFS clone on :3002.
- Headless runs at 1440×900, 390×844, reduced motion, light theme and no-JS: 0 CSP violations or console errors.
- Frame cost of a tone band while inking: target under 4 ms on the main thread.
- Screenshots of every section shown to you before I call it done.
