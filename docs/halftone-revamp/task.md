# Halftone press: checklist

Approved 2026-11-06 ("yes thats fine"). Plan: implementation_plan.md. Resume from the first unchecked box.

- [x] Engine: tone/tone-core.ts (pure + tests), tone/renderer.ts, tone/tone.worker.ts, tone/Tone.tsx (image + text)
- [x] Loader: pen-stroke SC monogram, crop marks, dot dissolve exit
- [x] Hero: name printed in tone (ToneText), pointer inks it
- [x] Statement: dotted words ink to solid on scroll, last line red
- [x] Work: tone bands, pointer develops the capture, details fold
- [x] Security: dots as screentone, red line
- [x] Experience: tone sweep on rows
- [x] Contact: availability line in tone
- [x] Case study: hero capture in tone, shots develop at centre
- [x] Dissolve: CSS dot mask on view (heads, shots), page transition as dot dissolve
- [x] Verify: tests, tsc, lint, build in clone on :3002, headless desktop/phone/reduced/light/no-JS, screenshots
- [x] Docs + memory (DESIGN.md, PRODUCT.md, portfolio-manga-build memory → halftone)

## Result (2026-11-06)
- Built as planned; tests 49 pass, tsc + ESLint clean, production build clean.
- Headless on :3002: 1440×900, 390×844, light, reduced motion, no-JS. 0 console errors and 0 CSP violations; the
  tone runs in 1 worker.
- Review fixes: thinner red edge (EDGE 0.28, red dots capped), levels for dark captures, cell size follows the font
  size, vertical defence list on case studies, light-theme button text, and menu numbering matching the island.
