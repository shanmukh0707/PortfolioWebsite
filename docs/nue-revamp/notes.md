# Nue revamp (2026-11-06)

The user asked for an overall revamp replicating the best manga-inspired site found, via REA, using my recommended
choices without another question round. They asked to keep the pen-stroke loader and the pointer, and to drop the
halftone dots ("hard to read").

## Reference: nues-exorcist.com (TV anime "Nue's Exorcist")
Chosen over chainsawman.dog, lookback-anime.com, bleach-anime.com, jujutsukaisen.jp, kaiju-no8.net, sakamotodays.jp,
vinlandsaga.jp, theribbonhero.com, lona-animation.com, phanbus-anime.jp, thunder3-anime.com, gachiakuta-anime.com and
aldermare.netlify.app. It's black, crimson and white, readable, cinematic, and named among 2026's best-designed anime
sites (イロコト note retrospective).

## REA evidence
- **Static analysis:** `rea-agents@6.7.0 analyze-javascript-application` over the downloaded app.bundle.js,
  lib.js and app.css.
  - Evidence ID: `ev_f2d679b2c1f4c40be561d6dac861ead89817416b28e29999b234c1be0c5cf432`.
  - 385 modules, 2 files parsed, 0 parse failures. The bundles were parsed, not executed; the inline script in
    index.html was not analysed.
- **Libraries, observed at runtime** (headless Chrome globals): gsap, ScrollTrigger, THREE, Lenis.
  - Canvases: `vanta-canvas` (smoke background) and `p-index-character__canvas` (WebGL ink wipe).
  - One `<video>`: video_introduction.mp4.
- **Fonts:** Cormorant Infant, Noto Serif JP 300/500, Noto Sans JP. Body background rgb(18,18,18).
- **ScrollTriggers found in app.bundle.js:**
  - Hero layers scrub from top to bottom, 1.2 s.
  - The `.p-index-introduction__track` scrubs and toggles `is-introduction-passed` at 250/300.
  - Per-element movies have a start offset.
- **Sections** (scroll reel at 800 px steps, 32 frames): hero, introduction, movie, story, character, cast, staff,
  news, comic, share.
  - **Hero:** layered key visual (bg / effect01 / character / effect02) with parallax, vertical catch copy.
  - **Introduction:** logo, then a brush kanji in smoke, then kana letterforms as a window onto footage, scaling up to
    fill the screen.
  - **Story:** full-bleed stills, Mincho lines and a red ink vignette.
  - **Character:** flat colour fields, a giant kanji name, line-art behind, and ink-edge floods between characters.
  - **Cast/staff:** a centred name grid with small "comment" buttons.

## Mapping
| Reference | Portfolio |
| --- | --- |
| vanta smoke | `Smoke.tsx`: raw WebGL fbm smoke, half-res, 30 fps, paused when hidden |
| layered hero + vertical catch | `Hero.tsx`: red brush slash / name / ink flecks, pointer + scroll parallax, vertical "Secure by design." |
| brush kanji, then kana window | `Intro.tsx`: the SC pen strokes draw, then BREAK becomes a window onto the projects (black and white), grows to fill the screen, then "I build products… and then try to break them." |
| character scenes + ink wipe | `Work.tsx`: sticky scenes on blood / bone / charcoal fields, outlined giant name, torn ink edge (`public/ink/edge.svg`) flooding over the previous scene |
| story passages | `Security.tsx`: centred passages, the attack as italic narration, a red defence line |
| movie frame corner sparkles | the attack surface framed by red corner marks |
| cast / staff grid + comment | `Experience.tsx`: credits grid, "Detail" opens a native `<dialog>` |
| news / share buttons | `Contact.tsx`: wide outlined buttons |
| header (vertical logo, diamond menu, X/YouTube bottom left) | `Island.tsx`: SC + vertical name, a diamond toggle, GitHub/LinkedIn bottom left, a full-screen index |

**Kept:** the pen-stroke loader, the probe pointer and network, the theme switch, the attack surface, CSP, admin and
data.

## Round 2 (2026-11-06, the user's feedback)
- **BREAK was hard to read, and the projects behind the line looked blurry.** The word is now solid bone. Red cracks
  run out from its middle as it grows, it fills the screen as a cracked page, and the line lands on it over a soft
  clearing. There's no project footage any more.
- **"Something better than the red line" in the hero.** A blood-red ensō (`ENSO_*` in ink-shapes.ts) paints itself on
  after the loader, dry-brushed at its tail, and turns slowly with the scroll.
- **Menu back to a road map, with Hajime no Ippo hints.** `shell/Menu.tsx` shows the six sections as stops on a road
  climbing left to right. Each stop is an original championship-belt drawing (`shell/Belt.tsx`), one grade up from
  the last: Rookie, Rookie king, National, Regional, World, Undisputed. Stops already passed turn red. Phones get a
  vertical road.
- **Work captures shouldn't be plain rectangles.** Each capture is seen through one dry-brush sweep
  (`public/ink/brush.svg`). The sweep paints across as the capture rises into view, and the picture drifts inside it
  with the pointer.
- **Generator:** `scripts/ink-shapes.py` (seeded) writes ink-shapes.ts and brush.svg.

## Round 3 (2026-11-06, the user's feedback)
- **Security's "timeline" replaced.** `Rings.tsx` draws defence in depth: the protected centre ("Held") with one ring
  per guard, labelled along its top. On reveal the rings draw from the outside in, the attack shoots in from the left
  and breaks on the outer ring, and the centre lights. Side-by-side guards share a ring.
- **Loader no longer repeats the SC.** Blood-red ink rises behind a torn, sloshing surface with a large counter (the
  real progress). When it's full, the screen drains upward behind a torn edge (`public/ink/edge-down.svg`). The SC
  pen strokes appear only in the introduction now.
- **Keyword.** BREAK became **SECURE** (the "Secure by design." line).
  - **What fills it:** text masks usually show video or photos ([Framer](https://www.framer.com/marketplace/components/text-video-reveal/),
    [Webflow](https://webflow.com/made-in-webflow/website/text-masked-video-scroll-animation)). Here the word is cut
    out of this site's real security settings (headers from next.config.ts and the proxy, the admin's aal2 checks,
    the projects' controls), set as red mono type on bone that drifts slowly. It's crisp at any zoom; the cracks are
    removed.
- **Hero background.** The ensō is gone. `InkField.tsx` is a raw WebGL ink-in-water field of blood-red plumes, densest
  low and right; the pointer stirs it, harder the faster it moves. It fades in after the loader.
- **Belts.**
  - *Decision:* the copyrighted anime and manga images were not pulled, since publishing them on the site would
    infringe.
  - *Instead:* `shell/Belt.tsx` is detailed original illustration. It has tooled leather (grain filter, stitching,
    gold studs), cast gold plates (bevels, rim beads, red enamel, a globe, laurels, rubies, crown) and stacked
    straps, in six grades.
  - *States:* belts you've passed or are on stay gold; the one you're on glows.
  - *Palette:* gold is the one deliberate exception to the palette, for accuracy.
- **Contact pizzazz.**
  - The section is a blood-red scene that floods in behind a torn edge, with a huge outlined "Let's talk —" marquee.
  - The address's brush underline inks in on hover, Copy stamps a "Copied" seal, and the buttons lean toward the
    pointer.
  - The footer and the contact page's form tear back in charcoal.

## Round 4 (2026-11-06, the user's feedback)
- **Project previews.** Product shots, not cropped screenshots: each project's real screens sit in a drawn laptop and
  phone (SpatialSurge, a headset app, gets its floating panels instead of a phone). They rise in as the scene arrives
  and turn toward the pointer; the phone, nearer, moves more. `WorkData.phone` and `extras` come from `projectMedia`.
- **Security.** Now a boxing ring that you scroll through sideways (this is where the Hajime no Ippo nod lives).
  - The section pins and the four practices are rounds along one ring: three ropes run the whole way (the middle one
    red), with corner posts and turnbuckles between rounds.
  - In each round, "Round N" is set huge in outline behind it. The attack lands like a punch, the guards block it one
    by one with a red flash, and a "Held" verdict stamp closes it.
  - Phones and reduced motion stack the rounds, with the ropes as a rule above each.
- **Road map.** The tier titles are removed. The stops are real photographs of islands taken from the ISS (NASA,
  public domain, credited in CREDITS.md, self-hosted in `public/road/`), shown in black and white with the current
  island inked red: a voyage, island to island (the One Piece nod). Anime and manga artwork itself stays off the site
  (copyright).

## Round 5 (2026-11-06, the user's feedback)
- **Project visuals.** The laptop-and-phone layout is gone. Each project is a 3D manga volume (tankōbon): the cover
  art is its real phone screen, with the title, a red "Vol. 0N" roundel, my name as author and a red obi band
  carrying its standing. The spine (number, vertical title, initials) and the page edges show as it turns. It slides
  out spine-first as the scene arrives and turns toward the pointer.
- **Road map images.** The NASA islands "made no sense". The stops are now public-domain ukiyo-e prints (Kuniyoshi,
  Hokusai, Hiroshige; credited in CREDITS.md), read as one journey:
  - the hero appears (intro), the cooper builds (work), the warrior stands guard (security);
  - the skeleton spectre is the monster (attack surface), travellers set out (experience), and Red Fuji is the
    summit (contact).
- **JoJo nods**, original only: a menacing ゴゴゴ drawn as strokes beside the stop you're on, and a "To be continued"
  arrow under it. No JoJo artwork is used (copyright).

## Round 6 (2026-11-06, the user's feedback)
- **Books and prints rejected.**
  - *Projects:* each project is now a key frame (genga). Its real screen is traced into ink line art
    (`scripts/genga.mjs`, a Sobel trace, saved in `public/genga/`) in the scene's own ink, marked like an animation
    cut (cut number, registration crosses). Pointing at it colours it in: the real screen paints in under the lines,
    left to right. On touch it colours in as the scene arrives.
  - *Road map:* the stops are spinning steel balls (original drawings, after Steel Ball Run's Spin). Their grooves run
    round the middle, the current ball spins hard and glows red, and hovering spins one up. The golden rectangle and
    its spiral, the Spin's geometry, sit faint behind the road. The prints, ゴゴゴ and "To be continued" arrow are gone.

## Round 7 (2026-11-12, the user's feedback)
- **Work captures, no hover.** The key frame's line art inks in as it rises; once most of it is in view, ink drops on it
  in three places and bleeds the real screen in under the lines (24 frames on twos, `public/ink/bleed.webp` from
  `scripts/ink-bleed.mjs`) while the camera eases back. It replays each time the scene arrives from below.
- **Security: the boxing ring is gone; it's bleed-through now.** Calligraphers put interleaf sheets between pages so
  ink can't soak through: defence in depth, in paper. Each attack is a stack of sheets (attack on top, one sheet per
  guard, side-by-side guards sharing one, what it's after last). The ink lands and blooms on the top sheet; scrolling
  lifts the sheets off one by one, the stain smaller on each, until the last comes up clean and a red seal stamps it
  "Held". Labels read "Attack N of 4". Phones, short windows, reduced motion and no-JS get the stacks laid out flat.

## Round 8 (2026-11-13, the user's feedback)
- **Bleed-through rejected: the sheets were hard to tell apart.** Security is now a brush running dry
  (`Security.tsx`, `dry-brush.ts`). Each attack is one stroke of red ink drawn down the page to a reading line as you
  scroll. Every guard is a solid band cut from the ground, so the stroke passes behind it and comes out thinner and
  streakier (flying white, hihaku); it dies before the inverted plate of what the attack is after, which is then
  sealed "Held". All the guards are visible at once, one under another, so each one's effect can be compared.
  The stroke is painted per bristle on a canvas against the bands' real positions (repainted on resize and font load);
  reduced motion shows it finished, no-JS shows the bands, plate and verdict as a list.

## Round 9 (2026-11-13, the user's feedback)
- **Hero ink missing.** In development React mounts effects twice; the cleanup between called `loseContext()` on the
  same canvas, so the second mount got a dead context (InkField and Smoke both). They now free the GPU only once the
  canvas has left the page.
- **Security stroke more prominent, labels smaller.** The stroke now owns a wide strip in the middle and is drawn in
  front (a solid wet body under fine hairs, a rounded angled landing); each guard is a thin line across it that cuts
  it, named beside it on alternating sides. The plate sits under the stroke with the seal beside it. Attacks with
  fewer guards get a longer first wet stretch. Phones: stroke down the left, names to its right.
- **Road map without the steel balls.** The road is one brush stroke (the same brush), wet up to the section you're
  on and drying ahead; each stop is a square seal stamped on it with its number (bone for here, red outline for
  passed, faint ahead), names above and below in turn. The golden spiral is gone with the balls. Opening the menu
  draws the road and stamps the seals in order. Phones: road down the left.

## Round 10 (2026-11-13, the user's feedback)
- **Road map rejected → the cut sheet.** The menu is the site's cut sheet (after the storyboard/ekonte row, where every
  cut carries its duration): one row per home section with its cut number, name, a stage direction for what happens
  on screen, its running time (reading time measured from the page, 230 wpm) and a bottom rule that fills red as far
  as you've actually read that cut (kept for the visit in sessionStorage). The cut you're in is marked "Now" with a
  playhead. Sections are re-measured whenever the page height changes (the introduction pins after load).
- **Security stroke bigger, words smaller.** Strip up to 640px (brush ~400px), rows taller, guard names 17–21px,
  plate name 20–26px, title 26–40px. The brush lands on an angle with a ragged edge; its wet body thins sooner, so the
  first guard's bite shows.
- **Smoother ink reveal on the work captures.** The sprite is now 32 frames of equal coverage in a 4×8 grid
  (`scripts/ink-bleed.mjs`); Work.tsx plays it with rAF, blending each frame into the next on a temporary second copy
  of the screen, eased over 1.7 s, and fades the line art in step (--wash). It waits for the screen and the mask to
  decode first and starts a little earlier in the scene's arrival. Measured in Chrome: 60 fps, no frame over 33 ms.

## Round 11 (2026-11-13, the user's feedback)
- **Cut sheet rejected → lantern path** (picked from three rendered mockups: lantern path, rail line, sea chart). The
  road map is a path climbing through ink-wash ridges (seeded overlapping peaks, misted, faded at the edges), drawn to
  the map's real size. Each section is an original stone lantern (tōrō); every section you've reached this visit keeps
  its lantern lit (sessionStorage), the one you're in burns and flickers, and the path is red as far as you've come,
  drawn leg by leg when the map opens. Phones: the lanterns down one path, red as far as you've come.
- **Security brush stroke "too thick and weird", but keep it as a timeline.** Now a real timeline: one centred column,
  a thin brush stroke (~30px) as the spine down its left, the attack where it lands, each guard a tick across it with
  its name beside, the stroke drying past each, and the seal stamped on the spine when it runs dry. Text is small
  (guards 18–21px). `drawDryBrush` takes a brush width and hair count.
