import { mentions, tokens, type SkillRow } from "@/lib/skill-proof";

/**
 * What each project and role was built with, by layer of the stack: one column per published project (in the
 * Projects stage's order), then the roles with something to show; one layer per skill group (languages,
 * frameworks, data, cloud and tools). Each column's cell in a layer lists everything it used there: a project's
 * whole tech list (versions and all), a role's own stack (the `stack_<slug>` setting) plus the skills its text
 * names. Nothing is invented, and nothing is left out: an entry no skill names is sorted into a layer by what kind
 * of thing it is. The light board (boardOf) shows each thing once per layer, with every column that used it.
 */

export type StackProject = { slug: string; title: string; accent: string; tech: string[]; year: string | null; fileId?: string };
export type StackRole = { slug: string; role: string; organization: string; text: string; stack: string[] };

export type Column = {
  index: number;
  id: string;
  kind: "project" | "role";
  /** Project title, or the organization for a role. */
  title: string;
  /** The role's title ("Code Coach"), or the project's year. */
  detail: string | null;
  /** The project's colour (stage-config.ts); roles are neutral. */
  accent: string;
  /** The case study, for projects. */
  href: string | null;
  /** Its write-up ID (lib/dossier.ts), for projects. */
  fileId?: string;
};

/** One thing a column used, as written, and the key that traces it across columns ("Tailwind CSS 4" → "Tailwind CSS"). */
export type Entry = { text: string; key: string };

export type Layer = {
  slug: string;
  name: string;
  /** One list per column, in the column's own order. */
  cells: Entry[][];
  /** How many columns used anything in this layer. */
  count: number;
};

export type StackModel = { columns: Column[]; layers: Layer[] };

export const NEUTRAL = "#e6e8ec";

/** Other names a skill goes by in tech lists. */
const ALIASES: Record<string, string[]> = { "oracle cloud infrastructure": ["OCI"] };

type Kind = "language" | "data" | "framework" | "cloud";

/** What kind of thing an entry is, for entries no skill names. Checked in this order; anything else is a tool. */
const KINDS: [Kind, RegExp][] = [
  ["language", /^(python|java|kotlin|swift|go|rust|ruby|php|c|c\+\+|c#|dart|html|css|sql|bash|scratch|typescript|javascript)$/i],
  ["data", /\b(postgres\w*|mysql|sqlite|mongo\w*|firestore|prisma|snowflake|redis|zod|supabase|dynamo\w*|data|storage|database)\b/i],
  ["framework", /\b(react|next(\.js)?|vite|vue|svelte|angular|tailwind|framer|motion|gsap|lenis|three|compose|swiftui|flutter|expo|sdk|okhttp|pdf\.js|apex|unity|express|django|flask|fastapi|spring)\b/i],
];

/** Which group plays each kind's part, by its slug or name. */
const GROUP_KIND: [Kind, RegExp][] = [
  ["language", /lang/i],
  ["framework", /frame|front|\bui\b|interface/i],
  ["data", /data|back|stor|\bdb\b/i],
  ["cloud", /cloud|tool|infra|ops/i],
];

const unversioned = (s: string) => s.replace(/\s+v?\d[\w.-]*$/i, "").trim() || s;

/** The group an entry belongs to (an index into `rows`) and its trace key. */
export function placeEntry(text: string, rows: SkillRow[]): { layer: number; key: string } {
  let best: { layer: number; key: string; score: number } | null = null;
  rows.forEach((row, layer) => {
    for (const k of row.keys) {
      for (const tok of tokens(k.name)) {
        const names = [tok, ...(ALIASES[tok.toLowerCase()] ?? [])];
        if (names.some((n) => mentions(text, n)) && (!best || tok.length > best.score)) best = { layer, key: tok, score: tok.length };
      }
    }
  });
  if (best) {
    const { layer, key } = best;
    return { layer, key };
  }
  const key = unversioned(text);
  const kind = KINDS.find(([, re]) => re.test(key))?.[0] ?? "cloud";
  const rule = GROUP_KIND.find(([k]) => k === kind)![1];
  const layer = rows.findIndex((r) => rule.test(r.slug) || rule.test(r.name));
  return { layer: layer >= 0 ? layer : rows.length - 1, key };
}

/** A role's stack, then the skills its text names that the stack doesn't already cover. */
function roleEntries(role: StackRole, rows: SkillRow[]): string[] {
  const out = [...role.stack];
  const have = new Set(out.map((t) => placeEntry(t, rows).key.toLowerCase()));
  for (const row of rows) {
    for (const k of row.keys) {
      for (const tok of tokens(k.name)) {
        if (mentions(role.text, tok) && !have.has(tok.toLowerCase())) {
          out.push(tok);
          have.add(tok.toLowerCase());
        }
      }
    }
  }
  return out;
}

export function buildStack(rows: SkillRow[], projects: StackProject[], roles: StackRole[] = []): StackModel {
  const columns: Column[] = projects.map((p, i) => ({
    index: i,
    id: p.slug,
    kind: "project",
    title: p.title,
    detail: p.year,
    accent: p.accent,
    href: `/projects/${p.slug}`,
    fileId: p.fileId,
  }));
  const stacks: string[][] = projects.map((p) => p.tech);
  for (const r of roles) {
    const entries = roleEntries(r, rows);
    if (!entries.length) continue;
    columns.push({ index: columns.length, id: r.slug, kind: "role", title: r.organization, detail: r.role, accent: NEUTRAL, href: null });
    stacks.push(entries);
  }
  const cells: Entry[][][] = rows.map(() => columns.map(() => []));
  stacks.forEach((stack, col) => {
    for (const text of stack) {
      const { layer, key } = placeEntry(text, rows);
      if (layer >= 0) cells[layer][col].push({ text, key });
    }
  });
  const layers = rows
    .map((row, i) => ({ slug: row.slug, name: row.name, cells: cells[i], count: cells[i].filter((c) => c.length).length }))
    .filter((l) => l.count > 0);
  return { columns, layers };
}

export const listOf = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/** "Silent Consensus" or "TheCoderSchool (Code Coach)". */
export const columnName = (c: Column) => (c.kind === "role" && c.detail ? `${c.title} (${c.detail})` : c.title);

/** One sentence on a column, for its accessible description and the caption when it's pinned. */
export function columnSentence(model: StackModel, col: number): string {
  const c = model.columns[col];
  const used = model.layers.flatMap((l) => l.cells[col].map((e) => e.text));
  if (!used.length) return `${columnName(c)} lists nothing yet.`;
  return `${columnName(c)} used ${used.length} ${used.length === 1 ? "tool" : "tools"}: ${listOf(used)}.`;
}

/** One sentence on an entry's key: every column that used it. */
export function entrySentence(model: StackModel, key: string): string {
  const where = model.columns.filter((_, i) => model.layers.some((l) => l.cells[i].some((e) => e.key === key))).map(columnName);
  return where.length ? `${key}: used in ${listOf(where)}.` : `${key}: not used yet.`;
}

/** One thing on the light board: shown once per layer, with every column that used it. */
export type BoardEntry = { key: string; cols: number[] };
export type BoardLayer = { slug: string; name: string; entries: BoardEntry[] };

/** Each layer's entries, one per trace key, most used first (ties keep the order they first appear in). */
export function boardOf(model: StackModel): BoardLayer[] {
  return model.layers.map((l) => {
    const seen = new Map<string, BoardEntry & { at: number }>();
    l.cells.forEach((cell, col) =>
      cell.forEach((e) => {
        const b = seen.get(e.key) ?? { key: e.key, cols: [], at: seen.size };
        if (!b.cols.includes(col)) b.cols.push(col);
        seen.set(e.key, b);
      }),
    );
    const entries = [...seen.values()].sort((a, b) => b.cols.length - a.cols.length || a.at - b.at).map(({ key, cols }) => ({ key, cols }));
    return { slug: l.slug, name: l.name, entries };
  });
}
