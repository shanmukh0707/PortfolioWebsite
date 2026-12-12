/**
 * Save contact's card: a vCard 3.0 any phone or address book opens (iOS, Android, Outlook, Gmail). Name, email, where,
 * and the links, labelled the way Apple's Contacts shows them. Never a phone number: there isn't one on this site.
 */

export type CardInfo = { name: string; email: string; location?: string; links: { label: string; href: string }[] };

/** vCard text escapes: backslash, newline, comma and semicolon. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

export function vcardFor(c: CardInfo): string {
  const words = c.name.trim().split(/\s+/).filter(Boolean);
  const family = words.length > 1 ? words[words.length - 1] : "";
  const given = words.length > 1 ? words.slice(0, -1).join(" ") : (words[0] ?? "");
  const [city = "", region = ""] = (c.location ?? "").split(",").map((s) => s.trim());
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${esc(family)};${esc(given)};;;`, `FN:${esc(c.name.trim())}`, `EMAIL;TYPE=INTERNET,PREF:${c.email.trim()}`];
  if (city || region) lines.push(`ADR;TYPE=HOME:;;;${esc(city)};${esc(region)};;`);
  c.links.forEach((l, i) => lines.push(`item${i + 1}.URL:${l.href}`, `item${i + 1}.X-ABLabel:${esc(l.label)}`));
  lines.push("END:VCARD");
  return `${lines.join("\r\n")}\r\n`;
}

/** "Shanmukh-Chavvakula.vcf" */
export const vcardFile = (name: string) => `${name.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "contact"}.vcf`;
