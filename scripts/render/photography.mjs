// Encode the approved, clean photographic plates. Runtime assets are all same-origin.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const sharp = (await import(pathToFileURL(path.join(here, "node_modules/sharp/dist/index.cjs")).href)).default;
const source = path.join(here, "photography");
const out = path.join(root, "public/studio");
await fs.mkdir(out, { recursive: true });

for (const [name, plate, widths] of [
  ["manifesto", "manifesto", [800, 1600]],
  ["rear", "rear", [800, 1600]],
  ["contact", "manifesto", [800, 1600]],
  ["stepCrypto", "cipher", [600, 1200]],
  ["statement", "cipher", [600, 1200]],
  ["stepHardening", "chip", [600, 1200]],
]) {
  const input = path.join(source, `${plate}.png`);
  const metadata = await sharp(input).metadata();
  if (metadata.width < widths[1]) throw new Error(`${name}: source must be at least ${widths[1]}px wide`);
  for (const width of widths) {
    const image = sharp(input).resize({ width, withoutEnlargement: true });
    await image.clone().avif({ quality: 66, effort: 5 }).toFile(path.join(out, `${name}-${width}.avif`));
    await image.clone().webp({ quality: 88 }).toFile(path.join(out, `${name}-${width}.webp`));
  }
}
for (const [name, dir, width, height] of [["hero-oxblood", "hero", 1600, 900], ["hero-oxblood-mobile", "hero-m", 720, 1280]]) {
  const input = path.join(source, `${name}.png`);
  const metadata = await sharp(input).metadata();
  if (metadata.width < width || metadata.height < height) throw new Error(`${name}: source is below its delivery resolution`);
  await fs.mkdir(path.join(out, dir), { recursive: true });
  await sharp(input).resize({ width, height, fit: "cover", withoutEnlargement: true }).webp({ quality: 90 }).toFile(path.join(out, dir, "f000.webp"));
}
// The photographed scene uses a neutral depth plane: the resting light remains subtle and never invents geometry.
await sharp(Buffer.alloc(800 * 450, 128), { raw: { width: 800, height: 450, channels: 1 } }).webp({ lossless: true }).toFile(path.join(out, "hero-depth.webp"));
console.log("Photographic hero, portrait hero, macro, and rear plates encoded at native resolution.");
