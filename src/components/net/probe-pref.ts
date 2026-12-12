"use client";

/**
 * The footer's Probe switch: localStorage `net:probe-off` = "1" brings the system pointer back. Announced with a
 * `net-probe` window event so the cursor changes at once; storage that throws (private windows, blocked site data)
 * keeps the choice for this page only.
 */
const KEY = "net:probe-off";
const EVENT = "net-probe";
let override: boolean | null = null;

export function readProbeOff(): boolean {
  if (override !== null) return override;
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setProbeOff(off: boolean) {
  override = off;
  try {
    if (off) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeProbe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    override = null;
    onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
