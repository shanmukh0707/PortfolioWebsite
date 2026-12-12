"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { copy, pad2 } from "../copy";
import { rng } from "../dry-brush";

/** Where each lantern stands on the map, as shares of its width and height: a path climbing left to right. */
const STOPS: readonly [number, number][] = [
  [0.07, 0.82],
  [0.27, 0.6],
  [0.45, 0.71],
  [0.62, 0.43],
  [0.78, 0.53],
  [0.92, 0.2],
];

/** Mountain ridges, far to near: where each sits (share of the height), how tall it rises, how busy its skyline is. */
const RIDGES = [
  { base: 0.4, amp: 0.3, busy: 2.6, tone: "#2c2c2c" },
  { base: 0.56, amp: 0.24, busy: 3.6, tone: "#232323" },
  { base: 0.72, amp: 0.18, busy: 5.2, tone: "#1b1b1b" },
  { base: 0.9, amp: 0.13, busy: 7.4, tone: "#141414" },
];

const KEY = "road-visited";

function loadVisited(): Set<string> {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "[]");
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

/** A seeded skyline (0 to 1 across the map): overlapping pointed peaks, as a mountain range reads, with a little
 *  fine noise along the crests. `busy` is how many peaks fit across. */
function skyline(seed: number, busy: number) {
  const r = rng(seed);
  const vals = Array.from({ length: 256 }, r);
  const n = (x: number) => {
    const i = Math.floor(x);
    const t = x - i;
    const u = t * t * (3 - 2 * t);
    return vals[i & 255] * (1 - u) + vals[(i + 1) & 255] * u;
  };
  const peaks = Array.from({ length: Math.round(busy * 2.2) }, () => ({ c: r() * 1.2 - 0.1, h: 0.45 + r() * 0.55, w: (0.6 + r() * 0.8) / busy }));
  return (u: number) => {
    let m = 0;
    for (const p of peaks) {
      const d = Math.abs(u - p.c) / p.w;
      if (d < 1) m = Math.max(m, p.h * (1 - d) ** 1.35);
    }
    return m * 0.88 + n(u * busy * 6) * 0.12;
  };
}

/** One ridge as a filled path, from the skyline down to the foot of the map. */
function ridgePath(w: number, h: number, i: number) {
  const { base, amp, busy } = RIDGES[i];
  const f = skyline(31 + i * 17, busy);
  let d = `M0 ${h}`;
  for (let x = 0; x <= w + 6; x += 6) d += ` L${x} ${(h * base - h * amp * f(x / w)).toFixed(1)}`;
  return `${d} L${w} ${h} Z`;
}

/** The path between lanterns: one smooth curve through all of them, kept as a piece per leg. */
function legs(pts: [number, number][]) {
  return pts.slice(0, -1).map((p1, i) => {
    const p0 = pts[i - 1] ?? p1;
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    return `M${p1[0]} ${p1[1]} C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
  });
}

/** A stone lantern (tōrō): jewel, roof with upturned eaves, the fire box with its window, platform, post and base. */
function Lantern() {
  return (
    <svg className="lantern" viewBox="-30 -30 60 72" aria-hidden="true" focusable="false">
      <circle className="lt-glow" cx="0" cy="3" r="29" />
      <path className="lt-stone" d="M0 -27 C2.6 -24 2.8 -21 0 -19 C-2.8 -21 -2.6 -24 0 -27 Z" />
      <path className="lt-stone" d="M-21 -6 C-13 -9 -6 -14 0 -18 C6 -14 13 -9 21 -6 C17 -6.4 15 -5 14 -3 L-14 -3 C-15 -5 -17 -6.4 -21 -6 Z" />
      <rect className="lt-stone" x="-10.5" y="-3" width="21" height="16" rx="1" />
      <rect className="lt-light" x="-6" y="0" width="12" height="10" rx="0.6" />
      <path className="lt-stone" d="M-14 13 H14 L12 17 H-12 Z" />
      <rect className="lt-stone" x="-3.4" y="17" width="6.8" height="15" />
      <path className="lt-stone" d="M-11 32 H11 L14 37 H-14 Z" />
    </svg>
  );
}

/**
 * The menu as a road map through an ink-wash landscape: the home sections are stone lanterns along one path climbing
 * through misty ridges, from the introduction to contact. Every section you've been to this visit keeps its lantern
 * lit, the one you're in burns brightest, and the path is red as far as you've come. The ridges and the path are drawn
 * to the map's real size, so lines stay crisp at any width. Phones get the same lanterns down one path. On the home
 * page the stops are plain anchors (the smooth-scroll handler takes them); elsewhere they route to the home section.
 */
export function Menu({ current, home, onPick }: { current: string; home: boolean; open: boolean; onPick: () => void }) {
  // Off the home page the section you're in isn't one of the stops, so no lantern is "here".
  const at = copy.chapters.findIndex((c) => c.id === current);
  const mapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [visited, setVisited] = useState<string[]>([]);

  // The map's real size, so the drawing is made for it.
  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      const h = Math.round(e.contentRect.height);
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Sections you reach stay lit for the rest of the visit.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const seen = loadVisited();
      if (at >= 0) seen.add(copy.chapters[at].id);
      try {
        sessionStorage.setItem(KEY, JSON.stringify([...seen]));
      } catch {}
      setVisited([...seen]);
    }, 0);
    return () => window.clearTimeout(t);
  }, [at]);

  const lit = new Set(visited);
  // The path is red as far as the furthest lantern you've reached.
  const far = copy.chapters.reduce((m, c, i) => (lit.has(c.id) || i === at ? i : m), -1);
  const pts = size ? STOPS.map(([x, y]) => [Math.round(x * size.w), Math.round(y * size.h)] as [number, number]) : [];
  const route = size ? legs(pts) : [];

  return (
    <div ref={mapRef} className="lantern-map">
      {size ? (
        <svg className="lantern-land" width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden="true" focusable="false">
          <defs>
            {RIDGES.map((r, i) => (
              <linearGradient key={r.tone} id={`ridge-${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={size.h * (r.base - r.amp)} y2={size.h * Math.min(1, r.base + 0.22)}>
                <stop offset="0" stopColor={r.tone} />
                <stop offset="1" stopColor="#0b0b0b" />
              </linearGradient>
            ))}
            <linearGradient id="ridge-mist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5a5a5a" stopOpacity="0" />
              <stop offset="0.5" stopColor="#5a5a5a" stopOpacity="0.16" />
              <stop offset="1" stopColor="#5a5a5a" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="lantern-glow">
              <stop offset="0" stopColor="#e2434d" stopOpacity="0.6" />
              <stop offset="1" stopColor="#e2434d" stopOpacity="0" />
            </radialGradient>
          </defs>
          {RIDGES.map((r, i) => (
            <g key={r.tone}>
              <path d={ridgePath(size.w, size.h, i)} fill={`url(#ridge-${i})`} />
              <rect className="lantern-mist" x="0" y={size.h * r.base - size.h * 0.08} width={size.w} height={size.h * 0.2} fill="url(#ridge-mist)" />
            </g>
          ))}
          {route.map((d, i) => (
            <path key={d} className="lantern-route" data-done={i < far || undefined} d={d} pathLength={i < far ? 1 : undefined} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </svg>
      ) : null}
      <ol className="lantern-stops">
        {copy.chapters.map((c, i) => {
          const here = i === at;
          const body = (
            <>
              <Lantern />
              <span className="lantern-text">
                <span className="lantern-no num">{pad2(c.no)}</span>
                <span className="lantern-name">{c.label}</span>
                {here ? <span className="sr-only">, {copy.menu.here}</span> : lit.has(c.id) ? <span className="sr-only">, {copy.menu.visited}</span> : null}
              </span>
            </>
          );
          return (
            <li
              key={c.id}
              data-lit={(lit.has(c.id) && !here) || undefined}
              data-here={here || undefined}
              data-road={(i > 0 && i <= far) || undefined}
              data-side={i === STOPS.length - 1 ? "left" : undefined}
              style={{ "--x": `${STOPS[i][0] * 100}%`, "--y": `${STOPS[i][1] * 100}%`, "--i": i } as React.CSSProperties}
            >
              {home ? (
                <a href={`#${c.id}`} onClick={onPick} aria-current={here ? "location" : undefined}>
                  {body}
                </a>
              ) : (
                <Link href={`/#${c.id}`} onClick={onPick} data-slash={c.label}>
                  {body}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
