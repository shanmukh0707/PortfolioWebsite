import { boardOf, type StackModel } from "./stack-model";

/**
 * The attack-surface map's geometry, as pure functions so the drawing and the tests agree. You sit at the centre;
 * each layer of the stack is a ring around you, the closest layer innermost (languages, then frameworks, data, and
 * cloud and tools outside), and each thing in a layer is a node on its ring, spaced evenly, with every project or
 * role that used it. Labels run out along each node's ray, like a radial tree, reading left to right on both sides,
 * so neighbours never stack; neighbouring rings are turned half a step from each other so their rays interleave.
 */

export type SurfaceNode = {
  key: string;
  layer: number;
  cols: number[];
  x: number;
  y: number;
  /** Where its label starts, its turn in degrees (along the ray), and which end it hangs from. */
  lx: number;
  ly: number;
  rot: number;
  anchor: "start" | "end";
};
export type SurfaceRing = { name: string; r: number };
export type Surface = { rings: SurfaceRing[]; nodes: SurfaceNode[] };

/** Ring radii in viewBox units, innermost first; the view is VIEW wide and tall around the centre. */
export const INNER = 110;
export const OUTER = 360;
export const VIEW = { w: 1280, h: 1180 };
const GAP = 13;

export function radiusOf(i: number, n: number): number {
  return n < 2 ? (INNER + OUTER) / 2 : INNER + ((OUTER - INNER) * i) / (n - 1);
}

export function surfaceOf(model: StackModel): Surface {
  const board = boardOf(model);
  const rings = board.map((l, i) => ({ name: l.name, r: radiusOf(i, board.length) }));
  const nodes: SurfaceNode[] = [];
  board.forEach((l, li) => {
    const n = l.entries.length;
    const r = rings[li].r;
    l.entries.forEach((e, j) => {
      const a = -Math.PI / 2 + ((j + (li % 2) * 0.5) * 2 * Math.PI) / Math.max(1, n);
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = r * c;
      const y = r * s;
      // Out along the ray; on the left half the text turns half round so it still reads left to right.
      const right = c >= -1e-9;
      const deg = (a * 180) / Math.PI;
      const lx = (r + GAP) * c;
      const ly = (r + GAP) * s;
      nodes.push({ key: e.key, layer: li, cols: e.cols, x, y, lx, ly, rot: right ? deg : deg + 180, anchor: right ? "start" : "end" });
    });
  });
  return { rings, nodes };
}

/** Everything one column (project or role) used, by layer, for the trace under the map. */
export function traceOf(model: StackModel, col: number): { layer: string; keys: string[] }[] {
  return boardOf(model)
    .map((l) => ({ layer: l.name, keys: l.entries.filter((e) => e.cols.includes(col)).map((e) => e.key) }))
    .filter((l) => l.keys.length);
}
