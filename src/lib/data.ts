import { writeupIds } from "./dossier";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import * as seed from "@/lib/content";
import type { Experience, Project, SkillGroup } from "@/lib/content";
import { canonicalSlug } from "@/lib/slugs";

export type SiteContent = {
  settings: Record<string, string>;
  projects: Project[];
  experiences: Experience[];
  skillGroups: SkillGroup[];
  source: "database" | "fallback";
};

export { canonicalSlug, isAliasSlug } from "@/lib/slugs";

// Columns added by later migrations (0002, 0003). A database that hasn't run them yet returns rows without
// these keys, so they come from the seed entry for the same project instead of rendering blank.
const LATER_COLUMNS = [
  "security_note",
  "award",
  "status_label",
  "context",
  "my_role",
  "team",
  "problem",
  "steps",
  "stats",
  "learnings",
] as const;

function withLaterColumns(p: Project): Project {
  const fromSeed = seed.projects.find((s) => canonicalSlug(s.slug) === canonicalSlug(p.slug));
  if (!fromSeed) return p;
  const out: Project = { ...p };
  for (const key of LATER_COLUMNS) {
    if (out[key] === undefined) (out as Record<string, unknown>)[key] = fromSeed[key];
  }
  return out;
}

function fallback(): SiteContent {
  return {
    settings: Object.fromEntries(seed.settings.map((s) => [s.key, s.value])),
    projects: seed.projects.filter((p) => p.published),
    experiences: seed.experiences.filter((e) => e.published),
    skillGroups: seed.skillGroups.filter((g) => g.published),
    source: "fallback",
  };
}

/**
 * Loads everything the public site needs in one place. Falls back to seed content if the database is unreachable.
 * Cached per request, so a page and its metadata share one round trip.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const supabase = createPublicClient();
  if (!supabase) return fallback();

  try {
    const [settings, projects, experiences, skillGroups] = await Promise.all([
      supabase.from("settings").select("key,value"),
      supabase.from("projects").select("*").eq("published", true).order("sort_order"),
      supabase.from("experiences").select("*").eq("published", true).order("sort_order"),
      supabase.from("skill_groups").select("*").eq("published", true).order("sort_order"),
    ]);
    const failed = [settings, projects, experiences, skillGroups].find((r) => r.error);
    if (failed) throw failed.error;

    const settingMap = Object.fromEntries((settings.data ?? []).map((s) => [s.key, s.value]));
    // Any key missing from the database falls back to the seed value so new keys never render blank.
    for (const s of seed.settings) if (!(s.key in settingMap)) settingMap[s.key] = s.value;

    return {
      settings: settingMap,
      projects: ((projects.data ?? []) as Project[]).map(withLaterColumns),
      experiences: (experiences.data ?? []) as Experience[],
      skillGroups: (skillGroups.data ?? []) as SkillGroup[],
      source: "database",
    };
  } catch (err) {
    console.error("Falling back to seed content:", err);
    return fallback();
  }
});

export type ProjectPageData = {
  project: Project;
  /** The project after this one in the list, wrapping around; null when it's the only one. */
  next: Project | null;
  settings: Record<string, string>;
  /** Its write-up ID on the homepage index (lib/dossier.ts). */
  fileId: string;
  /** Its place in the list (the chapter number is index + 1). */
  index: number;
  /** The next project's write-up ID, for its card. */
  nextFileId: string;
};

/** One published project by its canonical slug, for /projects/<slug>. */
export async function getProjectPage(slug: string): Promise<ProjectPageData | null> {
  const content = await getSiteContent();
  const list = content.projects;
  const index = list.findIndex((p) => canonicalSlug(p.slug) === slug);
  if (index < 0) return null;
  const next = list.length > 1 ? list[(index + 1) % list.length] : null;
  const ids = writeupIds(list.map((p) => ({ slug: canonicalSlug(p.slug), year: p.year, context: p.context })));
  const fileId = ids.get(slug) ?? "";
  const nextFileId = next ? (ids.get(canonicalSlug(next.slug)) ?? "") : "";
  return { project: list[index], next, settings: content.settings, fileId, index, nextFileId };
}
