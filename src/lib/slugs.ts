/** Old project slugs that now live at another address (/projects/<old> redirects there). Safe to import from client code. */
const SLUG_ALIASES: Record<string, string> = { spatialsurg: "spatialsurge" };

export function canonicalSlug(slug: string): string {
  return SLUG_ALIASES[slug] ?? slug;
}

export function isAliasSlug(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(SLUG_ALIASES, slug);
}
