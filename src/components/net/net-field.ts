/**
 * The live network behind the site, as pure functions so the drawing and the tests agree. Points drift slowly across
 * the screen; points near the pointer light up and lean away from it, and points close to each other are joined by
 * lines that fade with distance (after HackVector's background, reverse engineered: highlight = 1 − d / radius, push
 * = (radius − d) / radius × 0.02, a grid so each point only checks its neighbours, a cap on lines per point).
 */

export type NetPoint = { x: number; y: number; vx: number; vy: number; hl: number };
export type Link = { a: number; b: number; alpha: number };

/** One point per this many square pixels: about 90 on a laptop screen, fewer on a phone. */
export const AREA_PER_POINT = 14000;
export const LINK_DIST = 140;
export const MAX_LINKS = 3;
export const POINTER_RADIUS = 160;

/** A seeded generator, so the same screen always gets the same network (and the tests are repeatable). */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function seedPoints(w: number, h: number, rand: () => number, per = AREA_PER_POINT): NetPoint[] {
  const n = Math.max(12, Math.round((w * h) / per));
  return Array.from({ length: n }, () => {
    const a = rand() * Math.PI * 2;
    const speed = 4 + rand() * 8;
    return { x: rand() * w, y: rand() * h, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, hl: 0 };
  });
}

/**
 * One step of `dt` seconds: drift (wrapping round the edges), and the pointer's pull on what's near it. `shift` moves
 * every point up by that many pixels (the page scrolling past), wrapping too, so the network travels with the page.
 */
export function stepPoints(points: NetPoint[], dt: number, w: number, h: number, pointer: { x: number; y: number } | null, shift = 0, radius = POINTER_RADIUS) {
  const r2 = radius * radius;
  for (const p of points) {
    p.x += p.vx * dt;
    p.y += p.vy * dt - shift;
    let hl = 0;
    if (pointer) {
      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < r2 && d2 > 0.01) {
        const d = Math.sqrt(d2);
        hl = 1 - d / radius;
        // Lean away from the pointer, more the closer it is (HackVector's push, as pixels per second).
        const push = ((radius - d) / radius) * 22 * dt;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }
    // Light comes on quickly and fades slowly.
    p.hl = hl > p.hl ? hl : p.hl + (hl - p.hl) * Math.min(1, dt * 4);
    p.x = ((p.x % w) + w) % w;
    p.y = ((p.y % h) + h) % h;
  }
}

/** Lines between points closer than `dist`, at most `cap` per point, fading with distance; a grid keeps it linear. */
export function linksOf(points: NetPoint[], dist = LINK_DIST, cap = MAX_LINKS): Link[] {
  const cell = dist;
  const grid = new Map<string, number[]>();
  points.forEach((p, i) => {
    const k = `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)}`;
    const list = grid.get(k);
    if (list) list.push(i);
    else grid.set(k, [i]);
  });
  const count = new Array(points.length).fill(0);
  const d2max = dist * dist;
  const out: Link[] = [];
  points.forEach((p, a) => {
    if (count[a] >= cap) return;
    const cx = Math.floor(p.x / cell);
    const cy = Math.floor(p.y / cell);
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      for (let gy = cy - 1; gy <= cy + 1; gy++) {
        for (const b of grid.get(`${gx},${gy}`) ?? []) {
          if (b <= a || count[a] >= cap || count[b] >= cap) continue;
          const q = points[b];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 > d2max) continue;
          count[a]++;
          count[b]++;
          out.push({ a, b, alpha: 1 - Math.sqrt(d2) / dist });
        }
      }
    }
  });
  return out;
}

/** The `k` points nearest to (x, y) within `max`, closest first: what the probe reaches for. */
export function nearestPoints(points: NetPoint[], x: number, y: number, k: number, max: number): { i: number; d: number }[] {
  const max2 = max * max;
  const found: { i: number; d: number }[] = [];
  points.forEach((p, i) => {
    const dx = p.x - x;
    const dy = p.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= max2) found.push({ i, d: Math.sqrt(d2) });
  });
  return found.sort((a, b) => a.d - b.d).slice(0, k);
}

/** The closest point on a rectangle's edge to (x, y), and how far it is (0 inside). */
export function edgePoint(r: { left: number; top: number; right: number; bottom: number }, x: number, y: number): { x: number; y: number; d: number } {
  const cx = Math.max(r.left, Math.min(r.right, x));
  const cy = Math.max(r.top, Math.min(r.bottom, y));
  return { x: cx, y: cy, d: Math.hypot(cx - x, cy - y) };
}
