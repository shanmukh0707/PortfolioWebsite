/** The Overview's "Needs attention" list: gaps in the content that show on the public site. */

export type Notice = { tone: "warn" | "info"; title: string; detail: string; href?: string; action?: string };

export type ProjectRow = { id: string; title: string; link_url: string | null; repo_url: string | null; my_role: string | null; published: boolean };
export type SettingRow = { id: string; key: string; value: string | null };

/** "My role" that fits the hero's three caption lines everywhere: measured ~162 characters on a 390 px phone, ~184 on laptops. */
export const ROLE_MAX = 155;

// Settings the site hides a link for while they're empty.
const LINK_SETTINGS: [key: string, label: string][] = [
  ["github_url", "GitHub"],
  ["linkedin_url", "LinkedIn"],
];

function names(list: string[]): string {
  return list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
}

export function attention(projects: ProjectRow[], settings: SettingRow[], seed: readonly { key: string; value: string }[]): Notice[] {
  const out: Notice[] = [];
  const live = projects.filter((p) => p.published);

  const bare = live.filter((p) => !p.link_url && !p.repo_url);
  if (bare.length) {
    out.push({
      tone: "warn",
      title: `${names(bare.map((p) => p.title))} ${bare.length === 1 ? "has" : "have"} no live or source link`,
      detail: bare.length === 1 ? "Its project page shows no Visit or Source button." : "Their project pages show no Visit or Source buttons.",
      href: `/admin/content/projects/${bare[0].id}`,
      action: "Add links",
    });
  }

  for (const p of live) {
    const length = p.my_role?.length ?? 0;
    if (length <= ROLE_MAX) continue;
    out.push({
      tone: "warn",
      title: `${p.title}’s role is ${length} characters`,
      detail: `The hero fits about ${ROLE_MAX} in three lines on a phone; longer wraps to a fourth.`,
      href: `/admin/content/projects/${p.id}`,
      action: "Shorten it",
    });
  }

  const byKey = new Map(settings.map((s) => [s.key, s]));
  for (const [key, label] of LINK_SETTINGS) {
    const row = byKey.get(key);
    const value = row ? row.value : seed.find((s) => s.key === key)?.value;
    if (value?.trim()) continue;
    out.push({
      tone: "warn",
      title: `${key} is empty`,
      detail: `The site hides its ${label} links until it’s set.`,
      href: row ? `/admin/content/settings/${row.id}` : `/admin/content/settings/new?key=${key}`,
      action: row ? "Edit setting" : "Add setting",
    });
  }

  // Keys the site reads that aren't in the database yet: it uses the built-in value, which can't be edited here.
  const builtIn = seed.map((s) => s.key).filter((k) => !byKey.has(k) && !LINK_SETTINGS.some(([key]) => key === k));
  if (builtIn.length) {
    const shown = builtIn.length > 4 ? `${builtIn.slice(0, 4).join(", ")} and ${builtIn.length - 4} more` : builtIn.join(", ");
    out.push({
      tone: "info",
      title: builtIn.length === 1 ? "1 setting comes from the built-in content" : `${builtIn.length} settings come from the built-in content`,
      detail: `${shown}: the site uses the values in content.ts. Add ${builtIn.length === 1 ? "it" : "them"} here to edit.`,
      href: `/admin/content/settings/new?key=${builtIn[0]}`,
      action: builtIn.length === 1 ? "Add it" : "Add the first",
    });
  }

  return out;
}
