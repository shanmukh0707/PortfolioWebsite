import { test } from "node:test";
import assert from "node:assert/strict";
import { factsOf, hostOf, impactFor, readMinutes, writeupIds } from "./dossier";

test("write-up IDs count up within each year, in list order", () => {
  const ids = writeupIds([
    { slug: "hush", year: "2026" },
    { slug: "alivio", year: "2026" },
    { slug: "old", year: "Spring 2025" },
    { slug: "ctx", year: null, context: "Hackathon · March 2024" },
    { slug: "none", year: null },
  ]);
  assert.equal(ids.get("hush"), "SC-2026-01");
  assert.equal(ids.get("alivio"), "SC-2026-02");
  assert.equal(ids.get("old"), "SC-2025-01");
  assert.equal(ids.get("ctx"), "SC-2024-01");
  assert.equal(ids.get("none"), "SC-ND-01");
});

test("read time counts everything written on the case study, never under a minute", () => {
  assert.equal(readMinutes({ tagline: "short" }), 1);
  const long = Array.from({ length: 660 }, () => "word").join(" ");
  assert.equal(readMinutes({ description: long }), 3);
  assert.equal(readMinutes({ steps: [long], learnings: [long] }), 6);
});

test("each write-up leads with its curated number, else its first stat", () => {
  assert.equal(impactFor("hush", { stats: [] })?.value, "156");
  assert.deepEqual(impactFor("new", { stats: ["42 | users"] }), { value: "42", label: "users" });
  assert.equal(impactFor("new", { stats: null }), null);
  assert.equal(hostOf("https://www.example.com/a"), "example.com");
});

test("the facts line doesn't say the year twice", () => {
  assert.deepEqual(factsOf({ context: "HackGT 13 · September 2026", year: "2026", tagline: "x" }), ["HackGT 13 · September 2026", "1 min read"]);
  assert.deepEqual(factsOf({ year: "2025" }), ["2025", "1 min read"]);
});
