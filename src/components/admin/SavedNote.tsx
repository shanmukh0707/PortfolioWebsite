"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Set by the editor as it saves; the save then redirects to the list, which says what happened. */
export const SAVED_KEY = "admin:saved";

export type Saved = { model: string; title: string; live: boolean | null };

const subscribe = () => () => {};
function read() {
  try {
    return sessionStorage.getItem(SAVED_KEY);
  } catch {
    return null;
  }
}

export function SavedNote({ model }: { model: string }) {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  // Said once: leaving the list clears it.
  useEffect(
    () => () => {
      try {
        sessionStorage.removeItem(SAVED_KEY);
      } catch {}
    },
    [],
  );
  let saved: Saved | null = null;
  try {
    saved = raw ? (JSON.parse(raw) as Saved) : null;
  } catch {}
  if (!saved || saved.model !== model) return null;
  const what = saved.live === true ? "is live on the site." : saved.live === false ? "is saved as a draft, off the site." : "is saved.";
  return (
    <p role="status" className="mx-5 mt-6 flex items-center gap-2.5 rounded-xl border border-white/8 bg-adm-card px-4 py-3 text-[14px] sm:mx-8 lg:mx-10 lg:mt-[30px]">
      <span aria-hidden className="text-adm-note">
        ✓
      </span>
      <span>
        <span className="font-medium">{saved.title}</span> {what}
      </span>
    </p>
  );
}
