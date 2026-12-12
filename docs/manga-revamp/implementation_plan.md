# Apple × Manga revamp: implementation plan (round 13, 2026-11-05)

## Intent
The Forge copy reads as monotone and static. This round replaces it with one theme where Apple's product-page craft and
manga's ink language work as a single design, lit by Night City cyberpunk. The site should feel alive and personal.
Every section still does one job, and the security showcase (CSP, admin, attack surface) stays intact.

## Your decisions (AskUserQuestion, 2026-11-05)
- **Hero:** splash zoom-out.
- **Palette:** Night City. Ink `#000`, yellow `#FCEE0A` for surfaces, cyan `#00F0FF` for links, focus and the probe,
  red `#FF003C` for impact. The light theme is black ink on manga paper.
- **Anime mechanics:** all four, one home each. Yu-Gi-Oh project cards, a Beyblade launch gate plus spin gauge, Ippo
  security rounds, and a One Piece wanted poster plus sea-chart menu.
- **Intensity:** even blend.
- **Kept:** the attack-surface map and the probe pointer.

## How the three parts blend (revised after approval)
- **Apple builds the frame:** reading type, glass controls, a Dynamic Island nav, spring motion for UI chrome and one
  idea per screen.
- **Manga draws the content:** panels used as the bento grid, ink borders, screentone shading, speed lines and SFX.
- **Cyberpunk moves it.** You clarified that you meant cyberpunk's sharp animation and transition style, not its
  colours, so this is the site-wide motion language:
  - hard-cut clip-path wipes (diagonal slash, data-block shatter)
  - stepped and expo-out easing instead of floaty fades
  - glitch slices with RGB split on entry
  - text scramble on HUD labels
  - scanline boot-ups for panels: corner brackets snap in first, then the frame and content
  - sharp hover offsets
  - counters that tick
- **Night City colours** stay as you picked them: yellow surfaces, with cyan and red on hover, focus and impact.
- **Guardrails, so the motion never hurts the portfolio:**
  - every effect lasts 400 ms or less and always ends on clean, still text
  - nothing loops on body copy
  - never more than one flash
  - reduced motion turns everything into instant cuts

## Goals, non-goals, anti-goals
- **Goals:** motion on every scroll and hover; each anime mechanic does a real job (loading, browsing, explaining,
  contacting); fast, with no WebGL and no new image downloads beyond the existing captures; Web Interface Guidelines
  and accessibility met.
- **Non-goals:** new facts, DB schema changes, admin or login changes, 3D models.
- **Anti-goals:**
  - A fan-site look: no characters, logos or series names on screen.
  - Effects that look pasted onto an ordinary page.
  - Constant noise.
  - Scroll-jacking that hides content.
  - Repeated facts.

## Constraints
- **Byte-identical:** `src/proxy.ts`, `next.config.ts`, `src/app/login/**`, `src/app/admin/*/actions.ts`,
  `src/lib/admin/models.ts`, `src/lib/auth.ts`, `src/lib/rate-limit.ts`, `src/lib/supabase/*`,
  `src/components/admin/ui.tsx`, `MfaSetup.tsx`, `supabase/`.
- **Attack surface:** `SurfaceMap.tsx`, `surface.ts` and `stack-model.ts` stay unchanged. Only their CSS moves and
  takes the new tokens.
- **Probe pointer:** `NetLayer.tsx` stays unchanged except its signal colour (one constant, Forge red to cyan).
  **Finding:** the probe pointer is currently NOT on the site. The Nov 4 changes dropped `<NetLayer />` and the
  "Probe pointer" switch from `SiteShell`, though the code is still there. The new shell mounts both again.
- **CSP:** fonts are self-hosted (`font-src 'self'`), with no external requests. Visuals use inline SVG filters,
  CSS and canvas 2D only.
- **Copy:** facts stay in Supabase and `content.ts`. Connective lines (chapter titles, round "attack" lines) live in
  `manga/copy.ts`.

## Site map
| # | Section | Its one job | Data |
|---|---|---|---|
| 0 | **Launch gate**, "LET IT RIP" | loader, then a single launch on every full load | fonts and first art ready |
| 1 | **Splash**, Ch.00 | who: name, "Secure by design.", See the work and Résumé | `hero_name`, `hero_headline` |
| 1b | Page 1 panels (after the zoom-out) | the one-line story | `hero_copy`, one beat per panel |
| 2 | **Rounds**, Ch.01 | how I defend | `security_1–4`, details and proof projects |
| 3 | **Deck**, Ch.02 | what I built, opening into the chapters | projects |
| 4 | **Attack surface**, Ch.03 (kept) | the tech, traced per project | stack model |
| 5 | **Volumes**, Ch.04 | where I've worked and learned | experiences, all 8 |
| 6 | **Wanted**, Ch.05, plus the "To be continued…" footer | how to reach me | `availability(_detail)`, `email` |

- **Pages:** `/projects/[slug]` is a **Chapter**, `/contact` is the full poster with the mailto "Report a sighting"
  form, `/specs` is a data sheet (still prints on one sheet), and 404 shows "Chapter not found".
- **Removed sections:** Manifesto, Statement and LinkPanels. Availability moves to the poster's bounty line; Specs and
  Résumé move to the island menu and the footer.

## The pieces
- **Dynamic Island** (`shell/Island.tsx`): a black pill at top centre showing the current chapter
  ("Ch.02 · Deck", with a decorative kanji mark). It springs open into the **sea chart** (`shell/SeaChart.tsx`), an
  inked route linking the six sections and the pages Specs, Contact and Résumé. A compass needle marks where you are.
  - Big plain link labels, a focus trap, and Esc to close, keeping the current header's keyboard logic.
  - The theme and probe switches sit in the open sheet.
- **Launch gate** (`shell/LaunchGate.tsx`, `launch.ts`): an original layered spinning top (SVG) revs with real load
  progress, measured from `document.fonts` plus the first art decoding.
  - **LET IT RIP** is a button that also answers to Enter or Space. On touch, you can pull the ripcord.
  - The top fires across the screen with sparks and speed lines, and the gate panels burst apart.
  - Esc skips it. Reduced motion gets a fade. No-JS hides the gate, as today.
- **Spin gauge** (`shell/SpinGauge.tsx`): after the splash, the top parks bottom-right.
  - Its spin follows scroll speed, and its ring fills with reading progress.
  - Pressing it relaunches the top and scrolls to the top. Its label reads "Back to top, 40% read".
- **Slash transition** (`shell/SlashTransition.tsx`): Edgerunners' diagonal slash. A yellow blade with a hazard edge
  and speed lines sweeps across the screen, the route changes, and it sweeps out. Reduced motion gets a crossfade.
- **Splash** (`Splash.tsx`): a full-bleed ink panel with a screentone gradient and live speed lines (canvas, "boiling"
  at 12 fps like hand-drawn lines) that converge on your pointer.
  - The name inks in stroke by stroke (SVG), then fills yellow with a cyan offset like a cyberpunk logo. A small
    katakana reading sits under it.
  - Glass CTAs.
  - Scrolling pins the splash and scales it into **panel 1 of a four-panel page**. Panels 2–4 ink in with
    `hero_copy`: a narration box, a balloon, and a final beat landing with an impact frame.
  - Reduced motion lays out the page statically.
- **Rounds** (`Rounds.tsx`, `rounds.ts`): one manga page per security practice.
  - **THE HIT:** a red slanted panel with the attack scenario and punch speed lines.
  - **THE COUNTER:** the real control stages (proxy, then server action, then RLS) block in sequence, with an impact
    frame.
  - **RESULT:** the outcome, the detail, and a "See it in {project}" link.
  - A bell title card sits between rounds.
  - A boxing scorecard (R1–R4) jumps between rounds.
  - Normal scrolling with entrance choreography; no scroll-jacking.
- **Deck** (`Deck.tsx`, `Card.tsx`, `SummonSheet.tsx`, `card-model.ts`): five original trading cards in a fanned hand.
  - **Card face:**
    - name bar
    - emblem in the project's accent
    - art: the real capture printed as cyan/black halftone
    - type line: `[ {context} ]`
    - effect box: the tagline
    - two real `stats` where ATK/DEF would sit
    - set code: the existing write-up ID
    - holo seal
  - **Card back:** an original vortex design.
  - Hover or focus lifts a card. Its foil follows the pointer (the poke-holo CSS technique: pointer variables,
    layered gradients, blend modes) and the art develops to colour.
  - Click or Enter **summons** the card: it flies to centre, flips, and an impact frame fires. A summon sheet then
    shows context, my role, the stats and links ("Read the chapter", Visit, Source).
  - Esc returns the card to the hand. Arrow keys move along the hand.
  - Phone: a swipeable row of cards; tapping one opens the sheet from the bottom.
  - **Rarity comes from real fields:**
    - an award gets gold foil
    - "New" gets prismatic foil
    - anything else finished gets the standard cyan holo
    - "In progress" or "In development" gets a **pencil-sketch card** (unfinished art, drawn with an SVG
      edge-detect filter)
- **Attack surface** (`SurfacePanel.tsx` wraps the unchanged `SurfaceMap`): a chapter title and a HUD frame with
  chamfered corners. Its CSS is ported from `forge.css` (lines 1096–1365) onto the new tokens.
- **Volumes** (`Volumes.tsx`): a shelf of 8 volume spines (Vol. 1–8).
  - Each spine shows the organisation as vertical text, the role, and the period. Spine colour follows the kind:
    work yellow, education cyan, activity white, credential red.
  - Focus, hover or tap slides a volume out to its cover (role, org, period, location) and back-cover blurb (summary,
    highlights, statement).
  - One volume is open at a time, and the current role is open by default.
  - Keyboard uses roving focus. On phone, the shelf scrolls sideways with the open volume below it.
- **Wanted** (`Wanted.tsx`): a yellow paper poster in black ink.
  - **WANTED** heads it, with "ON-SITE OR REMOTE" in place of "dead or alive".
  - A photo frame shows a halftone silhouette stamped **IDENTITY REDACTED**.
  - The name, **BOUNTY** (`availability`) and `availability_detail`.
  - **REPORT SIGHTINGS TO** shows the email, a Copy button (announced via aria-live) and "Open the full poster", which
    links to /contact.
  - The poster sways slightly toward the pointer on its pin.
  - Below it, the footer reads "To be continued…" and holds Specs, Résumé, GitHub and LinkedIn when set, the theme and
    probe switches, and ©.
- **Chapter**, the project page (`Chapter.tsx`, replacing `ProjectPage.tsx`'s layout):
  - A title page: chapter number, a huge title, the summoned card and the tagline as narration.
  - Then panel pages: The problem; How it works (steps as numbered panels); By the numbers (stats set like SFX);
    The counter (`security_note`); Credits (my role and team, like manga staff credits); Gallery (captures develop
    from tone to colour); Afterword (learnings); Next chapter (the next card).
- **Kit** (`kit/`): Panel and PanelGrid, screentone classes (four densities plus gradient tone), SpeedLines (canvas,
  radial or parallel, pauses offscreen), Impact (a one-flash overlay: invert, red burst, 2-frame shake; never more
  than one flash), Sfx (decorative kana plus a small English caption, `aria-hidden`), Balloon, Glass (Liquid-Glass
  style blur and saturate, with SVG refraction where Chromium supports it), InkTitle (stroke draw, then fill),
  Chamfer frame, and Glitch (a short slice and RGB split, only in transitions).

## Type, motion, accessibility
- **Type:** Dela Gothic One for titles, the name, SFX and the poster (it includes kana); Chakra Petch for HUD labels,
  buttons and numbers (tabular figures), as a free stand-in for Edgerunners' Blender Pro; Inter for reading (SF Pro's
  open cousin, identical on every OS). All three are self-hosted with @fontsource.
- **Motion:**
  - ink-in 400–600 ms ease-out
  - impact 180 ms
  - island springs
  - slash 280 ms in and 360 ms out
  - speed-line boil at 12 fps
  - holo lerp 0.12
  - only `transform`, `opacity` and `clip-path` are animated
- **Reduced motion:** no shake, flash, boil or tilt; content still shows.
- **Accessibility:** cyan 2 px `:focus-visible` rings, hit targets of 44 px or more, aria-live for Copy and the
  island chapter, `touch-action: manipulation`, and links are always `<a>`.

## Files
**[NEW]**
- `src/components/manga/kit/`: Panel, SpeedLines (+ `speed-lines.ts`), Impact, Sfx, Balloon, Glass, InkTitle
- `src/components/manga/shell/`: Island, SeaChart, LaunchGate (+ `launch.ts`), SpinGauge, SlashTransition, Footer
- `src/components/manga/`:
  - Splash (+ `splash-text.ts`), Rounds (+ `rounds.ts`), Deck, Card, SummonSheet (+ `card-model.ts`)
  - SurfacePanel, Volumes, Wanted, Chapter, NotFound
  - `copy.ts`, `gsap.ts` (moved from forge), `manga.test.ts` (tests for the pure logic)
- `src/app/(site)/manga.css`: tokens (dark and light), the kit, all sections, the ported attack-surface and net CSS,
  and print styles
- `docs/manga-revamp/task.md`, written after approval

**[MODIFY]**
- `src/app/(site)/layout.tsx`: import `manga.css` instead of forge, evidence and atelier
- `src/components/site/SiteShell.tsx`: Island, LaunchGate, SlashTransition, SpinGauge, and **NetLayer mounted again**
- `src/app/(site)/page.tsx`: the new section order
- `src/app/(site)/contact/page.tsx`: the poster and form
- `src/components/specs/SpecsPage.tsx`: the new footer and data-sheet styling
- `src/components/project/ProjectPage.tsx`: now renders Chapter
- `src/app/not-found.tsx`: "Chapter not found"
- `src/components/net/NetLayer.tsx`: `SIGNAL` changes to `[0, 240, 255]` (one line)
- `src/lib/accents.ts`: neon project accents (see my calls)
- `package.json`: add `@fontsource/dela-gothic-one` and `@fontsource/chakra-petch`; drop `@fontsource-variable/geist`
  if nothing else uses it
- `DESIGN.md`, `PRODUCT.md`, `CREDITS.md` (font licences)

**[DELETE]**
- `src/components/forge/**` (28 files, including `forge.test.ts`)
- `src/app/(site)/forge.css`, `evidence.css`, `atelier.css`
- `public/studio/**` (13 MB of Forge renders, unused afterwards)

A snapshot is taken first: `../portfolio-snapshots/2026-11-05-before-manga.tar.gz`.

## Verification
- `npm test`, `tsc`, lint with 0 errors, and a production build.
- Headless Chrome on :3002 at 1440×900, 1440×790, 390×844, reduced motion, light theme and no-JS. Target: 0 CSP
  violations, 0 console errors, 0 failed requests.
- **Interaction probes:**
  - gate launch and skip
  - island (Esc, focus trap)
  - deck (holo, keyboard, summon, close, chapter link)
  - rounds scorecard
  - volumes roving focus
  - poster Copy
  - spin gauge (progress, back to top)
  - theme and probe switches
  - slash transitions
  - attack-surface trace
- Frame times while scrolling the splash and the deck.
- impeccable `detect` and a finish review. Protected files byte-compared against the snapshot.
- A contact sheet of screenshots for you.

## My calls (please check)
1. **Fonts:** as above, with Inter over the SF system font so Windows and Android look the same.
2. **Card art:** real captures printed as halftone that develop to colour.
3. **Rarity:** taken from real fields, as above, so This portfolio and SaathiFly appear as sketch cards.
4. **Round attack lines:** new copy written as scenarios, not incidents, e.g. "A stolen password reaches the admin
   login." It is editable in `manga/copy.ts`.
5. **Poster photo:** no portrait exists, so the frame reads IDENTITY REDACTED (a privacy joke). Send a photo and it
   goes in the frame.
6. **Project accents go neon** so the surface traces and card emblems fit the palette: Hush `#B84DFF`, Alivio
   `#39FF88`, SpatialSurge `#8FA8FF`, SaathiFly `#FF8A00`, Portfolio `#FCEE0A`. Say no and they stay as they are.
7. **Gate:** on every full load, as now. Japanese appears only in decorative SFX and the name reading
   (シャンムク・チャヴァクラ), always with an English caption.
8. **Delete `public/studio`:** the snapshot keeps a copy.
