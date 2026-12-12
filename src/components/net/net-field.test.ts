import { test } from "node:test";
import assert from "node:assert/strict";
import { edgePoint, linksOf, nearestPoints, rng, seedPoints, stepPoints, POINTER_RADIUS, type NetPoint } from "./net-field";

const pt = (x: number, y: number): NetPoint => ({ x, y, vx: 0, vy: 0, hl: 0 });

test("the field scales with the screen and is the same every time for the same seed", () => {
  const a = seedPoints(1440, 900, rng(42));
  const b = seedPoints(1440, 900, rng(42));
  assert.equal(a.length, Math.round((1440 * 900) / 14000));
  assert.deepEqual(a, b);
  assert.ok(seedPoints(390, 844, rng(1)).length < a.length);
  for (const p of a) assert.ok(p.x >= 0 && p.x <= 1440 && p.y >= 0 && p.y <= 900);
});

test("points near the pointer light up and lean away; far ones don't", () => {
  const near = pt(100, 100);
  const far = pt(600, 600);
  stepPoints([near, far], 0.016, 1000, 1000, { x: 80, y: 100 });
  assert.ok(near.hl > 0.8, `lit ${near.hl}`);
  assert.ok(near.x > 100, "pushed away from the pointer");
  assert.equal(far.hl, 0);
  assert.equal(far.x, 600);
  // Out of reach, the light fades rather than snapping off.
  stepPoints([near], 0.016, 1000, 1000, { x: 100 + POINTER_RADIUS * 3, y: 100 });
  assert.ok(near.hl > 0 && near.hl < 0.9);
});

test("points wrap round the edges and travel up with the page", () => {
  const p = pt(5, 5);
  p.vx = -10;
  stepPoints([p], 1, 200, 200, null, 20);
  assert.ok(p.x > 190, `wrapped x ${p.x}`);
  assert.ok(p.y > 180, `wrapped y ${p.y}`);
});

test("links join close points, fade with distance, and stop at the cap", () => {
  const pts = [pt(0, 0), pt(50, 0), pt(300, 0)];
  const links = linksOf(pts, 140, 3);
  assert.equal(links.length, 1);
  assert.ok(Math.abs(links[0].alpha - (1 - 50 / 140)) < 1e-9);
  const star = [pt(100, 100), pt(110, 100), pt(100, 110), pt(90, 100), pt(100, 90), pt(105, 105)];
  const counts = new Array(star.length).fill(0);
  for (const l of linksOf(star, 140, 2)) {
    counts[l.a]++;
    counts[l.b]++;
  }
  assert.ok(counts.every((c) => c <= 2));
});

test("the probe reaches the nearest points first, and snaps to a button's nearest edge", () => {
  const pts = [pt(0, 0), pt(30, 0), pt(10, 0), pt(500, 0)];
  assert.deepEqual(
    nearestPoints(pts, 0, 0, 2, 100).map((n) => n.i),
    [0, 2],
  );
  const e = edgePoint({ left: 100, top: 100, right: 200, bottom: 140 }, 50, 120);
  assert.deepEqual(e, { x: 100, y: 120, d: 50 });
  assert.equal(edgePoint({ left: 0, top: 0, right: 10, bottom: 10 }, 5, 5).d, 0);
});
