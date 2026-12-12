"use client";

import { useSyncExternalStore } from "react";
import { useMediaQuery } from "@/lib/use-media-query";
import { readProbeOff, setProbeOff, subscribeProbe } from "./probe-pref";

/** The footer's switch for the probe pointer, shown only where there is one (a mouse or trackpad). */
export function ProbeToggle({ className = "" }: { className?: string }) {
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  const off = useSyncExternalStore(subscribeProbe, readProbeOff, () => false);
  if (!fine) return null;
  return (
    <button type="button" role="switch" aria-checked={!off} onClick={() => setProbeOff(!off)} className={className}>
      Probe pointer: {off ? "off" : "on"}
    </button>
  );
}
