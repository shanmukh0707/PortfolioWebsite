/**
 * Free text from a visitor, made safe to pass on: control characters and angle brackets (so nothing reads as
 * markup or a script tag) are removed, then it's trimmed and capped. Tabs and line breaks are kept.
 */
export function cleanText(value: string, max: number): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
}
