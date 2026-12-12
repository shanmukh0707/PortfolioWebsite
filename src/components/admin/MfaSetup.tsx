"use client";

import { useActionState, useState, useTransition } from "react";
import { confirmEnrollment, startEnrollment, type EnrollState } from "@/app/admin/security/actions";
import { ErrorNote, SubmitButton, inputClass } from "./ui";

export function MfaSetup() {
  const [enroll, setEnroll] = useState<EnrollState | null>(null);
  const [starting, startTransition] = useTransition();
  const [state, action] = useActionState(confirmEnrollment, {});

  const current = state.factorId ? state : enroll;

  if (!current?.factorId) {
    return (
      <div className="mt-6 space-y-4">
        <ErrorNote message={enroll?.error} />
        <button
          type="button"
          disabled={starting}
          onClick={() => startTransition(async () => setEnroll(await startEnrollment()))}
          className="rounded-full bg-fg px-4 py-2 text-[14px] font-medium text-black hover:opacity-85 disabled:opacity-60"
        >
          {starting ? "Generating…" : "Show QR code"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6 space-y-6">
      <input type="hidden" name="factorId" value={current.factorId} />
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {current.qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.qr} alt="QR code for your authenticator app" width={192} height={192} className="rounded-xl bg-white p-2" />
        ) : null}
        <div className="t-small text-muted">
          <p>Can&apos;t scan? Enter this key manually:</p>
          <code className="mt-2 block break-all rounded-lg border border-line bg-surface px-3 py-2 text-fg">{current.secret}</code>
        </div>
      </div>
      <ErrorNote message={state.error} />
      <label className="block max-w-xs space-y-1.5">
        <span className="t-small text-muted">6-digit code</span>
        <input
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={7}
          required
          className={`${inputClass} text-center text-2xl tracking-[0.4em]`}
        />
      </label>
      <SubmitButton pendingText="Verifying…">Turn on two-step verification</SubmitButton>
    </form>
  );
}
