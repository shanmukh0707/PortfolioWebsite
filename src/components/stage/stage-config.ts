/**
 * How each project appears on the 3D devices: its colour, its screens, what stands beside the laptop, and how
 * the laptop is turned. Keyed by canonical slug, like the exhibits. A project added later in /admin without an
 * entry gets a generated title card in Apple blue (see screen-deck.ts).
 *
 * Screens are captured by scripts/capture-screens.mjs into public/projects/<slug>/.
 */

export type Companion = "phone" | "panels" | "none";

export type StageEntry = {
  /** Glow and small details. Links stay Apple blue everywhere. */
  accent: string;
  /** Folder under /public with laptop.webp, laptop-sm.webp and (if any) phone.webp, full.webp, panel-N.webp. */
  dir: string | null;
  companion: Companion;
  /** Laptop turn in radians on a case study; negative faces the text. */
  yaw: number;
  /** The homepage shot that presents it (see shots.ts); unset cycles through the library by position. */
  shot?: string;
  /** The screen scrolls through full.webp (homepage shot, case-study hero) down to this fraction of its height. */
  fullScroll?: number;
  /** Number of panel-N.webp files (companion "panels"). */
  panels?: number;
};

const ENTRIES: Record<string, StageEntry> = {
  hush: { accent: "#5B3DF5", dir: "/projects/hush", companion: "phone", yaw: -0.4, fullScroll: 0.42, shot: "rise" },
  alivio: { accent: "#14C8A8", dir: "/projects/alivio", companion: "phone", yaw: -0.12, fullScroll: 0.6, shot: "overhead" },
  spatialsurge: { accent: "#AAB8C8", dir: "/projects/spatialsurge", companion: "panels", yaw: 0, panels: 4, shot: "surround" },
  saathifly: { accent: "#E8630A", dir: "/projects/saathifly", companion: "phone", yaw: -0.32, fullScroll: 0.55, shot: "orbit" },
  portfolio: { accent: "#2997FF", dir: "/projects/portfolio", companion: "phone", yaw: -0.2, shot: "push" },
};

const FALLBACK: StageEntry = { accent: "#2997FF", dir: null, companion: "none", yaw: -0.25 };

export function stageFor(slug: string): StageEntry {
  return Object.prototype.hasOwnProperty.call(ENTRIES, slug) ? ENTRIES[slug] : FALLBACK;
}

export type Screens = { laptop: string | null; phone: string | null; full: string | null; panels: string[] };

/** Image URLs for one project. `small` picks the 1280-wide laptop capture (phones, 1× screens). */
export function screensFor(slug: string, small: boolean): Screens {
  const e = stageFor(slug);
  if (!e.dir) return { laptop: null, phone: null, full: null, panels: [] };
  return {
    laptop: `${e.dir}/${small ? "laptop-sm" : "laptop"}.webp`,
    phone: e.companion === "phone" ? `${e.dir}/phone.webp` : null,
    full: e.fullScroll ? `${e.dir}/full.webp` : null,
    panels: Array.from({ length: e.panels ?? 0 }, (_, i) => `${e.dir}/panel-${i + 1}.webp`),
  };
}
