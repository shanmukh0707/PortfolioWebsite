"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Hydration-safe reduced-motion preference.
 * Returns false on the server and during hydration (so server and client markup match),
 * then the real value. framer-motion's useReducedMotion resolves synchronously on the client,
 * which mismatches the server render for users with Reduced Motion turned on.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches || devOverride("reduce-motion"),
    () => false,
  );
}

/** Development-only switches for testing fallbacks in a browser that can't emulate them: `/?reduce-motion`, `/?no-webgl`. */
export function devOverride(flag: "reduce-motion" | "no-webgl"): boolean {
  return process.env.NODE_ENV !== "production" && new URLSearchParams(window.location.search).has(flag);
}
