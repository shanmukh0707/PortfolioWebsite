import assert from "node:assert/strict";
import { test } from "node:test";
import { bristles, inkAt } from "./dry-brush";

const plan = { bands: [[150, 250], [370, 470], [590, 690]] as const, end: 790, height: 880, seed: 1 };

test("dry brush: every guard takes ink, and the brush is empty before the end", () => {
  const hairs = bristles(plan);
  const mean = (y: number) => hairs.reduce((s, b) => s + inkAt(b, y, plan), 0) / hairs.length;
  const before = [140, 360, 580].map(mean);
  const after = [260, 480, 700].map(mean);
  after.forEach((a, i) => assert.ok(a < before[i] - 0.15, `guard ${i + 1} should soak up ink`));
  assert.ok(mean(140) > 0.75, "the stroke starts loaded");
  for (const b of hairs) assert.equal(inkAt(b, plan.end, plan), 0, "no hair reaches the plate with ink");
});

test("dry brush: the same seed draws the same brush", () => {
  assert.deepEqual(bristles(plan), bristles(plan));
  assert.notDeepEqual(bristles(plan), bristles({ ...plan, seed: 2 }));
});
