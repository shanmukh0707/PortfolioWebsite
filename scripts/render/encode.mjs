// Denoises the path-traced renders (ffmpeg) and writes the web versions (sharp) to public/studio/.
//   node scripts/render/encode.mjs
// Stills: AVIF + WebP at two widths. Film: denoised across frames (hqdn3d), WebP per frame. Depth: small WebP.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const IN = path.join(root, "scripts/render/.out/final");
const OUT = path.join(root, "public/studio");
const TMP = path.join(root, "scripts/render/.out/denoised");
const selected = new Set(process.argv.slice(2));
const sharp = (await import(pathToFileURL(path.join(root, "scripts/render/node_modules/sharp/dist/index.cjs")).href)).default;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const SHAPES = { wide: [800, 1600], square: [800, 1600], tall: [800, 1600] };
const STILLS = {
  rear: "wide", manifesto: "wide", experience: "wide", panelAvailable: "wide", panelSpecs: "wide", contact: "wide",
  stepAppsec: "square", stepCrypto: "square", stepHardening: "square", stepThreat: "square",
  statement: "tall", projHush: "tall", projAlivio: "tall", projSpatial: "tall", projSaathi: "tall", projPortfolio: "tall",
};

const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args]);

async function still(name, shape, from = name) {
  const src = path.join(IN, `${from}.png`);
  if (!fs.existsSync(src)) return console.log("missing", from);
  const clean = path.join(TMP, `${from}.png`);
  if (!fs.existsSync(clean) || fs.statSync(clean).mtimeMs < fs.statSync(src).mtimeMs) ff(["-i", src, "-vf", "nlmeans=s=3.5:p=7:r=15", clean]);
  const metadata = await sharp(clean).metadata();
  if (metadata.width < SHAPES[shape][1]) throw new Error(`${name}: ${metadata.width}px source is too small; render a native ${SHAPES[shape][1]}px source`);
  for (const w of SHAPES[shape]) {
    const img = sharp(clean).resize({ width: w, withoutEnlargement: true, kernel: "lanczos3" });
    await img.clone().avif({ quality: 64, effort: 5 }).toFile(path.join(OUT, `${name}-${w}.avif`));
    await img.clone().webp({ quality: 86 }).toFile(path.join(OUT, `${name}-${w}.webp`));
  }
  console.log("still", name);
}

async function film(prefix, dir) {
  const first = path.join(IN, `${prefix}-000.png`);
  if (!fs.existsSync(first)) return console.log("missing film", prefix);
  const tmp = path.join(TMP, prefix);
  fs.mkdirSync(tmp, { recursive: true });
  // Temporal + spatial denoise across the sequence, so grain doesn't crawl as the film scrubs.
  ff(["-framerate", "24", "-i", path.join(IN, `${prefix}-%03d.png`), "-vf", "hqdn3d=3.5:2.5:7:5", path.join(tmp, "f%03d.png")]);
  const out = path.join(OUT, dir);
  fs.mkdirSync(out, { recursive: true });
  const frames = fs.readdirSync(tmp).filter((f) => f.endsWith(".png")).sort();
  for (const [i, f] of frames.entries()) await sharp(path.join(tmp, f)).webp({ quality: 72 }).toFile(path.join(out, `f${String(i).padStart(3, "0")}.webp`));
  console.log("film", prefix, frames.length);
}

for (const [name, shape] of Object.entries(STILLS)) {
  if ((!selected.size || selected.has(name)) && !["rear", "manifesto", "contact", "stepCrypto", "stepHardening", "statement"].includes(name)) await still(name, shape);
}
if (!selected.size) await import("./photography.mjs");
if (process.env.FILM === "1") {
  await film("hero", "hero");
  await film("heroMobile", "hero-m");
}
const depth = path.join(IN, "hero-depth.png");
if (process.env.FILM === "1" && fs.existsSync(depth)) {
  await sharp(depth).resize({ width: 800 }).grayscale().blur(1.2).webp({ quality: 80 }).toFile(path.join(OUT, "hero-depth.webp"));
  console.log("depth");
}
