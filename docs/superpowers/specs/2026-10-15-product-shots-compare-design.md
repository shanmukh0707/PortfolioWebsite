# Product shots, the compare chart, and the detail pass: design

Approved on 2026-10-15 in chat, after a research pass over 16 sites (Nick Ho, Igloo Inc, Lusion, Huy Phan, NOTHIN',
Phantom, Cartier, Apple's iPhone and compare pages and others): Projects as **product shots**, Skills as a **compare
chart**, models from **Poly Haven CC0 scans + hand-built + the CC-BY MacBook**. Also: every 3D model extremely
detailed from now on; never let 3D cover titles or body text. The older pieces (cipher wheel, chip, case-study
MacBook) wait for the next iteration (the user asked to be reminded).

## Why

- The five worlds' models were flat (bubbles, a paper plane, panels, a browser, a map) and the giant titles sat
  under the 3D, so it covered them ("hard to read").
- The keyboard had the circuit board's problem: it looked bad and the skills were hard to trace.
- Research: the best sites keep text and 3D in separate zones, show one photoreal hero object per screen, and keep
  the project list visible; Apple's compare page is the clearest way to show which product has what.

## Built

- Projects (`components/product/`): three bands (name / stage / caption) per sticky chapter; the canvas only in the
  stage band. Hero objects: four phones (Silent Consensus), bill + scanned clipboard + scanned magnifier with a real
  lens view (Alivio), MR headset + the app's panels (SpatialSurge), MacBook + authenticator phone + three security
  layers (portfolio), boarding pass + passport + luggage tag (SaathiFly). Text on screens is the projects' own demo
  material.
- Skills (`components/compare/`): the chart (columns: projects then roles; rows: skills; cells: the matching tech
  entries), 3D heads over the columns, row and column tracing, two-column pickers on phones.
- Let's talk (`components/contact/`): the cable plugging into the dock, rebuilt in detail; no keyboard.
- Detail pass: ferrofluid hero (sharper Rosensweig peaks, capillary ripples, more studio light), the loader drop
  (extra lights for its peaks via a loader-only switch; the cursor is unchanged).
- Studio lighting: Poly Haven HDRI with the floor darkened and strip lights baked in at parse time (ready before
  any compile), one shared shadow light; shots preload on idle on wide screens; contact shadows pause off screen.

## Constraints kept

`src/proxy.ts`, `next.config.ts`, the admin panel and the Supabase model are byte-identical (checked against
`../portfolio-snapshots/2026-10-15-before-product-shots-compare.tar.gz`). Everything loads from this origin.
