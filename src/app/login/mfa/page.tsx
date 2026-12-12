"use client";

import { useActionState } from "react";
import { signOut, verifyMfa } from "../actions";
import { ErrorNote, SubmitButton, inputClass } from "@/components/admin/ui";

export default function MfaPage() {
  const [state, action] = useActionState(verifyMfa, {});
  return (
    <div className="w-full max-w-sm space-y-5">
      <form action={action} className="space-y-5">
        <div>
          <h1 className="t-h2">Two-step verification</h1>
          <p className="t-small mt-2 text-muted">Enter the 6-digit code from your authenticator app.</p>
        </div>
        <ErrorNote message={state.error} />
        <label className="block space-y-1.5">
          <span className="t-small text-muted">Code</span>
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]*"
            maxLength={7}
            required
            autoFocus
            className={`${inputClass} text-center text-2xl tracking-[0.4em]`}
          />
        </label>
        <SubmitButton pendingText="Checking…">Verify</SubmitButton>
      </form>
      <form action={signOut}>
        <button type="submit" className="t-small text-dim hover:text-fg">
          Use a different account
        </button>
      </form>
    </div>
  );
}
