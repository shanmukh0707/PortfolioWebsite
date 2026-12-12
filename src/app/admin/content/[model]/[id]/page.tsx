import { notFound } from "next/navigation";
import { z } from "zod";
import { getModel } from "@/lib/admin/models";
import { createClient } from "@/lib/supabase/server";
import { settings as builtIn } from "@/lib/content";
import { Editor } from "@/components/admin/Editor";

export default async function EditRecord({
  params,
  searchParams,
}: {
  params: Promise<{ model: string; id: string }>;
  searchParams: Promise<{ key?: string | string[] }>;
}) {
  const { model: slug, id } = await params;
  const model = getModel(slug);
  if (!model) notFound();

  const supabase = await createClient();
  let record: Record<string, unknown> | null = null;
  if (id !== "new") {
    if (!z.uuid().safeParse(id).success) notFound();
    const { data } = await supabase.from(model.table).select("*").eq("id", id).maybeSingle();
    if (!data) notFound();
    record = data;
  }

  // The site's order: a new record goes to the end, and the preview puts a project among the hero's dots.
  const sorted = model.fields.some((f) => f.name === "sort_order");
  const { data: order } = sorted ? await supabase.from(model.table).select("id,published,sort_order").order("sort_order") : { data: null };
  const initial: Record<string, string> = {};
  if (!record && order) initial.sort_order = String((order.at(-1)?.sort_order ?? 0) + 10);

  // "Add" from the Overview for a setting that still comes from content.ts starts from its built-in value.
  const key = (await searchParams).key;
  if (!record && model.slug === "settings" && typeof key === "string" && /^[a-z0-9_-]{1,80}$/.test(key)) {
    initial.key = key;
    initial.value = builtIn.find((s) => s.key === key)?.value ?? "";
  }

  const live = (order ?? []).filter((r) => r.published);
  const at = live.findIndex((r) => r.id === id);
  const dots = at >= 0 ? { count: live.length, index: at } : { count: live.length + 1, index: live.length };

  return <Editor key={id} model={model} record={record} initial={initial} dots={dots} />;
}
