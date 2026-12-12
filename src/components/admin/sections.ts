import { ROLE_MAX } from "@/lib/admin/attention";

/**
 * How the editor lays out each content type. Layout only: every field in models.ts is still on the form (any not
 * named here lands in "More"), so the save action gets exactly what it always did.
 */

export type Section = { title: string; fields: string[]; closed?: boolean; summary?: string };

type Layout = {
  sections: Section[];
  /** Field a new record's slug is made from until the slug is typed by hand. */
  slugFrom?: string;
  /** Why the slug (or key) is locked on a saved record, and what changing it breaks. */
  lock: { note: string; warn: string };
};

export const layouts: Record<string, Layout> = {
  projects: {
    sections: [
      { title: "Basics", fields: ["title", "slug", "context", "year", "team"] },
      { title: "On the homepage", fields: ["my_role", "tagline", "award", "status_label", "featured"] },
      { title: "Links", fields: ["link_url", "repo_url", "image_url"] },
      {
        title: "Case study",
        closed: true,
        summary: "The problem · How it works · What I learned · Highlight numbers",
        fields: ["problem", "steps", "learnings", "stats", "description", "highlights", "tech", "security_note"],
      },
    ],
    slugFrom: "title",
    lock: { note: "Locked: it’s the page’s address, and links point to it.", warn: "Links to the old address stop working." },
  },
  experience: {
    sections: [
      { title: "Basics", fields: ["role", "organization", "slug", "kind", "period", "location"] },
      { title: "Story", fields: ["statement", "summary", "highlights"] },
      { title: "Extras", fields: ["status_label", "image_url"] },
    ],
    slugFrom: "organization",
    lock: { note: "Locked: the Skills chart finds this role’s stack_<slug> setting by it.", warn: "Rename its stack_ setting to match." },
  },
  skills: {
    sections: [{ title: "Group", fields: ["name", "slug", "items"] }],
    slugFrom: "name",
    lock: { note: "Locked so nothing that points to it breaks.", warn: "Anything that points to the old slug stops finding it." },
  },
  settings: {
    sections: [{ title: "Setting", fields: ["key", "value"] }],
    lock: { note: "Locked: the site reads this setting by its key.", warn: "The site falls back to the built-in value for the old key." },
  },
};

/** Fields kept short enough for where the site shows them. Past `max` the counter turns orange; saving still works. */
export const limits: Record<string, { max: number; note: string; over: string }> = {
  my_role: { max: ROLE_MAX, note: "Under the name on the hero’s Action Button.", over: "the hero wraps it to a fourth line on phones" },
  // Two lines of the tagline under the name in Projects: measured ~98 characters on a 390 px phone, 136 or more on laptops.
  tagline: { max: 95, note: "Under the name in Projects.", over: "Projects wraps it to a third line on phones" },
};

/** One-line fields that are usually a sentence: shown as a few wrapping lines, and Enter doesn't add a line break. */
export const wraps: Record<string, number> = { my_role: 3, tagline: 2, statement: 2, security_note: 2 };

/** Handled by the editor's buttons and the list's ordering rather than as fields. */
export const managed = new Set(["published", "sort_order"]);
