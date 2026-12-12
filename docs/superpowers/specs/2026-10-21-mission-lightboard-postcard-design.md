# Projects, Skills and Let's talk without 3D (2026-10-21)

## Why

The product shots, the compare chart's heads and the sealed letter took too long to show up in production: 5.3 MB of
models and studio light plus three WebGL scenes that compile before they draw. The hero, Experience and Security keep
their 3D (built in code, nothing downloaded). Chosen in one round, all three recommended:

| Section | Chosen | Rejected |
|---|---|---|
| Projects | **Mission Control** (macOS) | App Store Today cards, Highlights gallery |
| Skills | **Light board** (Stripe's use-case map) | Finder columns, compare chart with flat heads |
| Let's talk | **Postcard** (the letter's flat sibling) | Mail compose, World clock |

## Projects: Mission Control (`components/mission/`)

- Same sticky stage and bands as before (name on top, caption/stat/links at the foot, capsule), and the same words
  (three captions and a stat per project).
- Opens on all projects as real app windows in a grid (the overview; a tile jumps to its project). Scrolling zooms
  the first window up to fill the stage, then each beat moves the camera and a spotlight to the part of the real
  capture its caption talks about; browser windows scroll their page to it. The next project swipes in like
  switching desktops (a slide with a slight pull-back). After the last one the camera pulls back into the overview.
- Each project is its own composition: Hush one browser scrolling to its private check-ins; Alivio a browser and a
  phone; SpatialSurge visionOS panels opening around the home panel; this portfolio a browser with the three layers
  that check the admin's code; SaathiFly a browser scrolling through how it works and the safety cards.
- Crisp: the camera never zooms past what a capture's pixels support at the screen's density (2× captures, 3×
  phones). New captures: `hush/page.webp`, `saathifly/how.webp`, `saathifly/safety.webp` (`capture-screens.mjs`
  crops), portfolio re-captured with the current hero.
- DOM and CSS only: 2D transforms on one camera layer, images mounted near the active project. Reduced motion: the
  same states as cuts. No JS: one plain chapter per project.

## Skills: Light board (`components/skills/`)

- Every entry from the stack model, deduped by its trace key, grouped by layer, most-used first, set as type.
- A picker of projects and roles (each in its colour). Picking one lights what it used in its colour and dims the
  rest; one sentence says what it used, with its case study one link away. Hovering an entry lights every name
  that used it. Idles through the projects on its own (on screen only) with a pause button; stops for good on the
  first pick. Screen readers get "used in …" on every entry.

## Let's talk: Postcard (`components/contact/`)

- "Let's talk." beside a graphite postcard: a note field on the left (carried into the email body), the stamp, a
  postmark with the location and the live local time, and the address lines on the right.
- Copy prints the address onto the lines again (and copies it); Email me postmarks the card and opens the mail app
  with the note. Under the card, the visitor's own time when their time zone differs.
- No JS: the note field is hidden and Email me is a plain mailto.

## Constraints kept

`src/proxy.ts`, `next.config.ts`, login/MFA, server actions, Supabase model untouched (diffed against
`../portfolio-snapshots/2026-10-21-before-mission-lightboard-postcard.tar.gz`). No CSS shadows, no glow blobs, one
filled button per section, titles never crossed by the stage.

## Round two (2026-10-22)

- Skills and Let's talk replaced again, chosen in one round: Skills = **Spotlight** (`skills/Spotlight.tsx`,
  `spotlight-search.ts`), Let's talk = **NameDrop** (`contact/NameDrop.tsx`, `vcard.ts`, `contact-text.ts`). Rejected:
  tech radar, Magic Move stack, Finder columns; Mail compose, big type. The light board and postcard are deleted.
- Projects: Silent Consensus and Alivio read as cut off at the top on shorter windows (a 790 px viewport crops the
  stage to ~440 px). The camera now never crops the top of the window a beat is in (`spaces.ts` `framed`).
- Hero: the phone's side tilts with the motion (`picker.ts` `tiltFor`, `wobbleStep`): up to ~0.42 rad of turn and
  0.07 of lean, by the picker's speed, springing back upright; the DOM button and icons tilt with it (--yaw, --roll).

## Round three (2026-10-22)

- Pointer: the ferrofluid cursor (WebGL bead, magnet) is replaced by the **visionOS look** (`cursor/GazeHover.tsx`):
  system pointer, a soft light following it across the hovered link or button, buttons lift. Rejected: iPadOS
  pointer, macOS cursor with livelier hovers. The footer switch is now "Pointer effects".
- Vibrancy: **desktop wallpapers** in Mission Control (`mission/wallpaper.tsx`, per-project SVG hills, parallax as
  the camera travels) and **pointer parallax** (hero layers, Mission Control windows and hills, Spotlight panel and
  NameDrop card tilt). Not chosen: scroll parallax.
- Hero tilt: "tilt, then settle, no swing" (`picker.ts settleStep`, critically damped, never crosses straight).
