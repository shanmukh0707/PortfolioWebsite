import type { Project } from "@/lib/content";
import { parseStats, type Stat } from "@/components/project/types";

/**
 * The site reads like a file of published security research: every project gets a write-up ID, a date line and a
 * read time, the way advisories and research write-ups are filed. Pure functions so the homepage index, the case
 * studies and the tests agree.
 */

/** Initials the IDs are filed under. */
export const FILE_PREFIX = "SC";

/**
 * "SC-2026-01": the year it was made and its place among that year's projects, in the order the site lists them
 * (so the newest-listed of a year is 01). The year comes from the year field, else from the context line ("HackGT 13 ·
 * September 2026"); undated projects file under "ND" (no date), the way undated records are marked.
 */
export function writeupIds(projects: (Pick<Project, "slug" | "year"> & { context?: string | null })[]): Map<string, string> {
  const seen = new Map<string, number>();
  const out = new Map<string, string>();
  for (const p of projects) {
    const year = (p.year ?? "").match(/\d{4}/)?.[0] ?? (p.context ?? "").match(/\b(19|20)\d{2}\b/)?.[0] ?? "ND";
    const n = (seen.get(year) ?? 0) + 1;
    seen.set(year, n);
    out.set(p.slug, `${FILE_PREFIX}-${year}-${String(n).padStart(2, "0")}`);
  }
  return out;
}

const WORDS_PER_MINUTE = 220;
const words = (s: string | null | undefined) => (s ?? "").split(/\s+/).filter(Boolean).length;

/** The facts line under a write-up's title: where (the context), when (unless the context already says), the read time. */
export function factsOf(p: Partial<Project>): string[] {
  const where = p.context || p.award || "";
  const when = p.year && !where.includes(p.year) ? p.year : "";
  return [where, when, `${readMinutes(p)} min read`].filter(Boolean);
}

/** Minutes to read the case study: everything written on it, at an unhurried pace, never under one. */
export function readMinutes(p: Partial<Project>): number {
  const parts = [p.tagline, p.description, p.context, p.my_role, p.team, p.problem, p.security_note, ...(p.steps ?? []), ...(p.learnings ?? []), ...(p.highlights ?? [])];
  const total = parts.reduce((n, s) => n + words(s), 0);
  return Math.max(1, Math.round(total / WORDS_PER_MINUTE));
}

/**
 * The one number each project leads with on the homepage, curated for the five projects (a later one uses its first
 * stat). Never a security number: how each project is protected is the Security section's to say.
 */
const IMPACT: Record<string, Stat> = {
  hush: { value: "156", label: "unit tests, plus an end-to-end browser check" },
  alivio: { value: "$22,555", label: "in overcharges found on a single bill" },
  spatialsurge: { value: "5", label: "spatial panels, each its own window" },
  portfolio: { value: "0", label: "third-party requests for the 3D scene" },
  saathifly: { value: "12 h", label: "matching window on the same route" },
};

export function impactFor(slug: string, p: Pick<Project, "stats">): Stat | null {
  return Object.prototype.hasOwnProperty.call(IMPACT, slug) ? IMPACT[slug] : (parseStats(p.stats)[0] ?? null);
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "site";
  }
}
