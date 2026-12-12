"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp, type ActionState } from "@/lib/auth";

const LoginSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(8).max(256),
});

const CodeSchema = z.string().regex(/^\d{6}$/);

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = LoginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter a valid email and a password of at least 8 characters." };

  const ip = await clientIp();
  const limit = rateLimit(`login:${ip}`, 8, 15 * 60_000);
  if (!limit.allowed) return { error: `Too many attempts. Try again in about ${Math.ceil(limit.retryInSec / 60)} minutes.` };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: "Email or password is incorrect." };

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  redirect(aal?.nextLevel === "aal2" ? "/login/mfa" : "/admin/security");
}

export async function verifyMfa(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const code = CodeSchema.safeParse(String(formData.get("code") ?? "").replace(/\s/g, ""));
  if (!code.success) return { error: "Enter the 6-digit code from your authenticator app." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const limit = rateLimit(`mfa:${user.id}`, 6, 10 * 60_000);
  if (!limit.allowed) return { error: "Too many codes tried. Wait a few minutes and try again." };

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp.find((f) => f.status === "verified");
  if (!factor) redirect("/admin/security");

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.data });
  if (error) return { error: "That code didn't work. Codes change every 30 seconds, so try the current one." };

  redirect("/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
