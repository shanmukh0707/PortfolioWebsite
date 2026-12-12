# Hero, boot loader, Bit as tour guide, fluid flight (2026-10-08, as built)

Request: a hero before the projects (the earlier load-in film / lid / wallpaper hero had been removed as "useless"),
a cool first-load animation, Bit made useful as a tour guide while still roaming, smoother movement "especially
between pages", and a zip copy of the project. The first draft was reviewed by three critics (taste, technical, UX);
this is the version that shipped. Constraints unchanged: CSP / headers / admin / Supabase untouched (verified
byte-identical), Apple-dark, no "vibecoded" chips or glow blobs, one fact one home, every effect has an off-ramp.

## Persistent shell — `src/app/(site)/layout.tsx`, `components/site/SiteShell.tsx`

- `/` and `/projects/[slug]` live in the `(site)` route group; its layout renders the intro overlay first, then
  `SiteShell` (SmoothScroll + TourProvider + Companion + FluidCursor) around the page. Client navigations keep Bit,
  its WebGL canvas, the tour and the cursor mounted. Admin/login are outside the group.
- Content is loaded in the layout (no Suspense boundary: crawlers and no-JS visitors get the whole page).
- Lenis stays mounted under reduced motion (native wheel, jumps) so nothing remounts when the preference arrives.
- `SmoothScroll.tsx` `RouteSync`: links to another page (and the tour) call `beforeNavigate` (remember scrollY per
  URL in sessionStorage, drop any Lenis glide); after the new page commits a layout effect clears old perches,
  re-reads Lenis, restores Back/Forward positions (`history.scrollRestoration = "manual"`) and refreshes
  ScrollTrigger. A reload restores the saved position too.
- Internal links between pages are `next/link` (global nav from a case study, Bit's panel, bubbles, match results).

## Boot loader — `components/site/IntroLoader.tsx`, `lib/intro.ts`, `face.ts` (`setLoading`)

- First load of a browser session only (session cookie `intro`, read on the server; repeat loads render nothing).
- Black overlay; until scripts run a faint CSS dot row breathes where Bit's screen will be. Then Bit appears in the
  middle at 2.5× (its glass body a faint ghost until the 3D model is ready, then the 3D body fades in), its OLED
  drawing a one-dot progress line of the real loading (fonts + Bit's model; the GLB and screens keep loading after).
  At least 1.3 s, at most 3.6 s, both counted from navigation start.
- Done: the line collapses into the eyes as the screen powers on, Bit looks at you, blinks, happy; the overlay fades
  and Bit flies to its place (the hero on wide screens, its corner elsewhere) while the hero rises in (≤0.5 s).
- Off-ramps: any key or focus change ends it instantly; a click/wheel/touch hurries it; no-JS `<noscript>` style;
  9 s CSS fail-safe; hidden tab skips it; reduced motion = same beats as cuts.
- Bit's glass shaders compile with `gl.compileAsync` before the body is shown (no long first-frame stall).

## Hero — `components/site/Hero.tsx`

- The name set very large (two lines), `hero_copy` in the reading voice, `availability` (its one home now; Contact
  keeps location + local time), one filled button "Take the tour · 7 stops", and "Resume ↗".
- Wide + fine pointer: Bit lands at the end of the buttons (`.hero-bit` spot, ~1.6×), looks at the tour button when
  you hover/focus it, glances down after a few idle seconds. Phones: type only, Bit in its corner.
- The homepage nav shows "SC" (the name is right below). The stage's lights now come up the first time it's on
  screen. Hero text drifts up and fades as it leaves (held while focused).

## Bit's tour — `components/tour/{steps.ts,Tour.tsx}`, card in `Companion.tsx`

- Seven stops, visitor-paced, each line says how to use the part plus one action Bit does there:
  1 Projects ("What did I build?" → the showing project's role) · 2 Case studies ("Open this one" → client
  navigation into the case study, or "Skip") · 3 Inside a case study (on its own page) · 4 Experience ("30-second
  version") · 5 Security ("Check the headers") · 6 Skills ("Match a job post" → opens the vault doors) · 7 Contact
  ("Copy email", "Finish").
- Bit flies to each stop's perch and looks at its target; no callout lines. The card: small caps "n/7 · Title",
  the line, a result line for what the action did, the action (filled), Back, Next, ×. Keys on the card:
  → ← Esc. Focus moves to the card at start, returns to the section heading at the end.
- The tour follows the reader (scrolling into another section moves the card there, deferred and guarded against
  the tour's own scrolls); after two sections read that way it folds into a pill ("Tour · 4/7 · Resume").
- Phones/narrow: Bit stays docked, the card is a sheet along the top. Reduced motion: jumps.
- Bit's panel offers "Continue the tour (n/7)" / "End tour" while one runs; tucking Bit ends it; a stop's section
  offer counts as made.

## Fluid flight — `components/companion/flight.ts`

- Second-order dynamics (spring-damper) on x, y and size, run on GSAP's ticker after Lenis; retargeting keeps
  velocity. Hops bow into an arc measured along the line of travel (lands in ~0.5 s for 200 px, ~0.7 s for 800 px,
  ~2% overshoot), clamped on screen; perched follow is tight with a smoothed feed-forward of the perch's velocity.
- Banking from lateral velocity + acceleration (CSS), and the 3D body yaws/pitches with the flight.
- Missing perch: hold 1.5 s, then the right margin if there is one, then the dock. Old pages' perches are cleared.
- Size is a flight channel (boot 2.5×, hero ~1.6×); the canvas renders at a close-up dpr while large and R3F
  measures with `offsetSize` so the transform doesn't confuse it. The bubble flips below Bit near the top edge.
- A full reload mid-visit starts Bit where it was (sessionStorage, 8 s).
