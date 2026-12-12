# Round 11 — four changes (2026-10-25)

Direction approved by user this session:
- Crown jewels → **Live fire** console (every control runs something real).
- Work tab Ippo → **Dempsey roll turns** (afterimages on turn, impact flash + floor shockwave, idle ∞ with afterimages + pause).
- Remove the ↳ arrow from all titles (keep Instrument Serif, italic word, flip-in).
- Chip credentials-side stall fixed (not redesigned).
- Adhere to the pasted Web Interface Guidelines site-wide for new code.

## 1. Remove ↳ arrows (keep the dossier look)
- `site/Display.tsx`: treat ↳ as a normal space; render logical lines **inline** (stagger flip kept), drop `<Turn/>`, drop block/indent. Keep `displayLines` + test.
- `site/Hero.tsx`: remove `<Turn/>` in the name; `.hero-step` padding-left → 0 (name still two flush lines).
- `site/GlobalNav.tsx`: drop `<Turn/>` in gn-talk; keep "Let's talk".
- `ring/ProjectRing.tsx`: remove the inline ↳ svg before `rg-name` title.
- CSS: `.dl-line + .dl-line` indent, `.dl-turn`, `.hero-step` padding, `.gn-talk .dl-turn`, `.rg-turn` → remove/neutralize. Keep `Turn` export only if still used (it isn't → delete).

## 2. Chip stall (credentials side)
Cause (measured on clone): 250–300 ms GPU upload of the 2048px underside texture at the moment of flip (back-face culled until then → three uploads lazily on first draw facing camera).
Fix:
- `security/ChipCanvas.tsx`: in `onCreated`/first frame call `gl.initTexture(parts.underFace)` (+ lid/pkg/layer faces) to force upload during warm-up.
- Lower underside res: `makeUndersideFace` px 2048→1280 desktop / 1024→896 compact (text stays crisp; cuts decode+upload).
- Re-measure flip p95 on clone (target < ~40 ms frames).

## 3. Live fire (Crown jewels)
Keep `jewels.ts` data+attacks (tests green); ADD optional `probe` to each attack.
Verified real outputs (this origin + live Supabase, 2026-10-25):
- GET /rest/v1/admins (anon) → 200, body `[]`, content-range `*/0` (RLS: read own row only).
- POST /rest/v1/projects (anon) → 401 `permission denied for table projects` (grant revoked + RLS). Nothing persists.
- /admin → 307 → /login.
- Response headers present (CSP nonce, HSTS, XFO DENY, nosniff, referrer, permissions, COOP) — but DON'T duplicate the hero's header probe → use a JS-secret-scan instead.
New files:
- `security/sha256.ts` — pure JS SHA-256 (sync) for the worker + HMAC.
- `security/crack-worker.ts` → inlined worker source string (worker-src 'self' blob: OK). Two columns: plain-SHA target (cracks fast) vs keyed-HMAC target (never matches). Emits rate + found index.
- `security/live-fire.ts` — ProbeSpec types, runner registry (net fetch, AES-GCM demo, RS256 verify, worker orchestration), SUPABASE_URL/ANON from lib/env.
- `security/LiveFire.tsx` — console UI: jewel switch (asset tabs, keep), attack/probe list (left), response pane (right, aria-live polite, mono, tabular-nums, LIVE/RECORDED badge), layer chain lights to the stop layer. Keyboard operable, focus rings, reduced-motion = instant.
- `SecurityChapter.tsx`: swap `<Glass>` → `<LiveFire>`; update doc comment.
- Delete `security/Glass.tsx`, `security/crack.ts`, `security/crack.test.ts` (animation retired). Remove `.gl-*` CSS; add `.lf-*`.
Probes per jewel:
- hush: crack-race (live crypto), AES-GCM copy (live crypto).
- alivio: anon bill (recorded 302→sign-in).
- spatialsurge: forge key-pair token (live RS256 verify), repo scan (recorded).
- portfolio(This site): read admins (live), write projects (live 401), open /admin (live), scan shipped JS for secrets (live).
- saathifly: open ID file (recorded 403 private bucket), verify-with-someone-else's-ID (recorded admin review).
Guidelines: buttons keep label + show "Running…"/"Cracking…" spinner; aria-live polite; tabular-nums; worker off main thread; icons labelled; no dead zones; min-delay on spinner.

## 4. Dempsey roll turns (ring)
`ring-math.ts`: strengthen weave (bigger ∞), add `shockAt(t)`; afterimage lag schedule.
`ring-gl.ts`:
- Afterimage pass: when turning (|vel|/spin/step motion > thr), redraw front few slots K times at lagged positions with alpha falloff (zanzō trail) along the ∞.
- `uShock` (origin angle + progress) in FLOOR_FRAG → expanding bright ring on landing.
- Impact: reuse `flash` for a one-frame white pop on the landed card; stronger.
`ProjectRing.tsx`:
- Detect "landed a step" (front slot changed & settling) → set flash=1 + start shock timer.
- Idle: keep ∞ weave, add faint afterimages; add a **pause** control (guideline: autoplay >5s needs pause/stop/hide) that freezes the idle weave (not the whole ring). Store pref.
- Reduced motion: no afterimages, no shock, cuts.

## Verify (clone on :3002, headless M1)
- flip p95 frame time; crack race runs under CSP (worker blob ok, supabase fetch ok); probes return real output; CSP violations = 0 over full scroll; titles have no ↳; ring turn shows trail+shock; reduced-motion + no-webgl + no-js fallbacks; 1440×900, 1440×790, 390px.
