import fs from "node:fs/promises";
import crypto from "node:crypto";
import assert from "node:assert/strict";

const baseline = JSON.parse(await fs.readFile("docs/forge-fidelity/security-baseline.json", "utf8"));
const changed = [];
for (const [file, expected] of Object.entries(baseline.files)) {
  const actual = crypto.createHash("sha256").update(await fs.readFile(file)).digest("hex");
  if (actual !== expected) changed.push(file);
}
const css = await fs.readFile("src/app/(site)/forge.css", "utf8");
for (const block of baseline.protectedCss) {
  if (!css.includes(block.text)) changed.push(`forge.css: ${block.name}`);
}
assert.deepEqual(changed, [], "Security, pointer, and attack-surface implementation must remain byte-identical");
console.log(`PASS: ${Object.keys(baseline.files).length} protected files and ${baseline.protectedCss.length} protected CSS blocks unchanged.`);
