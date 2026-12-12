// Traces a capture into ink line art (white lines on transparent) with a Sobel pass in headless Chrome, for the
// work scenes' key frames. Usage: node scripts/genga.mjs <capture.webp> <out.png> [width=1400] [threshold=0.16],
// then: cwebp -lossless out.png -o public/genga/<slug>.webp
import { createRequire } from "node:module";
import { writeFileSync, readFileSync } from "node:fs";
const puppeteer = createRequire(import.meta.url)("puppeteer-core");
const [,, src, out, width = "1400", thr = "0.18"] = process.argv;
const b = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", args: ["--no-sandbox"] });
const p = await b.newPage();
const data = "data:image/webp;base64," + readFileSync(src).toString("base64");
const png = await p.evaluate(async (data, W, T) => {
  const img = new Image();
  img.src = data;
  await img.decode();
  const w = W, h = Math.round((img.naturalHeight / img.naturalWidth) * W);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
  const out = x.createImageData(w, h);
  for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
    const i = yy * w + xx;
    const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
    const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
    const m = Math.hypot(gx, gy);
    const a = Math.max(0, Math.min(1, (m - T) / (T * 1.4)));
    out.data[i * 4] = 255; out.data[i * 4 + 1] = 255; out.data[i * 4 + 2] = 255; out.data[i * 4 + 3] = Math.round(a * 255);
  }
  x.putImageData(out, 0, 0);
  return c.toDataURL("image/png");
}, data, +width, +thr);
writeFileSync(out, Buffer.from(png.split(",")[1], "base64"));
await b.close();
console.log("ok", out);
