import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

// Render /login and /login/mfa per request so proxy.ts's nonce is applied to their
// scripts. Prerendered pages carry no nonce, so the strict CSP would otherwise block them.
export const dynamic = "force-dynamic";

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <div className="theme-admin flex min-h-dvh items-center justify-center bg-bg px-5">{children}</div>;
}
