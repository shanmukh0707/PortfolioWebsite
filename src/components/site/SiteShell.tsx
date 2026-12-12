"use client";

import { SmoothScroll } from "../SmoothScroll";
import { NetLayer } from "../net/NetLayer";
import { Island, type IslandProps } from "../manga/shell/Island";
import { LaunchGate } from "../manga/shell/LaunchGate";
import { SlashTransition } from "../manga/shell/SlashTransition";
import { Smoke } from "../manga/Smoke";
import { RevealObserver } from "../manga/shell/RevealObserver";

/** Everything that outlives a page (smooth scrolling, the network field and probe pointer, the island and its map,
 * the scroll gauge, the slash transition, the loader): see app/(site)/layout.tsx. */
export function SiteShell({ header, children }: { header: IslandProps; children: React.ReactNode }) {
  return (
    <SmoothScroll>
      <Smoke />
      <NetLayer />
      <Island {...header} />
      {children}
      <SlashTransition />
      <LaunchGate />
      <RevealObserver />
    </SmoothScroll>
  );
}
