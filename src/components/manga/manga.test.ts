import { test } from "node:test";
import assert from "node:assert/strict";
import { beats, experienceFrom, nameLines, practicesFrom, sentences, workArt, workFrom } from "./model";
import type { Experience, Project } from "@/lib/content";

test("beats: one beat per panel, the turn of a sentence gets its own", () => {
  assert.deepEqual(beats("Cybersecurity student at Kennesaw State. I build products and then try to break them."), [
    "Cybersecurity student at Kennesaw State.",
    "I build products…",
    "and then try to break them.",
  ]);
  assert.deepEqual(beats(""), []);
  assert.deepEqual(beats("Just one line"), ["Just one line"]);
  const many = beats("One. Two. Three. Four.");
  assert.equal(many.length, 3);
  assert.equal(many[2], "Three. Four.");
});

test("sentences keeps punctuation and drops blanks", () => {
  assert.deepEqual(sentences("A. B! C?"), ["A.", "B!", "C?"]);
});

test("nameLines: first name, then the rest", () => {
  assert.deepEqual(nameLines("Shanmukh Chavvakula"), ["Shanmukh", "Chavvakula"]);
  assert.deepEqual(nameLines("  Ana  María López "), ["Ana", "María López"]);
  assert.deepEqual(nameLines("Cher"), ["Cher"]);
});

const settings: Record<string, string> = {
  security_1: "Application Security",
  security_1_project: "portfolio",
  security_1_detail: "MFA at three layers.",
  security_2: "Cryptography & Data Protection",
  security_2_project: "hush",
  security_3: "Linux & System Hardening",
  security_3_project: "",
  security_4: "",
};
const projects = [
  { slug: "portfolio", title: "This portfolio" },
  { slug: "hush", title: "Silent Consensus" },
];

test("practicesFrom: proof links, plates and attack lines; empty titles drop out", () => {
  const practices = practicesFrom(settings, projects, ["cyberpatriot"]);
  assert.deepEqual(
    practices.map((r) => r.n),
    [1, 2, 3],
  );
  assert.deepEqual(practices[0].proof, { href: "/projects/portfolio", label: "See it in This portfolio" });
  assert.deepEqual(practices[0].stages, ["Request proxy", "Server action", "Postgres RLS"]);
  assert.equal(practices[1].parallel, true);
  assert.ok(practices[0].attack.length > 10);
  assert.deepEqual(practices[2].proof, { href: "#exp-cyberpatriot", label: "See it in Experience" });
  assert.equal(practicesFrom(settings, projects, [])[2].proof, null);
});

test("workFrom keeps three stats and the project's own facts", () => {
  const p = {
    slug: "alivio",
    title: "Alivio",
    tagline: "Reads a medical bill.",
    description: "",
    highlights: [],
    tech: [],
    link_url: null,
    repo_url: null,
    image_url: null,
    year: "2026",
    featured: true,
    published: true,
    sort_order: 1,
    award: "2nd Place",
    context: "SHPE Vibra ATL Hackathon · April 2026",
    stats: ["$22,555 | in overcharges", "60 s | from photo to script", "30–60% | typical reduction", "4 | extra"],
  } satisfies Project;
  const w = workFrom(p, "SC-2026-02");
  assert.equal(w.stats.length, 3);
  assert.equal(w.stats[0].value, "$22,555");
  assert.equal(w.fileId, "SC-2026-02");
  assert.equal(w.status, "2nd Place");
  assert.equal(workArt("nothing-here"), null);
});

test("experienceFrom keeps what the list needs, with safe defaults", () => {
  const e = { slug: "x", organization: "Org", role: "Role", period: "2025", location: null, summary: "S", highlights: undefined as unknown as string[], kind: "work", published: true, sort_order: 1 } satisfies Experience;
  const [v] = experienceFrom([e]);
  assert.deepEqual(v.highlights, []);
  assert.equal(v.statement, null);
});
