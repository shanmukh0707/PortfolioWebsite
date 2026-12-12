import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ipFromHeaders } from "@/lib/client-ip";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; ok?: boolean; fieldErrors?: Record<string, string> };

/** Client IP for rate limiting; see ipFromHeaders for which headers can be trusted. */
export async function clientIp(): Promise<string> {
  return ipFromHeaders(await headers());
}

/**
 * Gate for every admin server action. RLS enforces the same rules in the database;
 * this just gives clearer errors and avoids pointless queries.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect(aal?.nextLevel === "aal2" ? "/login/mfa" : "/admin/security");

  const { data: row } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!row) return { error: "This account is signed in but is not an admin." as const };

  return { supabase, user };
}
