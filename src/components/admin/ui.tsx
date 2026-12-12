"use client";

import { useFormStatus } from "react-dom";

export const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[15px] text-fg placeholder:text-dim outline-none transition-colors focus:border-accent disabled:opacity-60";

export function SubmitButton({ children, pendingText, variant = "primary" }: { children: React.ReactNode; pendingText?: string; variant?: "primary" | "danger" | "ghost" }) {
  const { pending } = useFormStatus();
  const styles = {
    primary: "bg-fg text-black hover:opacity-85",
    danger: "bg-danger/15 text-danger hover:bg-danger/25",
    ghost: "border border-line text-muted hover:text-fg",
  }[variant];
  return (
    <button type="submit" disabled={pending} className={`rounded-full px-4 py-2 text-[14px] font-medium transition-opacity disabled:opacity-60 ${styles}`}>
      {pending ? (pendingText ?? "Working…") : children}
    </button>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[14px] text-danger">
      {message}
    </p>
  );
}
