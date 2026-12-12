/** Pure data shaping for the manga sections (tested in manga.test.ts). */
import type { Experience, Project } from "@/lib/content";
import { canonicalSlug } from "@/lib/slugs";
import { parseStats, type Stat } from "../project/types";
import { projectMedia } from "../project/media";
import { copy } from "./copy";

/** A caption split into its sentences. */
export function sentences(s: string): string[] {
  return (s.match(/[^.!?]+[.!?]*/g) ?? [s]).map((x) => x.trim()).filter(Boolean);
}

/**
 * The statement's beats, one line each: each sentence, with a sentence that turns on "and then" / "then" / "but"
 * split at the turn (the turn gets its own panel). At most three: anything past the third joins it.
 */
export function beats(text: string): string[] {
  const out: string[] = [];
  for (const s of sentences(text)) {
    const m = s.match(/^(.+?)\s+((?:and then|then|but)\s+.+)$/i);
    if (m) out.push(`${m[1]}…`, m[2]);
    else out.push(s);
  }
  return out.length > 3 ? [...out.slice(0, 2), out.slice(2).join(" ")] : out;
}

/** The first name on one line, the rest on the next (a two-line title logo). */
export function nameLines(name: string): string[] {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words.length > 1 ? [words[0], words.slice(1).join(" ")] : words;
}

// ---------- Security practices ----------

/** `asset` is what the attack is after: the last sheet, the one the ink must not reach. */
type Plate = { stages: readonly string[]; result: string; asset: string; parallel?: boolean };

/** What stops the attack in each practice, from the real builds. */
export const PLATES: Record<string, Plate> = {
  portfolio: { stages: ["Request proxy", "Server action", "Postgres RLS"], result: "MFA checked at each boundary", asset: "The admin panel" },
  hush: { stages: ["AES-256-GCM", "Keyed HMAC"], result: "Encrypted storage, keyed lookup", asset: "Phone numbers", parallel: true },
  saathifly: { stages: ["Validate input", "Firestore rules"], result: "Default deny", asset: "The waitlist" },
  hardening: { stages: ["Windows", "Linux"], result: "Linux hardening", asset: "The competition image", parallel: true },
};

export type Practice = {
  n: number;
  title: string;
  attack: string;
  stages: readonly string[];
  parallel: boolean;
  result: string;
  asset: string;
  detail: string;
  proof: { href: string; label: string } | null;
};

/** security_1..4 settings as practices; a practice with no proof project but a hardening title links to its experience entry. */
export function practicesFrom(settings: Record<string, string>, projects: Pick<Project, "slug" | "title">[], experienceSlugs: string[] = []): Practice[] {
  const bySlug = new Map(projects.map((p) => [canonicalSlug(p.slug), p]));
  const out: Practice[] = [];
  for (const n of [1, 2, 3, 4]) {
    const title = settings[`security_${n}`]?.trim();
    if (!title) continue;
    const proofSlug = canonicalSlug(settings[`security_${n}_project`] ?? "");
    const proof = proofSlug ? bySlug.get(proofSlug) : undefined;
    const key = proof ? proofSlug : /harden/i.test(title) ? "hardening" : "";
    const plate = PLATES[key] ?? { stages: [], result: "", asset: "" };
    const volume = key === "hardening" && experienceSlugs.includes("cyberpatriot") ? { href: "#exp-cyberpatriot", label: copy.security.experience } : null;
    out.push({
      n,
      title,
      attack: copy.security.attacks[key] ?? copy.security.attacks.default,
      stages: plate.stages,
      parallel: !!plate.parallel,
      result: plate.result,
      asset: plate.asset,
      detail: settings[`security_${n}_detail`] ?? "",
      proof: proof ? { href: `/projects/${proofSlug}`, label: `${copy.security.proof} ${proof.title}` } : volume,
    });
  }
  return out;
}

// ---------- Work (projects) ----------

export type WorkData = {
  slug: string;
  title: string;
  context: string;
  tagline: string;
  stats: Stat[];
  fileId: string;
  art: { src: string; alt: string } | null;
  /** The phone capture, when there is one; otherwise up to two other screens (SpatialSurge's floating panels). */
  phone: { src: string; alt: string } | null;
  extras: { src: string; alt: string }[];
  status: string;
  role: string;
  team: string;
  link: string | null;
  repo: string | null;
};

/** The project's wide capture, shown full width when its row is open. */
export function workArt(slug: string): WorkData["art"] {
  const wide = projectMedia(slug).find((m) => m.wide);
  return wide ? { src: wide.src, alt: wide.alt } : null;
}

function tallOf(slug: string): WorkData["phone"] {
  const m = projectMedia(slug).find((x) => x.tall);
  return m ? { src: m.src, alt: m.alt } : null;
}

export function workFrom(p: Project, fileId: string): WorkData {
  const slug = canonicalSlug(p.slug);
  return {
    slug,
    title: p.title,
    context: p.context ?? p.year ?? "",
    tagline: p.tagline,
    stats: parseStats(p.stats).slice(0, 3),
    fileId,
    art: workArt(slug),
    phone: tallOf(slug),
    extras: projectMedia(slug)
      .filter((m) => !m.wide && !m.tall && /panel-/.test(m.src))
      .slice(0, 2)
      .map(({ src, alt }) => ({ src, alt })),
    status: p.award ?? p.status_label ?? (p.link_url ? "Live" : ""),
    role: p.my_role ?? "",
    team: p.team ?? "",
    link: p.link_url,
    repo: p.repo_url,
  };
}

// ---------- Experience ----------

export type ExperienceData = Pick<Experience, "slug" | "organization" | "role" | "period" | "location" | "summary" | "highlights" | "kind" | "statement" | "status_label">;

export function experienceFrom(list: Experience[]): ExperienceData[] {
  return list.map(({ slug, organization, role, period, location, summary, highlights, kind, statement, status_label }) => ({
    slug,
    organization,
    role,
    period,
    location,
    summary,
    highlights: highlights ?? [],
    kind,
    statement: statement ?? null,
    status_label: status_label ?? null,
  }));
}
