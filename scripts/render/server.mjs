// Static server for the offline studio: the repo root, plus this package's node_modules under /vendor/.
// Local only (127.0.0.1); used by render.mjs while it drives headless Chrome.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const vendor = {
  "/vendor/three/": path.join(here, "node_modules/three/"),
  "/vendor/ptracer/": path.join(here, "node_modules/three-gpu-pathtracer/"),
  "/vendor/bvh/": path.join(here, "node_modules/three-mesh-bvh/"),
  "/vendor/xatlas/": path.join(here, "node_modules/xatlas-web/"),
};
const types = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".json": "application/json", ".glb": "model/gltf-binary", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".hdr": "application/octet-stream", ".wasm": "application/wasm" };

export function serve(port = 4517, { out = path.join(here, ".out") } = {}) {
  const server = http.createServer((req, res) => {
    const full = new URL(req.url, "http://x");
    const url = decodeURIComponent(full.pathname);
    // The studio page uploads finished frames here (far faster than passing them back through DevTools).
    if (req.method === "POST" && url === "/__save") {
      const name = path.basename(full.searchParams.get("name") || "frame.png");
      const chunks = [];
      req.on("data", (c) => chunks.push(c));
      req.on("end", () => {
        fs.mkdirSync(out, { recursive: true });
        fs.writeFileSync(path.join(out, name), Buffer.concat(chunks));
        res.writeHead(200).end("ok");
      });
      return;
    }
    let file = null;
    for (const [prefix, dir] of Object.entries(vendor)) if (url.startsWith(prefix)) file = path.join(dir, url.slice(prefix.length));
    if (!file) file = path.join(repo, url);
    const base = file.startsWith(repo) || Object.values(vendor).some((d) => file.startsWith(d));
    if (!base || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end("not found");
      return;
    }
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve(+(process.argv[2] ?? 4517));
  console.log("studio server on http://127.0.0.1:" + (process.argv[2] ?? 4517));
}
