/** Each project's colour (it lights the project's trace on the attack-surface map). Keyed by canonical slug. */
const ACCENTS: Record<string, string> = {
  hush: "#5B3DF5",
  alivio: "#14C8A8",
  spatialsurge: "#AAB8C8",
  saathifly: "#E8630A",
  portfolio: "#cc4b37",
};

export const accentFor = (slug: string) => ACCENTS[slug] ?? "#cc4b37";
