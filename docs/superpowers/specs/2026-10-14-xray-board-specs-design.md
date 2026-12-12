# X-ray projects, the board, Verify it yourself, Tech Specs: design

Approved on 2026-10-14 from the "Portfolio Directions" proposals (https://claude.ai/artifact/24j2dcD8J7ES8WQ1Cs86dE):
the user picked every recommended option. Studio graphite (the background) was already built on 2026-10-13.

## Intent

The homepage tells one story in materials: projects as X-ray glass, Experience as the chrome cipher wheel, Security as
the silicon chip, Skills as the circuit board that chip sits on, and Contact as the board's port. Bit's useful tools
come back without a character: the live header check lives where the security claims are made, and a Tech Specs
page gives recruiters the 30-second version.

## Constraints (unchanged from earlier rounds)

- `src/proxy.ts`, `next.config.ts`, the MFA admin panel and the Supabase content model stay byte-for-byte unchanged.
  Per-project design data lives in code (like `stage-config.ts` and the exhibits), not in the database.
- 3D works inside the CSP: textures drawn on canvases or loaded as images from `/public`, no CDN environment maps.
- Every 3D scene: warm first frame on mount, `resize={{ scroll: false, debounce: 0 }}`, invalidate when it comes on
  screen, renders only while on screen (see the 2026-10-13 wheel fix).
- Off-ramps: touch (taps, no hover), reduced motion (same scenes, every change a cut), no WebGL 2 (flat HTML),
  no script (static sections), forced colours.
- Facts come from the content (`content.ts`, case-study exhibits). Nothing invented: a project without a finding
  says what it was designed against.
- ORYZO rules: small caps for meta, dashed hairlines only inside lists, one filled button per section, no CSS
  shadows, one large sentence as the reading voice. Apple-dark palette on the graphite page.

## 1. Projects: X-ray scan (replaces the homepage MacBook)

A fixed scanner on the stage: two brushed-aluminium rails above and below the pane, and a scan head (a vertical
bar with a white light line) riding them. Each project arrives as a glass pane carrying its real capture
(`public/projects/<slug>/laptop.webp`, `laptop-sm.webp` on phones). Per project, three beats by scroll:

- Build: the interface, head parked at one edge.
- Scan: the head sweeps across; behind it the pane shows its X-ray, the system drawn in hairlines (nodes, links,
  dashed trust boundaries) on dark film. Directions alternate per project so the head never has to return.
- Break: a red ring pulses on one node and the text names the finding and its fix.

Between projects the pane slides out and the next slides in under the gantry. On fine pointers, hovering the pane
shows a small X-ray lens around the cursor at any beat. The text column keeps the chapter (counter, event, title,
tagline, one stat, Learn more, outside link) and adds one beat line that swaps Build / Scan / Break. The capsule
of project dots stays. After the last project the pane leaves and the scanner dims into Experience.

Per-project data (`xray/xray-config.ts`): nodes, links, zones, the finding node, the scan line and the break line,
sourced from `content.ts` and the exhibits (privacy wall, Blob URL fix, key-pair JWT, three aal2 layers,
default-deny rules). A project without an entry shows its capture and, for Break, its `security_note`.

Fallbacks: no WebGL keeps `FlatProjects`. Case-study pages keep their MacBook hero (out of scope).

## 2. Skills: the board (replaces the vault)

A matte-black circuit board. The Security chip sits in a socket in the middle; each skill is a labelled component
in one of four zones (Languages, Frameworks, Data, Cloud and tools), each with its name laser-etched on top and a
silkscreen designator. Copper traces run from the chip to every part. Beats by scroll:

- Arrive: the chip lowers into its socket as the camera pulls back to the whole board; the lights come up.
- Board: pick a project (the key list, as before) and its traces light in its accent colour with a wave from the
  chip out; pick a part and its traces light white and the projects that used it light in the list. Phones read
  the board in two beats (left half, right half).
- Travel: the camera glides along the board to the USB-C port at its right edge.
- Connect: a cable's plug slides in and seats, the port's LED lights, the camera pushes in, and the contact
  ("Let's talk.", availability, email line, actions) arrives.

The evidence model, selection and key list are the vault's, renamed for parts. Real DOM buttons sit over each part
(projected rects), so keyboard, screen readers and taps drive the 3D. No WebGL: the same lists as plain sections.

## 3. Verify it yourself (Security)

After the chip stage, still in `#security`: a "test report". One filled button, "Run the check", requests the page
again and reads its real response headers: CSP script policy with nonce and strict-dynamic, a fresh nonce per
request, object-src, frame-ancestors, base-uri, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP, and CSP
violations counted since load. Rows show pass, fail or info with one plain line each; the raw policy sits in a
disclosure. Idle state lists what will be checked. Works without WebGL; hidden without script.

## 4. Tech Specs page

`/specs`, Apple Tech Specs style: label column and dense content rows. At a glance (school, degree, location,
availability, contact links), Projects (one line each with stack, result, link to the case study), Experience,
Education, Credentials, Security practices, Skills (each item with footnote numbers linking to the projects that
used it). The global nav gets a Tech Specs link. Prints to a clean one-page PDF (print stylesheet: white paper,
black type, no chrome).
