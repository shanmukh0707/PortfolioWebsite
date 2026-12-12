"use client";

import { useSyncExternalStore } from "react";
import { currentTheme, onThemeChange, setTheme } from "@/lib/theme";

/**
 * Light or dark, like emotion-agency.com's setting. The new theme washes in as a circle from the switch (a view
 * transition where the browser has them; reduced motion and older browsers just switch).
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(onThemeChange, currentTheme, () => null);
  const light = theme === "light";
  return (
    <button
      type="button"
      className={`gn-theme ${className}`}
      aria-label={light ? "Switch to the dark theme" : "Switch to the light theme"}
      onClick={(e) => {
        const next = currentTheme() === "light" ? "dark" : "light";
        const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
        if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
          setTheme(next);
          return;
        }
        const r = e.currentTarget.getBoundingClientRect();
        document.documentElement.style.setProperty("--vt-x", `${Math.round(r.left + r.width / 2)}px`);
        document.documentElement.style.setProperty("--vt-y", `${Math.round(r.top + r.height / 2)}px`);
        doc.startViewTransition(() => setTheme(next));
      }}
    >
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
        <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5Z" fill="currentColor" />
      </svg>
    </button>
  );
}
