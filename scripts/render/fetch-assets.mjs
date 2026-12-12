// Downloads the CC0 studio assets from Poly Haven into .cache/ (offline renders only; never shipped).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const cache = path.join(here, ".cache");
fs.mkdirSync(cache, { recursive: true });

const wanted = [
  { id: "monochrome_studio_02", kind: "hdri", res: "2k" },
  { id: "asphalt_floor", kind: "tex", res: "2k", maps: { Diffuse: "diff", nor_gl: "nor", Rough: "rough" } },
];

for (const a of wanted) {
  const files = await (await fetch(`https://api.polyhaven.com/files/${a.id}`)).json();
  const jobs = a.kind === "hdri"
    ? [[files.hdri[a.res].hdr.url, `${a.id}.hdr`]]
    : Object.entries(a.maps).map(([k, short]) => [files[k][a.res].jpg.url, `${a.id}_${short}.jpg`]);
  for (const [url, name] of jobs) {
    const dest = path.join(cache, name);
    if (fs.existsSync(dest)) continue;
    const buf = Buffer.from(await (await fetch(url)).arrayBuffer());
    fs.writeFileSync(dest, buf);
    console.log("saved", name, buf.length);
  }
}
