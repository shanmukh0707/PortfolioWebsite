import { test } from "node:test";
import assert from "node:assert/strict";
import { boardOf, buildStack, columnSentence, entrySentence, placeEntry } from "./stack-model";

const keys = (...names: string[]) => names.map((name) => ({ name, proof: [] }));
const rows = [
  { slug: "languages", name: "Languages", keys: keys("Python", "Java", "Kotlin", "JavaScript and TypeScript", "SQL") },
  { slug: "frontend", name: "Frameworks", keys: keys("React and Next.js", "Jetpack Compose", "Node.js and Express", "Tailwind CSS") },
  { slug: "backend", name: "Data", keys: keys("Supabase and PostgreSQL", "MongoDB and Mongoose", "Firestore", "Prisma", "Snowflake") },
  { slug: "cloud-tools", name: "Cloud and tools", keys: keys("Oracle Cloud Infrastructure", "Docker and nginx", "Cloudflare", "Git and GitHub", "AI APIs (OpenAI, Gemini, ElevenLabs)") },
];
const [LANG, FRAME, DATA, CLOUD] = [0, 1, 2, 3];
const projects = [
  {
    slug: "hush",
    title: "Silent Consensus",
    accent: "#5B3DF5",
    tech: ["Next.js 16", "React 19", "TypeScript", "Tailwind CSS", "Prisma", "Supabase Postgres", "Meta, xAI and OpenRouter models", "Twilio Verify", "Vitest"],
    year: "2026",
  },
  { slug: "spatialsurge", title: "SpatialSurge", accent: "#AAB8C8", tech: ["Kotlin", "Jetpack Compose", "PICO Spatial SDK", "Google Gemini", "Snowflake SQL API"], year: "2026" },
];
const roles = [
  { slug: "coderschool", role: "Code Coach", organization: "TheCoderSchool", text: "Teaching Python, Java, Scratch, Unity, HTML, CSS, and JavaScript.", stack: ["Python", "Java", "JavaScript", "HTML", "CSS", "Scratch", "Unity"] },
  { slug: "oracle", role: "Intern", organization: "Oracle", text: "A year building on Oracle Cloud Infrastructure and APEX.", stack: ["Oracle APEX", "SQL", "Oracle Cloud Infrastructure", "Python", "MongoDB", "Tailwind CSS"] },
  { slug: "nothing", role: "Volunteer", organization: "Somewhere", text: "Ran the front desk.", stack: [] },
];
const texts = (m: ReturnType<typeof buildStack>, layer: number, col: number) => m.layers[layer].cells[col].map((e) => e.text);

test("an entry joins the group whose skill names it best", () => {
  assert.deepEqual(placeEntry("Snowflake SQL API", rows), { layer: DATA, key: "Snowflake" });
  assert.deepEqual(placeEntry("Tailwind CSS 4", rows), { layer: FRAME, key: "Tailwind CSS" });
  assert.deepEqual(placeEntry("TypeScript", rows), { layer: LANG, key: "TypeScript" });
  assert.deepEqual(placeEntry("OCI", rows), { layer: CLOUD, key: "Oracle Cloud Infrastructure" });
});

test("entries no skill names are sorted by kind and keyed without their version", () => {
  assert.deepEqual(placeEntry("Vite 5", rows), { layer: FRAME, key: "Vite" });
  assert.deepEqual(placeEntry("Firebase Storage", rows), { layer: DATA, key: "Firebase Storage" });
  assert.deepEqual(placeEntry("Twilio Verify", rows), { layer: CLOUD, key: "Twilio Verify" });
  assert.deepEqual(placeEntry("HTML", rows), { layer: LANG, key: "HTML" });
});

test("an entry nothing recognises still lands, in the last group", () => {
  assert.deepEqual(placeEntry("Bun", rows), { layer: CLOUD, key: "Bun" });
});

test("columns are the projects in order, then the roles with anything to show", () => {
  const m = buildStack(rows, projects, roles);
  assert.deepEqual(
    m.columns.map((c) => [c.id, c.kind]),
    [
      ["hush", "project"],
      ["spatialsurge", "project"],
      ["coderschool", "role"],
      ["oracle", "role"],
    ],
  );
  assert.equal(m.columns[2].detail, "Code Coach");
});

test("every layer has one cell per column, entries in the column's own order", () => {
  const m = buildStack(rows, projects, roles);
  assert.deepEqual(
    m.layers.map((l) => l.name),
    ["Languages", "Frameworks", "Data", "Cloud and tools"],
  );
  for (const l of m.layers) assert.equal(l.cells.length, m.columns.length);
  assert.deepEqual(texts(m, FRAME, 0), ["Next.js 16", "React 19", "Tailwind CSS"]);
  assert.deepEqual(texts(m, CLOUD, 0), ["Meta, xAI and OpenRouter models", "Twilio Verify", "Vitest"]);
  assert.deepEqual(texts(m, DATA, 1), ["Snowflake SQL API"]);
  assert.equal(m.layers[DATA].count, 3);
});

test("roles bring their own stack, deduped against the skills their text names", () => {
  const m = buildStack(rows, projects, roles);
  assert.deepEqual(texts(m, LANG, 2), ["Python", "Java", "JavaScript", "HTML", "CSS", "Scratch"]);
  assert.deepEqual(texts(m, FRAME, 2), ["Unity"]);
  assert.deepEqual(texts(m, LANG, 3), ["SQL", "Python"]);
  assert.deepEqual(texts(m, FRAME, 3), ["Oracle APEX", "Tailwind CSS"]);
  assert.deepEqual(texts(m, DATA, 3), ["MongoDB"]);
  assert.deepEqual(texts(m, CLOUD, 3), ["Oracle Cloud Infrastructure"]);
});

test("a role whose text names a skill joins even without a stack", () => {
  const m = buildStack(rows, [], [{ slug: "tutor", role: "Tutor", organization: "Library", text: "Taught Python on weekends.", stack: [] }]);
  assert.deepEqual(texts(m, 0, 0), ["Python"]);
});

test("skills nobody used leave no trace", () => {
  const m = buildStack(rows, projects, roles);
  const used = m.layers.flatMap((l) => l.cells.flat().map((e) => e.key));
  assert.ok(!used.includes("Node.js"));
  assert.ok(!used.includes("Express"));
});

test("a group with nothing in any column is dropped", () => {
  const m = buildStack(rows, [{ ...projects[0], tech: ["React 19"] }], []);
  assert.deepEqual(
    m.layers.map((l) => l.name),
    ["Frameworks"],
  );
});

test("sentences say where an entry was used and what a column used", () => {
  const m = buildStack(rows, projects, roles);
  assert.equal(entrySentence(m, "Tailwind CSS"), "Tailwind CSS: used in Silent Consensus and Oracle (Intern).");
  assert.equal(columnSentence(m, 1), "SpatialSurge used 5 tools: Kotlin, Jetpack Compose, PICO Spatial SDK, Snowflake SQL API and Google Gemini.");
});

test("the light board shows each thing once per layer, most used first, with every column that used it", () => {
  const m = buildStack(rows, projects, roles);
  const board = boardOf(m);
  const lang = board.find((l) => l.name === "Languages")!;
  assert.deepEqual(lang.entries[0], { key: "Python", cols: [2, 3] });
  const frame = board.find((l) => l.name === "Frameworks")!;
  assert.deepEqual(
    frame.entries.find((e) => e.key === "Tailwind CSS"),
    { key: "Tailwind CSS", cols: [0, 3] },
  );
  // Every entry of every cell is on the board exactly once.
  for (const [i, l] of m.layers.entries()) {
    const keys = new Set(l.cells.flat().map((e) => e.key));
    assert.equal(board[i].entries.length, keys.size);
  }
  // Ties keep the order the columns first used them in.
  const once = frame.entries.filter((e) => e.cols.length === 1).map((e) => e.key);
  assert.deepEqual(once.slice(0, 2), ["Next.js", "React"]);
});
