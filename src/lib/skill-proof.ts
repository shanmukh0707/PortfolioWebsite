import type { Project, SkillGroup } from "./content";
import { canonicalSlug } from "./slugs";

export type Proof = { slug: string; title: string };
export type SkillKey = { name: string; proof: Proof[] };
export type SkillRow = { slug: string; name: string; keys: SkillKey[] };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "AI APIs (OpenAI, Gemini, ElevenLabs)" → ["AI APIs", "OpenAI", "Gemini", "ElevenLabs"]; "React and Next.js" → ["React", "Next.js"]. */
export function tokens(skill: string): string[] {
  return skill
    .replace(/\(([^)]*)\)/g, ",$1")
    .split(/,|\band\b/)
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Whole-word, case-insensitive: "Java" doesn't match "JavaScript", "SQL" does match "Snowflake SQL API". */
export function mentions(tech: string, token: string): boolean {
  return new RegExp(`(^|[^A-Za-z0-9])${escape(token)}($|[^A-Za-z0-9])`, "i").test(tech);
}

/** Each skill group as a row of keys, each key listing the published projects whose stack uses it. */
export function skillRows(groups: SkillGroup[], projects: Project[]): SkillRow[] {
  return groups.map((g) => ({
    slug: g.slug,
    name: g.name,
    keys: g.items.map((name) => {
      const ts = tokens(name);
      const proof = projects
        .filter((p) => p.tech.some((t) => ts.some((tok) => mentions(t, tok))))
        .map((p) => ({ slug: canonicalSlug(p.slug), title: p.title }));
      return { name, proof };
    }),
  }));
}
