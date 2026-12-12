/** Rows as the list holds them while they're reordered. */
export type Ordered = { id: string; sort_order: number };

// The sort_order field accepts whole numbers in this range (see models.ts).
const LIMIT = 100_000;
const STEP = 10;

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * The saves that make `list` (already in its new order, `movedId` just dropped into place) come back from the
 * database in that order. One save when there's room between the moved row's new neighbours; otherwise every
 * row is renumbered 10, 20, 30… and only the rows whose number changes are saved, which leaves room next time.
 */
export function reorderPlan(list: readonly Ordered[], movedId: string): Ordered[] {
  const i = list.findIndex((r) => r.id === movedId);
  if (i < 0) return [];
  const prev = list[i - 1]?.sort_order;
  const next = list[i + 1]?.sort_order;
  const own = list[i].sort_order;
  const one = prev === undefined ? (next === undefined ? own : next - STEP) : next === undefined ? prev + STEP : Math.floor((prev + next) / 2);
  const values = list.map((r, k) => (k === i ? one : r.sort_order));
  const fits = values.every((v, k) => Math.abs(v) <= LIMIT && (k === 0 || values[k - 1] < v));
  if (fits) return one === own ? [] : [{ id: movedId, sort_order: one }];
  return list.flatMap((r, k) => (r.sort_order === (k + 1) * STEP ? [] : [{ id: r.id, sort_order: (k + 1) * STEP }]));
}
