import assert from "node:assert/strict";
import path from "node:path";
import fs from "node:fs/promises";
import puppeteer from "puppeteer-core";

const base = process.env.PREVIEW_URL || "http://127.0.0.1:3000";
const output = path.resolve("docs/forge-fidelity/captures");
await fs.mkdir(output, { recursive: true });
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
const results = [];
const failures = [];
const runtimeErrors = [];
const policyViolations = [];
const check = (value, message) => { results.push({ message, passed: !!value }); if (!value) failures.push(message); };
const settle = (ms = 1200) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  await page.evaluateOnNewDocument(() => {
    window.__fidelityPolicy = [];
    document.addEventListener("securitypolicyviolation", (event) => window.__fidelityPolicy.push({ directive: event.violatedDirective, blocked: event.blockedURI }));
  });
  await page.setViewport({ width: 1440, height: 900 });
  await page.goto(base, { waitUntil: "networkidle2" });
  await page.waitForSelector(".f-gate[data-ready]", { timeout: 15000 });
  await page.focus(".f-gate-enter");
  await page.keyboard.press("Tab");
  check(await page.evaluate(() => !!document.activeElement?.closest(".f-gate")), "entry dialog keeps keyboard focus inside");
  await page.click(".f-gate-enter");
  await new Promise((resolve) => setTimeout(resolve, 2500));
  const initial = await page.evaluate(() => ({
    scroll: scrollY,
    foreground: getComputedStyle(document.querySelector(".f-manifesto-stage")).visibility,
    headingOpacity: getComputedStyle(document.querySelector(".f-hero-word > span")).opacity,
  }));
  assert.equal(initial.scroll, 0);
  assert.equal(initial.foreground, "hidden", "the later manifesto must not cover the hero at entry");
  assert.equal(initial.headingOpacity, "1");
  await page.screenshot({ path: path.join(output, "local-desktop-hero.png") });
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "desktop has no horizontal overflow");
  await page.click(".f-header-toggle");
  await settle();
  await page.screenshot({ path: path.join(output, "local-desktop-menu.png") });
  await page.evaluate(() => [...document.querySelectorAll(".f-menu a[href], .f-menu button")].at(-1)?.focus());
  await page.keyboard.press("Tab");
  check(await page.evaluate(() => document.activeElement?.matches(".f-header-toggle") || !!document.activeElement?.closest(".f-menu")), "open navigation keeps keyboard focus inside");
  await page.keyboard.press("Escape");
  check(await page.evaluate(() => document.activeElement?.matches(".f-header-toggle")), "Escape closes navigation and restores focus");
  await settle();
  const scenePositions = await page.evaluate(() => [
    ["manifesto", 1050], ["approach", 2200],
    ...[["stepper", ".f-stepper"], ["statement", ".f-statement"], ["projects", ".f-stack"]].map(([name, selector]) => [name, document.querySelector(selector).getBoundingClientRect().top + scrollY]),
  ]);
  for (const [name, y] of scenePositions) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
    await settle(1200);
    if (name === "manifesto") check(await page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(".f-manifesto-words") && Number(getComputedStyle(document.querySelector(".f-manifesto-words")).opacity) >= 0.98 && [...document.querySelectorAll(".f-mchar")].every((character) => Number(getComputedStyle(character).opacity) >= 0.98)), "complete manifesto stays above the image during its readable hold");
    if (name === "approach") check(await page.evaluate(() => { const link = document.querySelector(".f-manifesto-over a"); const box = link.getBoundingClientRect(); return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest("a") === link; }), "approach control remains clickable after the manifesto fades");
    await page.screenshot({ path: path.join(output, `local-desktop-${name}.png`) });
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await settle(1200);
  check(await page.evaluate(() => getComputedStyle(document.querySelector(".f-manifesto-stage")).visibility === "hidden"), "scrolling back restores the hero");
  await page.click(".f-header-toggle");
  await settle();
  await page.click('.f-menu a[href="/#projects"]');
  await settle(2000);
  check(await page.evaluate(() => Math.abs(document.getElementById("projects").getBoundingClientRect().top) < 24), "Projects navigation reaches the project section");
  await page.click(".f-header-toggle");
  await settle();
  await page.evaluate(() => {
    window.__fidelityTransitions = [];
    const curtain = document.querySelector(".f-curtain");
    const observer = new MutationObserver(() => window.__fidelityTransitions.push(curtain.dataset.state));
    observer.observe(curtain, { attributes: true, attributeFilter: ["data-state"] });
  });
  await page.click('.f-menu a[href="/contact"]');
  await page.waitForFunction(() => location.pathname === "/contact", { timeout: 15000 });
  await settle(1600);
  check(await page.evaluate(() => window.__fidelityTransitions.includes("leaving")), "internal links play the route transition before navigating");
  await page.screenshot({ path: path.join(output, "local-desktop-contact.png") });
  check(await page.evaluate(() => document.querySelector(".f-contact-pic").getBoundingClientRect().height > innerHeight * 0.7), "contact photograph fills the hero instead of collapsing to zero height");
  policyViolations.push(...await page.evaluate(() => window.__fidelityPolicy || []));
  for (const [name, width, height, reduced, js] of [["short-desktop", 1440, 790, false, true], ["mobile", 390, 844, false, true], ["reduced", 390, 844, true, true], ["no-webgl", 1440, 900, false, true], ["no-js", 1440, 900, false, false]]) {
    const p = await browser.newPage();
    await p.setViewport({ width, height, isMobile: width < 600, hasTouch: width < 600 });
    await p.setJavaScriptEnabled(js);
    if (name === "no-webgl") await p.evaluateOnNewDocument(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) { return /webgl/i.test(kind) ? null : original.call(this, kind, ...args); };
    });
    if (reduced) await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    await p.goto(base, { waitUntil: "networkidle2" });
    if (js) { await p.waitForSelector(".f-gate[data-ready]", { timeout: 15000 }); await p.click(".f-gate-enter"); await settle(2300); }
    await p.screenshot({ path: path.join(output, `local-${name}-hero.png`) });
    const state = await p.evaluate(() => {
      const heading = document.querySelector("h1");
      const visible = [...heading.querySelectorAll(".f-hero-word > span")].every((word) => {
        const box = word.getBoundingClientRect();
        for (let node = word; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) < 0.02) return false;
        }
        return box.width > 1 && box.height > 1 && box.bottom > 0 && box.top < innerHeight;
      });
      return { overflow: document.documentElement.scrollWidth > innerWidth + 1, hero: document.querySelector(".f-hero").getBoundingClientRect().height, filmReady: document.querySelector(".f-hero").hasAttribute("data-film-ready"), gate: document.querySelector(".f-gate") ? getComputedStyle(document.querySelector(".f-gate")).display : "none", height: innerHeight, title: heading.textContent, visible, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.currentSrc) };
    });
    check(!state.overflow, `${name}: no horizontal overflow`);
    check(!!state.title.trim() && state.visible, `${name}: portfolio headline remains visibly readable`);
    check(state.broken.length === 0, `${name}: no broken image resources`);
    if (name === "no-webgl") check(state.filmReady, "no-webgl: photographic canvas remains available");
    if (!js || reduced) check(state.hero <= state.height + 1, `${name}: static hero occupies one screen`);
    if (!js) check(state.gate === "none", "no-js: entry gate does not block content");
    await p.close();
  }
  for (const [slug, route] of [["project", "/projects/hush"], ["specs", "/specs"]]) {
    await page.goto(base + route, { waitUntil: "networkidle2" });
    await page.waitForSelector(".f-gate[data-ready]", { timeout: 15000 });
    await page.click(".f-gate-enter");
    await settle(2200);
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && !!document.querySelector("h1")?.textContent.trim()), `${slug}: readable page without horizontal overflow`);
    policyViolations.push(...await page.evaluate(() => window.__fidelityPolicy || []));
    await page.screenshot({ path: path.join(output, `local-desktop-${slug}.png`) });
  }
  await page.goto(base, { waitUntil: "networkidle2" });
  await page.waitForSelector(".f-gate[data-ready]", { timeout: 15000 });
  await page.click(".f-gate-enter");
  await settle(2200);
  await page.evaluate(() => document.getElementById("skills").scrollIntoView({ block: "start", behavior: "instant" }));
  await settle(1400);
  const files = await page.$$(".sm-file");
  if (files.length > 1) {
    await files[1].focus();
    await page.keyboard.press("Space");
    await settle();
    check(await files[1].evaluate((element) => element.getAttribute("aria-pressed") === "true"), "preserved attack surface still selects and traces a file");
  }
  await page.screenshot({ path: path.join(output, "local-desktop-surface.png") });
  await page.evaluate(() => document.querySelector(".f-footer-cta").scrollIntoView({ block: "start", behavior: "instant" }));
  await settle(1500);
  await page.screenshot({ path: path.join(output, "local-desktop-footer.png") });
  await page.click(".f-header-toggle");
  await settle();
  const probe = await page.$('.f-menu button[role="switch"]');
  const previous = await probe.evaluate((element) => element.getAttribute("aria-checked"));
  await probe.click();
  await settle(200);
  check(await probe.evaluate((element, previous) => element.getAttribute("aria-checked") !== previous, previous), "preserved probe preference still toggles");
  await probe.click();
  await page.click(".f-menu .gn-theme");
  await settle(1200);
  check(await page.evaluate(() => document.querySelector(".site").dataset.theme === "light"), "theme control switches to the light theme");
  await page.keyboard.press("Escape");
  await settle();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await settle(1200);
  await page.screenshot({ path: path.join(output, "local-light-hero.png") });
  await page.reload({ waitUntil: "networkidle2" });
  check(await page.evaluate(() => document.querySelector(".site").dataset.theme === "light"), "theme preference survives a full reload");
  const response = await fetch(base);
  const policy = response.headers.get("content-security-policy") || "";
  await response.arrayBuffer();
  const second = await fetch(base);
  const nextPolicy = second.headers.get("content-security-policy") || "";
  await second.arrayBuffer();
  check(policy.includes("'strict-dynamic'") && /'nonce-[^']+'/.test(policy), "response retains nonce-based strict-dynamic CSP");
  check(policy.match(/'nonce-([^']+)'/)?.[1] !== nextPolicy.match(/'nonce-([^']+)'/)?.[1], "CSP nonce changes for each request");
  if (process.env.PRODUCTION === "1") check(!policy.includes("'unsafe-eval'"), "production policy permits no unsafe evaluation");
  check(response.headers.get("x-frame-options") === "DENY" && response.headers.get("x-content-type-options") === "nosniff", "browser hardening headers remain enforced");
  const admin = await fetch(base + "/admin", { redirect: "manual" });
  check(admin.status >= 300 && admin.status < 400 && (admin.headers.get("location") || "").includes("/login"), "unauthenticated admin access redirects to sign-in");
  await admin.arrayBuffer();
  check(policyViolations.length === 0, "no CSP violations observed on public pages");
  check(runtimeErrors.length === 0, "no runtime page errors observed");
  await fs.writeFile(path.resolve("docs/forge-fidelity/browser-checks.json"), JSON.stringify({ base, production: process.env.PRODUCTION === "1", results, failures, policyViolations, runtimeErrors }, null, 2));
  console.log(JSON.stringify({ checks: results.length, failures }, null, 2));
  assert.equal(failures.length, 0, failures.join("; "));
} finally {
  await browser.close();
}
