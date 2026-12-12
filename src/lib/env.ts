import type { CookieOptions } from "@supabase/ssr";
import { RETENTION_SECONDS } from "./retention";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** True when the public Supabase env vars are set. The site still renders without them (fallback content). */
export function hasSupabaseEnv(): boolean {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_ANON_KEY.length > 20;
}

/** Cookie attributes applied to every auth cookie. httpOnly is possible because no Supabase client ever runs in the browser. */
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

/**
 * Supabase's options for an auth cookie with ours on top. No auth cookie outlives RETENTION_SECONDS (Supabase asks
 * for 400 days), and a deletion stays a deletion: @supabase/ssr signs out by setting maxAge 0.
 */
export function authCookieOptions(options: CookieOptions = {}): CookieOptions {
  const maxAge = options.maxAge === 0 ? 0 : Math.min(options.maxAge ?? RETENTION_SECONDS, RETENTION_SECONDS);
  return { ...options, ...AUTH_COOKIE_OPTIONS, maxAge };
}
