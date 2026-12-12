import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStack } from "./stack-model";
import { INNER, OUTER, radiusOf, surfaceOf, traceOf } from "./surface";

const keys = (...names: string[]) => names.map((name) => ({ name, proof: [] }));
const rows = [
  { slug: "languages", name: "Languages", keys: keys("Python", "Kotlin", "JavaScript and TypeScript") },
  { slug: "frontend", name: "Frameworks", keys: keys("React and Next.js", "Jetpack Compose") },
  { slug: "backend", name: "Data", keys: keys("Supabase and PostgreSQL", "Snowflake") },
  { slug: "cloud-tools", name: "Cloud and tools", keys: keys("Docker and nginx") },
];
const model = buildStack(rows, [
  { slug: "hush", title: "Silent Consensus", accent: "#5B3DF5", tech: ["Next.js 16", "TypeScript", "Supabase", "Docker"], year: "2026" },
  { slug: "spatialsurge", title: "SpatialSurge", accent: "#AAB8C8", tech: ["Kotlin", "Jetpack Compose", "Snowflake SQL API"], year: "2026" },
]);

test("layers are rings from the inside out", () => {
  const s = surfaceOf(model);
  assert.deepEqual(
    s.rings.map((r) => r.name),
    ["Languages", "Frameworks", "Data", "Cloud and tools"],
  );
  assert.equal(s.rings[0].r, INNER);
  assert.equal(s.rings[3].r, OUTER);
  assert.equal(radiusOf(0, 1), (INNER + OUTER) / 2);
});

test("every thing sits on its ring, its label running outward along its ray", () => {
  const s = surfaceOf(model);
  for (const n of s.nodes) {
    const r = s.rings[n.layer].r;
    assert.ok(Math.abs(Math.hypot(n.x, n.y) - r) < 1e-6);
    assert.ok(Math.hypot(n.lx, n.ly) > r, "label starts outside the node");
    // Left half: turned half round and hung from its end, so it reads left to right.
    assert.equal(n.anchor, n.x < -1e-6 ? "end" : "start");
  }
});

test("a file's trace lists what it used, by layer", () => {
  assert.deepEqual(traceOf(model, 1), [
    { layer: "Languages", keys: ["Kotlin"] },
    { layer: "Frameworks", keys: ["Jetpack Compose"] },
    { layer: "Data", keys: ["Snowflake"] },
  ]);
});
