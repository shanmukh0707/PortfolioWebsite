// Drives the studio in headless Chrome (real GPU) and saves PNGs.
//   node scripts/render/render.mjs <shot[,shot…]> <width> <height> <samples> <outDir> [frames] [near,far]
// frames > 1 renders a sequence (t = i / (frames - 1)): the scene is built once and only the camera and
// materials move. Each shot gets its own browser, so one shot's GPU memory never leaks into the next.
import fs from "node:fs";
import path from "node:path";
import { serve } from "./server.mjs";

const [shotArg, W = "1600", H = "900", S = "128", out = "scripts/render/.out", F = "1", DEPTH = ""] = process.argv.slice(2);
const frames = +F;
const from = +(process.env.FROM ?? 0);
fs.mkdirSync(out, { recursive: true });
const puppeteer = (await import(path.resolve("node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js"))).default;
const server = await serve(4517, { out: path.resolve(out) });

async function open() {
  const browser = await puppeteer.launch({
    executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--no-first-run", "--ignore-gpu-blocklist", "--disable-gpu-watchdog", "--disable-domain-blocking-for-3d-apis"],
    protocolTimeout: 3600000,
  });
  const page = await browser.newPage();
  page.on("console", (m) => {
    if (/error|warn/i.test(m.type()) && !/favicon|404|deprecated|renamed/i.test(m.text())) console.log("[page]", m.type(), m.text().slice(0, 300));
  });
  page.on("pageerror", (e) => console.log("[pageerror]", e.message));
  await page.setViewport({ width: 400, height: 300 });
  await page.goto("http://127.0.0.1:4517/scripts/render/studio.html" + (process.env.Q ? "?" + process.env.Q : ""), { waitUntil: "load" });
  await page.waitForFunction(() => window.studio, { timeout: 60000 });
  await page.evaluate(() => window.studio.ready);
  return { browser, page };
}

const T0 = Date.now();
const stamp = (m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1)}s] ${m}`);
for (const shot of shotArg.split(",")) {
  const { browser, page } = await open();
  stamp(`${shot}: page ready`);
  for (let i = from; i < frames; i++) {
    const t = frames > 1 ? i / (frames - 1) : 0;
    const r = await page.evaluate((shot, o) => window.studio.shot(shot, o), shot, { width: +W, height: +H, samples: +S, t, rebuild: i === from });
    const name = frames > 1 ? `${shot}-${String(i).padStart(3, "0")}.png` : `${shot}.png`;
    stamp(`${name}: traced`);
    await page.evaluate((n) => window.studio.save(n), name);
    stamp(`${name}: saved (${r.ms}ms, ${r.samples} samples)`);
    if (i === from && DEPTH) {
      const [near, far] = DEPTH.split(",").map(Number);
      const d = await page.evaluate((n, f) => window.studio.depth(n, f), near, far);
      fs.writeFileSync(path.join(out, `${shot}-depth.png`), Buffer.from(d.split(",")[1], "base64"));
    }
  }
  await browser.close();
}
server.close();
process.exit(0);
