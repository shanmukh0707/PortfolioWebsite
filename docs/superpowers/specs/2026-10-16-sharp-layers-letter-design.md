# Sharp 3D, Skills by layer, and the sealed letter: design

Asked on 2026-10-16: the product-shot models were "wayyy too blurry"; the compare chart was "okay but leaves a lot of
blank space ... on first look it looks like i dont know anything", and its 3D heads were blurry too; the USB-C cable
plugging into a power bank to reveal Let's talk "just doesnt make sense". Chosen in one round of questions: the
**sealed letter**, **stack by layer**, and the older pieces' detail pass (cipher wheel, chip, case-study MacBook)
**later** (remind again next round).

## 1. Sharpness

- Root cause: every canvas renders on demand (`frameloop="demand"`), and drei's `PerformanceMonitor` counts frames
  per 250 ms window, so the pauses between scroll events read as a low frame rate. It declined to DPR 1 and, after
  three flips, locked there. On a 2× screen that halves the resolution in each direction.
- Replace it with one shared adaptive DPR (`three/dpr.ts`): start at the device ratio capped at 2, but at least 1.5
  (1× screens get supersampled); only frames that follow each other closely (continuous rendering) are measured; step
  down by 0.25 after a sustained stretch under 30 fps, floor 1.25 (1 on phones); step back up when it recovers.
- Textures: anisotropy 16 everywhere (three clamps to the GPU's maximum). The bill goes from 52 to 128 px/cm on wide
  screens, the lens's render target from 640² to 1280², phone screens from 760 to 1179 px wide (iPhone native),
  badges and printed travel faces doubled. The scanned clipboard moves to Poly Haven's 2k textures.
- Compare heads: supersampled (2× at least, 3× on 3× screens), a taller head row so each object is larger, nothing
  cropped. Their bill and travel prints use fewer pixels per centimetre (they are small), and every canvas uploads
  its textures one per idle moment before its first frame (the 2k scans no longer land in one long frame).

## 2. Skills: stack by layer

- Rows are the published skill groups from the admin (Languages, Frameworks, Data, Cloud and tools). Each cell lists
  everything in that column's stack that belongs to the row: a project's full tech list (versions and all), a
  role's skills named in its own text plus a `stack_<slug>` settings value (one entry per line; seeded in
  `content.ts` for Oracle, from the two internship projects, and TheCoderSchool, from its summary, so the database
  needs no change and the admin can override).
- An entry joins the group whose skill names it best (longest matching name; `OCI` = Oracle Cloud Infrastructure);
  entries no skill names are sorted by kind (language, framework, data, cloud or tool) into the group with that role.
- Each entry has a trace key (the skill name it matched, else the entry without its version). Hovering or focusing
  an entry lights the same key in every column and lifts those columns' objects; pressing a column name still pins
  it. Skills that no column uses drop out of the chart (they stay in the admin's list).
- Phones keep the two pickers.

## 3. Let's talk: the sealed letter

- Hand-built, extremely detailed: an A7 envelope lying back up (V flap with a gummed edge, a security-tint liner
  printed inside, cotton paper with fibre normal and roughness maps, real thickness and soft creases), an A7 cotton
  card with a letterpressed letterhead (the name) and a painted blue edge, a wax seal (irregular spilled rim,
  embossed monogram, glossy), and a brass seal stamp (turned walnut handle, brass collar and die).
- Scroll: the closed envelope slides into the light, its flap lifts and the card slides all the way out and is laid
  across the open flap (so the tint inside the envelope and the flap shows) while the camera eases in, then the
  contact arrives beside it (wide: words left, letter right; phones: words on top). The side and bottom flaps are
  cut so the shut flap covers the throat between them, like a real envelope.
- Buttons drive it: **Copy** presses the address onto the envelope's back as a return address (ink and deboss);
  **Email me** lays the card back in (0–0.8 s), shuts the flap, lowers the stamp onto a drop of wax, presses and lifts
  it (done by 2.4 s): sealed, and addressed if it wasn't. The mail app opens at once; the animation plays behind it.
  Leaving the stage resets the letter. The letter's textures are made one per idle moment from page load (wide
  screens) so the scene mounts without drawing them mid-scroll.
- Reduced motion: the same scene with cuts. No WebGL: the flat contact. The dock and cable code is removed.

## Constraints kept

`src/proxy.ts`, `next.config.ts`, the admin panel and the Supabase model stay byte-identical (new content is a
settings key with a seed fallback). Everything loads from this origin; no new CSP needs.
