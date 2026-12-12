import type { Field, Model } from "./models";

/** A stored value as its form control shows it: lists one item per line, booleans as checked or not. */
export function fieldValue(field: Field, record: Record<string, unknown> | null): string | boolean {
  const v = record?.[field.name];
  if (field.type === "boolean") return record ? Boolean(v) : field.name === "published";
  if (field.type === "list") return Array.isArray(v) ? v.join("\n") : "";
  if (field.type === "number") return v == null ? "0" : String(v);
  return v == null ? "" : String(v);
}

/**
 * Exactly what the editor would submit for `record` with nothing changed, so a row can be saved without opening
 * it (reordering). Every field is sent: `saveRecord` writes them all, and a missing list would save as empty.
 */
export function rowFormData(model: Model, record: Record<string, unknown>): FormData {
  const data = new FormData();
  data.set("_model", model.slug);
  data.set("_id", String(record.id ?? ""));
  for (const f of model.fields) {
    const v = fieldValue(f, record);
    if (typeof v === "string") data.set(f.name, v);
    else if (v) data.set(f.name, "on");
  }
  return data;
}

/** Lowercase words joined by dashes, as the slug field accepts. */
export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}
