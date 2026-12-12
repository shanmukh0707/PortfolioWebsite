/**
 * Packs a .gltf with external buffers and images (as Poly Haven ships its models) into one .glb, unchanged
 * otherwise: same nodes, materials and texture files, embedded. No dependencies.
 *
 *   node scripts/pack-gltf.mjs <in.gltf> <out.glb>
 *
 * Used for the scanned props under public/models/ (see CREDITS.md). The site loads them with image-element
 * textures (macbook-kit.tsx), so nothing here needs a decoder.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";

const [src, out] = process.argv.slice(2);
if (!src || !out) {
  console.error("usage: node scripts/pack-gltf.mjs <in.gltf> <out.glb>");
  process.exit(1);
}

const base = dirname(src);
const gltf = JSON.parse(readFileSync(src, "utf8"));
const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
const pad4 = (n) => (n + 3) & ~3;

const parts = [];
let length = 0;
const append = (bytes) => {
  const offset = length;
  parts.push({ offset, bytes });
  length = pad4(offset + bytes.length);
  return offset;
};

// Buffers first: every buffer view moves into the one embedded buffer.
const bufferOffsets = (gltf.buffers ?? []).map((b) => append(readFileSync(join(base, decodeURIComponent(b.uri)))));
for (const view of gltf.bufferViews ?? []) {
  view.byteOffset = (view.byteOffset ?? 0) + bufferOffsets[view.buffer];
  view.buffer = 0;
}

// Then images, each file once even when several images point at it.
gltf.bufferViews ??= [];
const viewFor = new Map();
for (const image of gltf.images ?? []) {
  if (!image.uri || image.uri.startsWith("data:")) continue;
  const uri = decodeURIComponent(image.uri);
  if (!viewFor.has(uri)) {
    const bytes = readFileSync(join(base, uri));
    gltf.bufferViews.push({ buffer: 0, byteOffset: append(bytes), byteLength: bytes.length });
    viewFor.set(uri, gltf.bufferViews.length - 1);
  }
  image.bufferView = viewFor.get(uri);
  image.mimeType = MIME[extname(uri).toLowerCase()] ?? "image/jpeg";
  delete image.uri;
}
gltf.buffers = [{ byteLength: length }];

const bin = Buffer.alloc(length);
for (const p of parts) p.bytes.copy(bin, p.offset);
let json = Buffer.from(JSON.stringify(gltf), "utf8");
json = Buffer.concat([json, Buffer.alloc(pad4(json.length) - json.length, 0x20)]);

const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); // "glTF"
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
const chunk = (type, data) => {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(data.length, 0);
  h.writeUInt32LE(type, 4);
  return Buffer.concat([h, data]);
};
writeFileSync(out, Buffer.concat([header, chunk(0x4e4f534a, json), chunk(0x004e4942, bin)]));
console.log(`Wrote ${out} (${(bin.length / 1e6).toFixed(2)} MB binary, ${viewFor.size} images)`);
