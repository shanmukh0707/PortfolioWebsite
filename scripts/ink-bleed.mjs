// Draws the work scenes' ink-drop reveal as a mask sprite: ink lands in three drops and bleeds outward through the
// paper's grain until the whole frame is soaked. Each frame soaks the same share of the paper (Work.tsx sets the pace
// and blends each frame into the next, so the spread is smooth), laid out in a grid, left to right then down.
// Usage: node scripts/ink-bleed.mjs <out.png> [frames=32] [width=384] [cols=4] [seed=7],
// then: cwebp -q 80 -alpha_q 50 -alpha_filter best out.png -o public/ink/bleed.webp
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const puppeteer = createRequire(import.meta.url)("puppeteer-core");
const [,, out, frames = "32", width = "384", cols = "4", seed = "7"] = process.argv;
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
const p = await b.newPage();
const png = await p.evaluate((N, W, C, S) => {
  const H = Math.round((W * 1656) / 2560);
  // Seeded value noise and fbm.
  const hash = (x, y) => {
    let h = (x * 374761393 + y * 668265263 + S * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), bb = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (bb - a) * u + (c - a) * v + (a - bb - c + d) * u * v;
  };
  const fbm = (x, y, o = 5) => {
    let s = 0, amp = 0.5, f = 1;
    for (let i = 0; i < o; i++) { s += amp * noise(x * f, y * f); f *= 2.03; amp *= 0.5; }
    return s;
  };
  const asp = W / H;
  // Where the ink lands (x, y in 0..1) and when, as a share of the run.
  const drops = [[0.36, 0.44, 0], [0.76, 0.66, 0.16], [0.58, 0.14, 0.3]];
  const t = new Float32Array(W * H);
  let max = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x / W, ny = y / H;
    // The grain the ink follows: warp the distance field so the front creeps unevenly.
    const wx = nx + (fbm(nx * 3.1, ny * 3.1) - 0.5) * 0.22;
    const wy = ny + (fbm(nx * 3.1 + 17, ny * 3.1 + 9) - 0.5) * 0.22;
    let m = Infinity;
    for (const [dx, dy, st] of drops) m = Math.min(m, st + Math.hypot((wx - dx) * asp, wy - dy));
    // Fine fibres at the edge: the dry-brush break-up of a bleeding front.
    m += (fbm(nx * 38, ny * 38, 3) - 0.5) * 0.07;
    t[y * W + x] = m;
    if (m > max) max = m;
  }
  const R = Math.ceil(N / C);
  const c = document.createElement("canvas");
  c.width = W * C; c.height = H * R;
  const x2 = c.getContext("2d");
  const img = x2.createImageData(W * C, H * R);
  const soft = 0.03;
  // Each frame adds the same share of soaked paper, so the pace is set by the easing in Work.tsx alone.
  const order = Float32Array.from(t).sort();
  const share = (q) => order[Math.min(order.length - 1, Math.floor(q * (order.length - 1)))] / max;
  for (let k = 0; k < N; k++) {
    const q = k / (N - 1);
    const T = k === N - 1 ? 1 + soft * 3 : k === 0 ? 0 : share(q) + soft * q * 1.5;
    const ox = (k % C) * W, oy = Math.floor(k / C) * H;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = Math.max(0, Math.min(1, (T - t[y * W + x] / max) / soft));
      const o = ((oy + y) * W * C + ox + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = 255;
      img.data[o + 3] = Math.round(a * 255);
    }
  }
  x2.putImageData(img, 0, 0);
  return c.toDataURL("image/png");
}, +frames, +width, +cols, +seed);
writeFileSync(out, Buffer.from(png.split(",")[1], "base64"));
await b.close();
console.log("ok", out);
