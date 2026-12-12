// Captures the real screens shown on the 3D devices (homepage stage and case-study heroes).
//
//   node scripts/capture-screens.mjs            every target
//   node scripts/capture-screens.mjs hush alivio only these slugs
//
// Drives the Chrome already installed on this machine (puppeteer-core never downloads a browser).
// Environment:
//   CHROME_PATH          Chrome executable (default: the macOS Google Chrome app)
//   SITE_URL             this site, for the "portfolio" target (default http://localhost:3001: `npm run build && npm start -- -p 3001`)
//   SAATHIFLY_WAITLIST   path to saathifly_waitlist.html (default: ~/Downloads/Projects/SaathiFly/saathifly_waitlist.html)
//
// Output: public/projects/<slug>/
//   laptop.webp     2560×1656  the MacBook display (its panel is 1.546:1)
//   laptop-sm.webp  1280×828   the same, for phones and small GPUs
//   phone.webp      1179×2556  the 3D phone's display
//   full.webp       1920 wide  the whole page, scrolled through on the case-study hero
//   panel-N.webp               SpatialSurge only: the five spatial panels, transparent around the glass
//   <crop>.webp     1280 wide  at 2×: a whole section of the page (by a line of its text), for the Projects
//                              windows to scroll to and zoom into (hush: page; saathifly: how, safety)
//
// CROPS_ONLY=1 captures just the sections.

import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "projects");
const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SITE = process.env.SITE_URL ?? "http://localhost:3001";
const WAITLIST = process.env.SAATHIFLY_WAITLIST ?? path.join(homedir(), "Downloads/Projects/SaathiFly/saathifly_waitlist.html");
const local = (file) => pathToFileURL(path.join(ROOT, "scripts", "screens", file)).href;

/** The MacBook panel is 1.546:1, so the desktop viewport is too. */
const LAPTOP = { width: 1280, height: 828 };
const PHONE = { width: 393, height: 852 };
/** Full-page captures stop after this many laptop-heights. */
const FULL_MAX_SCREENS = 6;

/**
 * motion: "reduce" asks the page to skip its intro animations (most sites honour prefers-reduced-motion);
 * "full" keeps them and waits `settle` ms for them to finish (this site's hero needs WebGL and its load-in).
 */
const TARGETS = [
  {
    slug: "hush",
    url: "https://silentconsensus.world/",
    motion: "reduce",
    settle: 2500,
    full: true,
    phone: true,
    crops: [{ name: "page", text: "Four private check-ins" }],
  },
  // Alivio's headline types itself out and cycles phrases (even with reduced motion): wait for a finished one.
  {
    slug: "alivio",
    url: "https://alivio.ink/",
    motion: "reduce",
    settle: 1500,
    ready: () => /\.$/.test(document.querySelector("h1")?.textContent?.trim() ?? ""),
    full: true,
    phone: true,
  },
  {
    slug: "saathifly",
    url: existsSync(WAITLIST) ? pathToFileURL(WAITLIST).href : null,
    motion: "reduce",
    settle: 1500,
    full: true,
    phone: true,
    crops: [
      { name: "how", text: "Simple. Safe. Familiar." },
      { name: "safety", text: "Safety is Not a Feature" },
    ],
  },
  { slug: "portfolio", url: `${SITE}/`, motion: "full", settle: 10000, full: false, phone: true },
  { slug: "spatialsurge", url: local("spatialsurge-home.html"), motion: "reduce", settle: 600, full: false, phone: false, panels: local("spatialsurge-panels.html") },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, url, viewport, scale, motion, ready, storage) {
  const page = await browser.newPage();
  if (storage) await page.evaluateOnNewDocument((s) => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)), storage);
  await page.setViewport({ ...viewport, deviceScaleFactor: scale, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 });
  await page.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: motion === "reduce" ? "reduce" : "no-preference" },
    { name: "prefers-color-scheme", value: "dark" },
  ]);
  await page.goto(url, { waitUntil: "networkidle2", timeout: 90_000 });
  await page.evaluate(() => document.fonts?.ready);
  if (ready) await page.waitForFunction(ready, { timeout: 30_000, polling: 100 });
  return page;
}

/** Scrolls through the page so scroll-triggered reveals have run, then returns to the top. */
async function warm(page) {
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.7));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 140));
    }
    window.scrollTo(0, 0);
  });
  await sleep(600);
}

async function shot(page, file, opts = {}) {
  await page.screenshot({ path: file, type: "webp", quality: 82, ...opts });
  console.log("  wrote", path.relative(ROOT, file));
}

/** Each crop is the whole <section> holding its line of text, full width, at 2×. */
async function crops(browser, t, dir) {
  const page = await open(browser, t.url, LAPTOP, 2, t.motion, t.ready, t.storage);
  await sleep(t.settle);
  await warm(page);
  for (const c of t.crops) {
    const box = await page.evaluate((text) => {
      const hit = [...document.querySelectorAll("h1, h2, h3, p")].find((e) => e.textContent?.trim().startsWith(text) && e.getBoundingClientRect().height > 0);
      const r = (hit?.closest("section") ?? hit)?.getBoundingClientRect();
      return r ? { y: Math.round(r.top + window.scrollY), height: Math.round(r.height) } : null;
    }, c.text);
    if (!box) {
      console.warn(`  ${c.name}: "${c.text}" not found, skipped`);
      continue;
    }
    await shot(page, path.join(dir, `${c.name}.webp`), { clip: { x: 0, y: box.y, width: LAPTOP.width, height: box.height }, captureBeyondViewport: true });
    console.log(`    ${c.name}: page y ${box.y}, ${LAPTOP.width}×${box.height}`);
  }
  await page.close();
}

async function capture(browser, t) {
  if (!t.url) {
    console.warn(`- ${t.slug}: source not found, skipped`);
    return;
  }
  console.log(`- ${t.slug}: ${t.url}`);
  const dir = path.join(OUT, t.slug);
  await mkdir(dir, { recursive: true });
  if (t.crops) await crops(browser, t, dir);
  if (process.env.CROPS_ONLY) return;

  // Laptop, at 2× for desktops and 1× for small screens. The 1× page is scrolled through first so anything
  // revealed on scroll is in place for the full-page capture.
  for (const [scale, name] of [
    [2, "laptop.webp"],
    [1, "laptop-sm.webp"],
  ]) {
    const page = await open(browser, t.url, LAPTOP, scale, t.motion, t.ready, t.storage);
    await sleep(t.settle);
    await shot(page, path.join(dir, name));
    if (t.full && scale === 1) {
      await warm(page);
      await page.setViewport({ ...LAPTOP, deviceScaleFactor: 1.5 });
      await sleep(400);
      // Scrolling back to the top can restart an intro (Alivio retypes its headline): wait for it again.
      if (t.ready) await page.waitForFunction(t.ready, { timeout: 30_000, polling: 100 });
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      const clipHeight = Math.min(height, LAPTOP.height * FULL_MAX_SCREENS);
      await shot(page, path.join(dir, "full.webp"), { clip: { x: 0, y: 0, width: LAPTOP.width, height: clipHeight }, captureBeyondViewport: true, quality: 76 });
    }
    await page.close();
  }

  if (t.phone) {
    const page = await open(browser, t.url, PHONE, 3, t.motion, t.ready, t.storage);
    await sleep(t.settle);
    await shot(page, path.join(dir, "phone.webp"));
    await page.close();
  }

  if (t.panels) {
    const page = await open(browser, t.panels, { width: 1600, height: 1000 }, 2, "reduce");
    await sleep(t.settle);
    const panels = await page.$$("[data-panel]");
    for (let i = 0; i < panels.length; i++) {
      await panels[i].screenshot({ path: path.join(dir, `panel-${i + 1}.webp`), type: "webp", quality: 88, omitBackground: true });
      console.log("  wrote", path.relative(ROOT, path.join(dir, `panel-${i + 1}.webp`)));
    }
    await page.close();
  }
}

const only = new Set(process.argv.slice(2));
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  // WebGL for this site's own hero; SwiftShader is slow but needs no GPU.
  args: ["--hide-scrollbars", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--force-color-profile=srgb"],
});
try {
  for (const t of TARGETS) if (!only.size || only.has(t.slug)) await capture(browser, t);
} finally {
  await browser.close();
}
