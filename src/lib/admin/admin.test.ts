import { test } from "node:test";
import assert from "node:assert/strict";
import { models, parseForm } from "./models";
import { rowFormData, slugify } from "./form-values";
import { moveItem, reorderPlan } from "./order";
import { attention } from "./attention";
import * as seed from "../content";

// Empty text, an empty list and a missing value all read the same on the site.
const norm = (v: unknown) => (v === "" || v === undefined || (Array.isArray(v) && v.length === 0) ? null : v);

test("saving a row unopened (reordering) writes back exactly what it holds", () => {
  const cases = [
    [models.projects, seed.projects],
    [models.experience, seed.experiences],
    [models.skills, seed.skillGroups],
  ] as const;
  for (const [model, rows] of cases) {
    for (const [i, row] of rows.entries()) {
      const stored = { ...row, id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}` } as Record<string, unknown>;
      const parsed = parseForm(model, rowFormData(model, stored));
      assert.ok(parsed.success, `${model.slug}/${String(row.slug)}: ${JSON.stringify(!parsed.success && parsed.fieldErrors)}`);
      for (const f of model.fields) assert.deepEqual(norm(parsed.data[f.name]), norm(stored[f.name]), `${model.slug}/${String(row.slug)}.${f.name}`);
    }
  }
});

test("a draft stays a draft when it's saved unopened", () => {
  const data = rowFormData(models.skills, { id: "x", name: "Cloud", slug: "cloud", items: ["AWS"], published: false, sort_order: 3 });
  assert.equal(data.get("published"), null);
  assert.equal(data.get("items"), "AWS");
  assert.equal(data.get("_model"), "skills");
});

test("slugs from titles", () => {
  assert.equal(slugify("Silent Consensus"), "silent-consensus");
  assert.equal(slugify("  Café — Ops/Recon 2.0 "), "cafe-ops-recon-2-0");
  assert.equal(slugify("---"), "");
});

const rows = (...orders: number[]) => orders.map((sort_order, i) => ({ id: String.fromCharCode(97 + i), sort_order }));

test("one save when there's room between the new neighbours", () => {
  const list = moveItem(rows(10, 20, 30, 40), 3, 1); // d moves between a and b
  assert.deepEqual(reorderPlan(list, "d"), [{ id: "d", sort_order: 15 }]);
  assert.deepEqual(reorderPlan(moveItem(rows(10, 20, 30), 2, 0), "c"), [{ id: "c", sort_order: 0 }]);
  assert.deepEqual(reorderPlan(moveItem(rows(10, 20, 30), 0, 2), "a"), [{ id: "a", sort_order: 40 }]);
});

test("no room renumbers by tens, saving only rows that change", () => {
  const list = moveItem(rows(1, 2, 3, 4), 3, 1);
  assert.deepEqual(reorderPlan(list, "d"), [
    { id: "a", sort_order: 10 },
    { id: "d", sort_order: 20 },
    { id: "b", sort_order: 30 },
    { id: "c", sort_order: 40 },
  ]);
  assert.deepEqual(reorderPlan(moveItem(rows(10, 20, 21, 40), 3, 2), "d"), [
    { id: "d", sort_order: 30 },
    { id: "c", sort_order: 40 },
  ]);
});

test("ties and an unchanged order", () => {
  assert.equal(reorderPlan(rows(5, 5, 5), "b").length, 3);
  assert.deepEqual(reorderPlan(rows(10, 20, 30), "b"), []);
  assert.deepEqual(reorderPlan(rows(10, 20), "zz"), []);
});

test("needs attention: missing links, long roles, empty link settings, built-in keys", () => {
  const projects = [
    { id: "p1", title: "Alivio", link_url: "https://alivio.ink", repo_url: null, my_role: "x".repeat(170), published: true },
    { id: "p2", title: "SpatialSurge", link_url: null, repo_url: null, my_role: "Built it.", published: true },
    { id: "p3", title: "SaathiFly", link_url: null, repo_url: null, my_role: null, published: true },
    { id: "p4", title: "Draft", link_url: null, repo_url: null, my_role: null, published: false },
  ];
  const settings = [
    { id: "s1", key: "github_url", value: "" },
    { id: "s2", key: "linkedin_url", value: "https://linkedin.com/in/x" },
  ];
  const list = attention(projects, settings, [
    { key: "github_url", value: "" },
    { key: "linkedin_url", value: "" },
    { key: "stack_oracle", value: "SQL" },
  ]);
  assert.deepEqual(
    list.map((n) => [n.tone, n.title, n.href]),
    [
      ["warn", "SpatialSurge and SaathiFly have no live or source link", "/admin/content/projects/p2"],
      ["warn", "Alivio’s role is 170 characters", "/admin/content/projects/p1"],
      ["warn", "github_url is empty", "/admin/content/settings/s1"],
      ["info", "1 setting comes from the built-in content", "/admin/content/settings/new?key=stack_oracle"],
    ],
  );
  assert.equal(attention([], [], [{ key: "github_url", value: "" }])[0].href, "/admin/content/settings/new?key=github_url");
});
