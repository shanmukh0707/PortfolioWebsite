import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, authCookieOptions, hasSupabaseEnv } from "@/lib/env";

/**
 * Runs on every request:
 *   1. Generates a per-request nonce and sets a strict Content-Security-Policy.
 *   2. Refreshes the Supabase session cookie (httpOnly) when one exists.
 *   3. Gates /admin behind login + verified TOTP (AAL2). Users without a factor are forced to enroll.
 */

function buildCsp(nonce: string): string {
  const supabaseOrigin = hasSupabaseEnv() ? new URL(SUPABASE_URL).origin : "";
  const dev = process.env.NODE_ENV !== "production";
  return [
    "default-src 'self'",
    // strict-dynamic lets Next's nonced bootstrap scripts load their chunks; 'unsafe-eval' only in dev for HMR.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    // Framer Motion and react-three-fiber set inline style attributes at runtime.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin} ${supabaseOrigin.replace("https://", "wss://")}` : ""}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    dev ? "" : "upgrade-insecure-requests",
  ]
    .filter(Boolean)
    .join("; ");
}

function redirectWithCookies(url: URL, from: NextResponse): NextResponse {
  const res = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  res.headers.set("Content-Security-Policy", from.headers.get("Content-Security-Policy") ?? "");
  return res;
}

export async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);

  const path = request.nextUrl.pathname;
  const isAdmin = path.startsWith("/admin");
  const isLogin = path.startsWith("/login");
  if (!isAdmin && !isLogin) return response;

  if (!hasSupabaseEnv()) {
    // Admin cannot work without a database; the admin layout renders setup instructions.
    return response;
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: requestHeaders } });
        response.headers.set("Content-Security-Policy", csp);
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, authCookieOptions(options)),
        );
      },
    },
  });

  // getUser() validates the JWT against Supabase; never trust getSession() here.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const to = (p: string) => redirectWithCookies(new URL(p, request.url), response);

  if (!user) {
    if (isAdmin) return to("/login");
    if (path === "/login/mfa") return to("/login");
    return response;
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const hasFactor = aal?.nextLevel === "aal2";
  const verified = aal?.currentLevel === "aal2";

  if (isAdmin) {
    if (hasFactor && !verified) return to("/login/mfa");
    if (!hasFactor && !path.startsWith("/admin/security")) return to("/admin/security");
    return response;
  }

  // Logged-in user hitting /login pages: send them to the right step.
  if (verified) return to("/admin");
  if (hasFactor && path !== "/login/mfa") return to("/login/mfa");
  if (!hasFactor && path !== "/admin/security") return to("/admin/security");
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and Next internals.
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|resume.pdf|models/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|glb|ico)$).*)",
  ],
};
