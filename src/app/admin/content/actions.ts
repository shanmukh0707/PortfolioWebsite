"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getModel, parseForm } from "@/lib/admin/models";
import { requireAdmin, type ActionState } from "@/lib/auth";

const Id = z.uuid();

function friendlyDbError(message: string): string {
  if (/duplicate key|unique/i.test(message)) return "That slug or key is already used by another row.";
  if (/row-level security/i.test(message)) return "The database refused the change. Make sure you're an admin with two-step verification.";
  return "The change could not be saved.";
}

export async function saveRecord(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const model = getModel(String(formData.get("_model") ?? ""));
  if (!model) return { error: "Unknown content type." };
  const rawId = String(formData.get("_id") ?? "");
  const id = rawId ? Id.safeParse(rawId) : null;
  if (id && !id.success) return { error: "Invalid record id." };

  const gate = await requireAdmin();
  if ("error" in gate) return { error: gate.error };

  const parsed = parseForm(model, formData);
  if (!parsed.success) return { error: "Fix the highlighted fields.", fieldErrors: parsed.fieldErrors };

  const query = id
    ? gate.supabase.from(model.table).update(parsed.data).eq("id", id.data)
    : gate.supabase.from(model.table).insert(parsed.data);
  const { error } = await query;
  if (error) {
    console.error(`[admin] save ${model.table} failed:`, error.message);
    return { error: friendlyDbError(error.message) };
  }

  revalidatePath("/");
  revalidatePath(`/admin/content/${model.slug}`);
  redirect(`/admin/content/${model.slug}`);
}

export async function deleteRecord(formData: FormData): Promise<void> {
  const model = getModel(String(formData.get("_model") ?? ""));
  const id = Id.safeParse(String(formData.get("_id") ?? ""));
  if (!model || !id.success) return;

  const gate = await requireAdmin();
  if ("error" in gate) return;

  const { error } = await gate.supabase.from(model.table).delete().eq("id", id.data);
  if (error) console.error(`[admin] delete ${model.table} failed:`, error.message);

  revalidatePath("/");
  revalidatePath(`/admin/content/${model.slug}`);
  redirect(`/admin/content/${model.slug}`);
}
