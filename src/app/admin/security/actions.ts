"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionState } from "@/lib/auth";

export type EnrollState = ActionState & { factorId?: string; qr?: string; secret?: string };

/** Starts TOTP enrollment. Any half-finished (unverified) factors are discarded first so the name doesn't collide. */
export async function startEnrollment(): Promise<EnrollState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? []) {
    if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }

  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator app" });
  if (error || !data) return { error: "Could not start setup. Try again." };

  const qr = data.totp.qr_code.startsWith("data:")
    ? data.totp.qr_code
    : `data:image/svg+xml;utf8,${encodeURIComponent(data.totp.qr_code)}`;
  return { factorId: data.id, qr, secret: data.totp.secret };
}

const Code = z.string().regex(/^\d{6}$/);

export async function confirmEnrollment(prev: EnrollState, formData: FormData): Promise<EnrollState> {
  const factorId = z.uuid().safeParse(String(formData.get("factorId") ?? ""));
  const code = Code.safeParse(String(formData.get("code") ?? "").replace(/\s/g, ""));
  if (!factorId.success) return { error: "Setup expired. Start again." };
  if (!code.success) return { ...prev, error: "Enter the 6-digit code shown in your app." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const limit = rateLimit(`enroll:${user.id}`, 6, 10 * 60_000);
  if (!limit.allowed) return { ...prev, error: "Too many attempts. Wait a few minutes." };

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factorId.data, code: code.data });
  if (error) return { ...prev, error: "That code didn't match. Make sure your phone's clock is correct and try the current code." };

  redirect("/admin");
}

/** Removing a factor requires AAL2 (enforced by Supabase). The user is then forced to enroll a new one. */
export async function removeFactor(formData: FormData): Promise<void> {
  const factorId = z.uuid().safeParse(String(formData.get("factorId") ?? ""));
  if (!factorId.success) return;
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.unenroll({ factorId: factorId.data });
  if (error) console.error("[admin] unenroll failed:", error.message);
  redirect("/admin/security");
}
