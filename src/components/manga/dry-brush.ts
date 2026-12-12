/**
 * A loaded brush running dry. The stroke is drawn bristle by bristle: each bristle carries its own ink, loses a little
 * as it travels and a lot each time it passes behind a guard band, and stops marking when it's empty. Bristles empty
 * at different moments, so the stroke goes from a solid wet line to streaks of "flying white" (hihaku) to a few
 * scratches, and dies before it reaches the end. Pure apart from `drawDryBrush`, so the ink can be tested.
 */

export type StrokePlan = {
  /** CSS px of the strip the stroke runs down. */
  width: number;
  height: number;
  /** Guard bands as [top, bottom] in CSS px, top to bottom. */
  bands: readonly (readonly [number, number])[];
  /** Where the last ink runs out. */
  end: number;
  seed: number;
  /** Half-height of the clean cut each guard makes across the stroke, in CSS px (0: none). */
  cut?: number;
  /** How wide the brush is, in CSS px (default: most of the strip), and how many hairs it has. */
  brush?: number;
  hairs?: number;
};

export type Bristle = { off: number; load: number; tone: number; drains: number[]; tail: number };

const BRISTLES = 110;
/** Close reds, so the hairs read as one wet stroke rather than stripes. */
const TONES = ["#a8121d", "#9e111c", "#b0151f", "#8e0f18"];

/** mulberry32: small, seeded, good enough for brush hair. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The hairs of the brush: where each sits across it, how much ink it holds, and what each guard takes from it. */
export function bristles(plan: Pick<StrokePlan, "bands" | "seed" | "hairs">): Bristle[] {
  const r = rng(plan.seed * 9973 + 11);
  const n = Math.max(1, plan.bands.length);
  const count = Math.max(8, Math.round(plan.hairs ?? BRISTLES));
  return Array.from({ length: count }, (_, k) => {
    const off = k / (count - 1) - 0.5 + (r() - 0.5) * 0.035;
    // The hairs at the edge of a brush hold less, so the stroke narrows as it dries.
    const load = (0.85 + r() * 0.3) * (1 - 0.45 * (off * 2) ** 2);
    // Uneven shares that add up to (nearly) the whole load: some hairs are empty after the last guard, some keep a
    // trace that runs out in the last gap.
    const raw = Array.from({ length: n }, () => 0.55 + r() * 0.9);
    const sum = raw.reduce((a, b) => a + b, 0);
    const take = 0.62 + r() * 0.24;
    return {
      off,
      load,
      tone: Math.floor(r() * TONES.length),
      drains: raw.map((v) => (v / sum) * load * take),
      tail: 0.35 + r() * 0.65,
    };
  });
}

/** Ink left on one bristle at height y (0 = full load at the top, never below 0). */
export function inkAt(b: Bristle, y: number, plan: Pick<StrokePlan, "bands" | "end" | "height">): number {
  let ink = b.load - (y / Math.max(1, plan.height)) * 0.08;
  plan.bands.forEach(([top, bottom], i) => {
    if (y >= bottom) ink -= b.drains[i] ?? 0;
    else if (y > top) ink -= (b.drains[i] ?? 0) * ((y - top) / Math.max(1, bottom - top));
  });
  // With nothing left to soak it up, the brush only runs out over the last tenth.
  const last = plan.bands.length ? plan.bands[plan.bands.length - 1][1] : plan.end * 0.9;
  if (y > last) {
    // After the last guard what's left runs out over the final gap, sooner on some hairs than others.
    const span = Math.max(1, (plan.end - last) * b.tail);
    ink *= Math.max(0, 1 - (y - last) / span);
  }
  return Math.max(0, ink);
}

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Value noise in one dimension, for where a nearly dry hair skips. */
function noise1(x: number, seed: number) {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n: number) => {
    let v = Math.imul(n ^ seed, 2654435761) >>> 0;
    v = Math.imul(v ^ (v >>> 15), 2246822519) >>> 0;
    return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
  };
  const u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}

/** Paints the stroke into a canvas already scaled to CSS px. */
export function drawDryBrush(ctx: CanvasRenderingContext2D, plan: StrokePlan) {
  const { width: W, end, seed } = plan;
  const r = rng(seed * 7919 + 3);
  const hairs = bristles(plan);
  const amp = W * (0.06 + r() * 0.05);
  const turns = 1.1 + r() * 0.8;
  const phase = r() * Math.PI * 2;
  const tilt = (r() - 0.5) * W * 0.08;
  const swell = r() * Math.PI * 2;
  const brush = plan.brush ?? W * 0.62;
  // The landing: a broad brush comes down on an angle, one side touching first, its edge slightly ragged.
  const slant = (r() < 0.5 ? -1 : 1) * brush * (0.2 + r() * 0.1);
  const head = brush * 0.06;
  const lands = hairs.map((b) => slant * b.off + Math.abs(slant) * 0.5 + head * (b.off * 2) ** 2 + r() * brush * 0.04);
  const mids = plan.bands.map(([a, b]) => (a + b) / 2);
  const cut = plan.cut ?? 0;
  const hair = (brush / hairs.length) * 1.7;
  const step = 1;
  ctx.clearRect(0, 0, W, plan.height);
  for (let y = 0; y <= end; y += step) {
    // Each guard cuts clean across the stroke where it stands.
    if (cut && mids.some((m) => Math.abs(y - m) < cut)) continue;
    const t = y / Math.max(1, end);
    const cx = W / 2 + Math.sin(t * Math.PI * 2 * turns + phase) * amp * (0.4 + 0.6 * t) + tilt * (t - 0.5);
    // Pressure swells and eases along the stroke; the hairs draw together as the ink goes.
    let mean = 0;
    for (const b of hairs) mean += inkAt(b, y, plan);
    mean /= hairs.length;
    const press = 0.9 + 0.1 * Math.sin(t * Math.PI * 3 + swell);
    const spread = brush * press * (0.36 + 0.64 * Math.min(1, mean / 0.85));
    const at = (b: Bristle, k: number) => cx + b.off * spread + (noise1(y * 0.02, seed * 31 + k) - 0.5) * 1.6;
    // The wet body: while there's ink to spare it lies down as one solid sheet between the hairs that have landed;
    // it thins out as the brush dries, leaving only the hairs.
    const body = smooth(0.42, 0.95, mean);
    if (body > 0) {
      let lo = Infinity;
      let hi = -Infinity;
      hairs.forEach((b, k) => {
        if (y < lands[k] || inkAt(b, y, plan) < 0.45) return;
        const x = at(b, k);
        lo = Math.min(lo, x);
        hi = Math.max(hi, x);
      });
      if (hi > lo) {
        ctx.globalAlpha = 0.86 * body;
        ctx.fillStyle = "#a3111c";
        ctx.fillRect(lo + hair * 0.6, y, hi - lo - hair * 1.2, step + 0.6);
      }
    }
    for (let k = 0; k < hairs.length; k++) {
      const b = hairs[k];
      if (y < lands[k]) continue;
      const ink = inkAt(b, y, plan);
      if (ink <= 0) continue;
      // Flying white: as a hair dries it skips in long runs along the stroke, more and more of its length.
      if (ink < 0.85 && noise1(y * 0.012 + k * 5.1, seed + k) > ink * 1.15) continue;
      ctx.globalAlpha = Math.min(0.85, 0.3 + ink * 0.6) * (0.75 + 0.25 * noise1(y * 0.05, k + 99));
      ctx.fillStyle = TONES[b.tone];
      ctx.fillRect(at(b, k) - hair / 2, y, hair, step + 0.6);
    }
  }
  ctx.globalAlpha = 1;
}
