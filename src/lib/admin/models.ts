import { z } from "zod";

/**
 * Every content type the admin panel can edit is described here.
 * To add a new type later: create the table in Supabase (copy the pattern in
 * supabase/migrations/0001_init.sql), add an entry below, and the list/edit
 * pages appear automatically at /admin/content/<slug>.
 */

export type FieldType = "text" | "slug" | "textarea" | "list" | "boolean" | "number" | "url" | "select";

export type Field = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  options?: readonly string[];
  rows?: number;
};

export type Model = {
  slug: string;
  table: string;
  label: string;
  singular: string;
  titleField: string;
  subtitleField?: string;
  orderBy: string;
  fields: Field[];
};

const common: Field[] = [
  { name: "published", label: "Published", type: "boolean", help: "Unpublished rows are hidden from the site but kept here." },
  { name: "sort_order", label: "Sort order", type: "number", help: "Lower numbers appear first." },
];

export const models: Record<string, Model> = {
  projects: {
    slug: "projects",
    table: "projects",
    label: "Projects",
    singular: "project",
    titleField: "title",
    subtitleField: "tagline",
    orderBy: "sort_order",
    fields: [
      { name: "title", label: "Title", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", required: true, help: "Lowercase letters, numbers and dashes. Must be unique." },
      { name: "tagline", label: "Tagline", type: "text", required: true, help: "One line shown under the title." },
      { name: "description", label: "Description", type: "textarea", required: true, rows: 4, help: "Summary paragraph. The project page shows it when The problem and How it works are empty." },
      { name: "highlights", label: "Highlights", type: "list", help: "One per line. Listed under \"Under the hood\" on the project page." },
      { name: "tech", label: "Tech", type: "list", help: "One per line, e.g. React 19." },
      {
        name: "security_note",
        label: "Security line",
        type: "text",
        help: "One-line security summary, shown on the project page when Highlights is empty. Wrap one keyword in backticks to set it in mono, e.g. `aes-256-gcm` encrypted phone numbers.",
      },
      { name: "award", label: "Award", type: "text", help: "Optional, shown as orange text, e.g. 2nd Place · SHPE Vibra ATL." },
      { name: "status_label", label: "Status label", type: "text", help: "Optional, shown as orange text, e.g. New or In development." },
      { name: "link_url", label: "Live link", type: "url" },
      { name: "repo_url", label: "Source link", type: "url" },
      { name: "image_url", label: "Image URL", type: "url", help: "Optional screenshot. Use an https link, e.g. from Supabase Storage." },
      { name: "year", label: "Year", type: "text", help: "Free text, e.g. 2026 or In progress." },
      { name: "featured", label: "Featured", type: "boolean", help: "Featured projects get the large layout." },
      // Case study on /projects/<slug> (0003_project_pages.sql).
      { name: "context", label: "Event and date", type: "text", help: "Shown above the title on the project page, e.g. HackGT 13 · September 2026." },
      { name: "my_role", label: "My role", type: "text", help: "One sentence on what you built." },
      { name: "team", label: "Team", type: "text", help: "Teammates, e.g. Shamit Basu and Akarsh Duddu. Leave empty for solo work." },
      { name: "problem", label: "The problem", type: "textarea", rows: 4 },
      { name: "steps", label: "How it works", type: "list", help: "One step per line, in order." },
      { name: "stats", label: "Highlight numbers", type: "list", help: "One per line as value | label, e.g. 156 | unit tests. Up to four look best." },
      { name: "learnings", label: "What I learned", type: "list", help: "One per line." },
      ...common,
    ],
  },
  experience: {
    slug: "experience",
    table: "experiences",
    label: "Experience",
    singular: "entry",
    titleField: "role",
    subtitleField: "organization",
    orderBy: "sort_order",
    fields: [
      { name: "role", label: "Role or title", type: "text", required: true },
      { name: "organization", label: "Organization", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "kind", label: "Type", type: "select", required: true, options: ["work", "research", "education", "activity", "credential"] },
      { name: "period", label: "Period", type: "text", required: true, help: "e.g. Aug 2024 to May 2025" },
      { name: "location", label: "Location", type: "text" },
      { name: "summary", label: "Summary", type: "textarea", required: true, rows: 2 },
      { name: "highlights", label: "Highlights", type: "list", help: "One per line." },
      {
        name: "statement",
        label: "Statement",
        type: "text",
        help: "Large headline for work and research entries, e.g. Threat modeling cameras that see in events, not frames.",
      },
      { name: "status_label", label: "Status label", type: "text", help: "Optional, shown as orange text, e.g. In progress." },
      { name: "image_url", label: "Image URL", type: "url", help: "Optional photo shown beside the statement. Use an https link." },
      ...common,
    ],
  },
  skills: {
    slug: "skills",
    table: "skill_groups",
    label: "Skills",
    singular: "skill group",
    titleField: "name",
    orderBy: "sort_order",
    fields: [
      { name: "name", label: "Group name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "slug", required: true },
      { name: "items", label: "Skills", type: "list", required: true, help: "One per line." },
      ...common,
    ],
  },
  settings: {
    slug: "settings",
    table: "settings",
    label: "Site settings",
    singular: "setting",
    titleField: "key",
    subtitleField: "value",
    orderBy: "key",
    fields: [
      { name: "key", label: "Key", type: "slug", required: true, help: "Used by the site code, e.g. headline, email, github_url." },
      { name: "value", label: "Value", type: "textarea", rows: 4 },
    ],
  },
};

export function getModel(slug: string): Model | null {
  return Object.prototype.hasOwnProperty.call(models, slug) ? models[slug] : null;
}

const safeUrl = z
  .url({ protocol: /^https?$/ })
  .max(2048)
  .refine((u) => !/^\s*javascript:/i.test(u), "Only http(s) links are allowed.");

function fieldSchema(f: Field): z.ZodTypeAny {
  switch (f.type) {
    case "text": {
      const s = z.string().trim().max(500);
      return f.required ? s.min(1, `${f.label} is required.`) : s.transform((v) => (v === "" ? null : v));
    }
    case "slug":
      return z
        .string()
        .trim()
        .min(1, `${f.label} is required.`)
        .max(80)
        .regex(/^[a-z0-9_]+(?:-[a-z0-9_]+)*$/, "Use lowercase letters, numbers, underscores and dashes.");
    case "textarea": {
      const s = z.string().trim().max(10_000);
      return f.required ? s.min(1, `${f.label} is required.`) : s;
    }
    case "list":
      return z.preprocess(
        (v) =>
          String(v ?? "")
            .split(/\r?\n/)
            .map((x) => x.trim())
            .filter(Boolean),
        f.required ? z.array(z.string().max(300)).min(1, `${f.label} needs at least one line.`).max(60) : z.array(z.string().max(300)).max(60),
      );
    case "boolean":
      return z.preprocess((v) => v === "on" || v === "true", z.boolean());
    case "number":
      return z.preprocess((v) => (v === "" || v == null ? 0 : Number(v)), z.number().int().min(-100_000).max(100_000));
    case "url":
      return z.preprocess((v) => (String(v ?? "").trim() === "" ? null : String(v).trim()), safeUrl.nullable());
    case "select":
      return z.enum(f.options as [string, ...string[]]);
  }
}

export function parseForm(model: Model, formData: FormData) {
  const shape: Record<string, z.ZodTypeAny> = {};
  const raw: Record<string, FormDataEntryValue | null> = {};
  for (const f of model.fields) {
    shape[f.name] = fieldSchema(f);
    raw[f.name] = formData.get(f.name);
  }
  const result = z.object(shape).safeParse(raw);
  if (result.success) return { success: true as const, data: result.data as Record<string, unknown> };
  const fieldErrors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { success: false as const, fieldErrors };
}
