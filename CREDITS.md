# Credits

## 3D model — public/models/macbook-rigged.glb, macbook-rigged.decoded.glb

- **Model:** "MacBook Pro M3 16-inch 2024" by **jackbaeten**
  (https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4)
- **License:** CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — attribution required.
- **Modifications (William Laverty):** materials recoloured to Space Black; lid/base
  geometry split at the hinge seam by connected component; lid reparented under a hinge
  pivot node (`LidPivot`) so it can be animated; screen panel isolated as node `Screen`;
  meshopt compression. See `scripts/rig-model.mjs`.
- `macbook-rigged.decoded.glb` is the package's `macbook-rigged.glb` with the meshopt compression layer decoded
  (`scripts/decode-model.mjs`), so a browser never has to compile the WebAssembly decoder the site's Content Security
  Policy does not allow. The current site does not load the model at runtime; it is kept for the render pipeline.

## Type

- **Dela Gothic One** by artakana (SIL Open Font License 1.1). Self-hosted: the Latin subset plus the three subsets
  holding the kana and the kanji the site sets (第 話 巻), copied from `@fontsource/dela-gothic-one` into `public/fonts/`.
- **Chakra Petch** by Cadson Demak (SIL Open Font License 1.1), self-hosted via `@fontsource/chakra-petch`.
- **Inter** by Rasmus Andersson (SIL Open Font License 1.1), self-hosted via `@fontsource-variable/inter`.
- **IBM Plex Mono** (SIL Open Font License 1.1), admin panel only.

## Images

- Project captures in `public/projects/` are screenshots of each project, taken with `scripts/capture-screens.mjs`.
  The portfolio's own `laptop.webp`, `laptop-sm.webp` and `phone.webp` were re-captured from this build on
  2026-11-05 (the splash after the launch).
- Card art in `public/cards/` is a centred 4:3 crop of each project's `laptop.webp` (`scripts/card-art.sh`).
- Everything else (the spinning top, panels, screentone, speed lines, the sea chart, the wanted poster and its
  silhouette, card frames and backs) is drawn in code: SVG, CSS and canvas, original to this site.
- The earlier studio renders and generated plates (`public/studio/`, removed 2026-11-05) are archived in
  `../portfolio-snapshots/2026-11-05-before-manga.tar.gz`; their sources and prompts remain in `scripts/render/`.

## Influences and trademark notes

- The manga mechanics are inspired by *Yu-Gi-Oh!* (trading cards), *Beyblade* (the launch and the spinning top),
  *Hajime no Ippo* (boxing rounds) and *One Piece* (the wanted poster and the sea chart). All art is original; no
  characters, logos, names or card designs from those works are used, and this site is not affiliated with or endorsed
  by their owners.
- Visual research (inspected headlessly in November 2026): *Cyberpunk: Edgerunners* (slash wipes, chamfered frames,
  the yellow and cyan palette), *Dandadan* (Dela Gothic One, glitch blocks), *Arknights: Endfield* (HUD labels,
  scanline glitch), *Persona 5 Royal*, *Zenless Zone Zero*, and Apple's iOS pages (glass controls, SF type rhythm).
- The card foil follows the technique popularised by simeydotme's `pokemon-cards-css` (pointer-driven gradients and
  blend modes), re-implemented here.
- "MacBook" and the Dynamic Island are Apple Inc.'s; they're referenced nominatively. This site is not affiliated with
  Apple Inc.

## Road map and key frames
- **Road map:** the steel balls and the golden spiral are original drawings, a nod to the Spin in Steel Ball Run
  (JoJo's Bizarre Adventure Part 7). No artwork from the series is used.
- **Work scenes:** each key frame (genga) is traced from the project's own screenshot by `scripts/genga.mjs`.
