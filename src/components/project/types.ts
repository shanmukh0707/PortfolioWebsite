export type Stat = { value: string; label: string };

/** "156 | unit tests" → { value: "156", label: "unit tests" }. A line without a bar is all value. */
export function parseStats(lines: string[] | null | undefined): Stat[] {
  return (lines ?? [])
    .map((line) => {
      const [value, ...rest] = line.split("|");
      return { value: value.trim(), label: rest.join("|").trim() };
    })
    .filter((s) => s.value);
}
