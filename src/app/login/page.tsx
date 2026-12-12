"use client";

import { useActionState } from "react";
import { signIn } from "./actions";
import { ErrorNote, SubmitButton, inputClass } from "@/components/admin/ui";

export default function LoginPage() {
  const [state, action] = useActionState(signIn, {});
  return (
    <form action={action} className="w-full max-w-sm space-y-5">
      <div>
        <h1 className="t-h2">Sign in</h1>
        <p className="t-small mt-2 text-muted">Admin access only. You&apos;ll be asked for an authenticator code next.</p>
      </div>
      <ErrorNote message={state.error} />
      <label className="block space-y-1.5">
        <span className="t-small text-muted">Email</span>
        <input name="email" type="email" autoComplete="username" required className={inputClass} />
      </label>
      <label className="block space-y-1.5">
        <span className="t-small text-muted">Password</span>
        <input name="password" type="password" autoComplete="current-password" required minLength={8} className={inputClass} />
      </label>
      <SubmitButton pendingText="Signing in…">Continue</SubmitButton>
    </form>
  );
}
