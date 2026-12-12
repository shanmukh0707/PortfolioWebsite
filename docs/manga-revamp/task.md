# Apple × Manga revamp: checklist

Approved 2026-11-05 ("yes"), with one clarification: cyberpunk means the sharp animation and transition style, not the
colours. The Night City palette is kept. Snapshot: `../portfolio-snapshots/2026-11-05-before-manga.tar.gz`.

- [x] Snapshot, plan revised for the cyberpunk motion language
- [x] Fonts (Dela Gothic One, Chakra Petch), tokens and kit (`manga.css`, `kit/`)
- [x] Shell: SiteShell, Island + SeaChart, LaunchGate, SpinGauge, SlashTransition, Footer, NetLayer mounted again
- [x] Splash and the page-1 panels
- [x] Rounds
- [x] Deck: Card, SummonSheet, card-model
- [x] Attack surface panel (CSS ported, TSX untouched)
- [x] Volumes
- [x] Wanted, and the /contact poster with its form
- [x] Chapter (/projects/[slug]), Specs, 404
- [x] Cleanup: forge/, old CSS, public/studio, accents, docs (DESIGN, PRODUCT, CREDITS)
- [x] Verify: tests, tsc, lint, build, headless probes (desktop/short/phone/reduced/light/no-JS), impeccable detect,
      protected-file diff, screenshots

## Result (2026-11-05)
- Built as planned, plus the review fixes: the gate's button waits for its counter, the splash panels size their text by
  panel, the poster's lettering scales with the sheet, volumes open by width, and the round "∥" glyph became numbers.
  "On-site or remote" became "For hire" because it isn't stated in the content. The chapter number is a corner stamp,
  so no label sits above a heading. The 404 now renders per request, which brings its CSP violations to 0.
- Verify: 41 tests, tsc clean, ESLint clean, a clean production build. Headless runs at 1440×900, 1440×790, 390×844,
  with reduced motion and in the light theme each showed 0 CSP violations, 0 console errors and 0 failed requests.
  No-JS renders every page. The 31 protected and kept files are byte-identical to the snapshot; NetLayer differs only
  by its one-line colour change.
- impeccable: the finish review and documenter ran in-thread (no agents, per the standing rule). Verdict: ship after
  one fix (phone splash overflow). DESIGN.md and .impeccable/design.json were rewritten for the new world.
