"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { columnName, listOf, type StackModel } from "./stack-model";
import { surfaceOf, traceOf, VIEW } from "./surface";

type Focus = { kind: "col"; col: number } | { kind: "key"; key: string } | null;

/**
 * Skills as an attack-surface map (its section and headings come from forge/SurfaceSection): you at the centre, each layer of the stack a ring around you (languages
 * innermost, cloud and tools outside), each thing a node on its ring, bigger the more places used it. Pick a project
 * or role in the file list (point, focus or tap; tap again to let go) and its surface lights in its colour, traced
 * from the centre to every node it touches, with the list of what it used under it. Point at a node and the files
 * that used it light instead. The map is a picture of the list beside it, so screen readers and phones get the
 * list and the trace; the map shows from tablet width up.
 */
export function SurfaceMap({ model }: { model: StackModel }) {
  const surface = useMemo(() => surfaceOf(model), [model]);
  const [hover, setHover] = useState<Focus>(null);
  const [keyboard, setKeyboard] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const selected = keyboard ?? pinned;
  const focus = useMemo<Focus>(() => hover ?? (selected !== null ? { kind: "col", col: selected } : null), [hover, selected]);

  const lit = useMemo(() => {
    if (!focus) return null;
    if (focus.kind === "col") return new Set(surface.nodes.filter((n) => n.cols.includes(focus.col)).map((n) => `${n.layer}:${n.key}`));
    return new Set(surface.nodes.filter((n) => n.key === focus.key).map((n) => `${n.layer}:${n.key}`));
  }, [focus, surface]);
  const litCols = useMemo(() => {
    if (!focus) return null;
    if (focus.kind === "col") return new Set([focus.col]);
    return new Set(surface.nodes.filter((n) => n.key === focus.key).flatMap((n) => n.cols));
  }, [focus, surface]);
  const accent = focus?.kind === "col" ? model.columns[focus.col].accent : "#f5f5f7";
  const count = new Set(surface.nodes.map((n) => n.key)).size;
  const trace = focus?.kind === "col" ? traceOf(model, focus.col) : null;

  let said: React.ReactNode = <>Pick a file to trace what it runs on.</>;
  if (focus?.kind === "col") {
    const c = model.columns[focus.col];
    const n = trace!.reduce((k, l) => k + l.keys.length, 0);
    said = (
      <>
        <strong className="sm-said-key">{columnName(c)}</strong> runs on {n} {n === 1 ? "component" : "components"} across {trace!.length} {trace!.length === 1 ? "layer" : "layers"}.
      </>
    );
  } else if (focus?.kind === "key") {
    const where = [...(litCols ?? [])].map((i) => columnName(model.columns[i]));
    said = (
      <>
        <strong className="sm-said-key">{focus.key}</strong> — used in {listOf(where)}.
      </>
    );
  }

  return (
    <div className="sm">
      <div className="sm-wrap">
        <p className="sm-meta f-label">
          {count} components · {surface.rings.length} layers
        </p>
        <div className="sm-grid" data-focus={focus ? focus.kind : undefined}>
          <div className="sm-map" aria-hidden onPointerLeave={() => setHover(null)}>
            <svg viewBox={`${-VIEW.w / 2} ${-VIEW.h / 2} ${VIEW.w} ${VIEW.h}`} className="sm-svg" style={{ "--accent": accent } as React.CSSProperties}>
              {surface.rings.map((r) => (
                <circle key={r.name} r={r.r} className="sm-ring" pathLength={1} />
              ))}
              {/* The trace: centre to every lit node. pathLength 1 lets CSS draw each line out from the centre. */}
              {surface.nodes.map((n) => {
                const id = `${n.layer}:${n.key}`;
                return <line key={`t-${id}`} x1={0} y1={0} x2={n.x.toFixed(2)} y2={n.y.toFixed(2)} pathLength={1} className="sm-trace" data-on={lit?.has(id) || undefined} />;
              })}
              {surface.nodes.map((n) => {
                const id = `${n.layer}:${n.key}`;
                const on = lit?.has(id);
                return (
                  <g
                    key={id}
                    className="sm-node"
                    data-on={on || undefined}
                    data-off={(lit && !on) || undefined}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover({ kind: "key", key: n.key })}
                    onPointerLeave={() => setHover(null)}
                  >
                    <circle cx={n.x.toFixed(2)} cy={n.y.toFixed(2)} r={14} className="sm-hit" />
                    <circle cx={n.x.toFixed(2)} cy={n.y.toFixed(2)} r={3 + Math.min(4, n.cols.length) * 1.4} className="sm-dot" />
                    <text x={n.lx.toFixed(2)} y={n.ly.toFixed(2)} textAnchor={n.anchor} dominantBaseline="central" transform={`rotate(${n.rot.toFixed(2)} ${n.lx.toFixed(2)} ${n.ly.toFixed(2)})`} className="sm-label">
                      {n.key}
                    </text>
                  </g>
                );
              })}
              <circle r={34} className="sm-core" />
              <text y={6} className="sm-core-text">
                SC
              </text>
            </svg>
            <p className="sm-rings">
              <span>Rings, inside out</span>
              {surface.rings.map((r, i) => (
                <span key={r.name}>
                  {i ? "→ " : ""}
                  {r.name}
                </span>
              ))}
            </p>
          </div>

          <div className="sm-side">
            <p className="sm-side-head caps-label">Files</p>
            <ul className="sm-files" onPointerLeave={() => setHover(null)}>
              {model.columns.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className="sm-file"
                    data-on={litCols?.has(i) || undefined}
                    aria-pressed={pinned === i}
                    aria-describedby="skills-said"
                    style={{ "--accent": c.accent } as React.CSSProperties}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover({ kind: "col", col: i })}
                    onFocus={(e) => {
                      if (!e.currentTarget.matches(":focus-visible")) return;
                      setHover(null);
                      setKeyboard(i);
                    }}
                    onBlur={() => setKeyboard(null)}
                    onClick={() => setPinned((p) => (p === i ? null : i))}
                  >
                    <span className="sm-file-id">{c.kind === "project" ? (c.fileId ?? "FILE") : "ROLE"}</span>
                    <span className="sm-file-name">{c.title}</span>
                    {c.kind === "role" && c.detail ? <span className="sm-file-detail">{c.detail}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
            <p id="skills-said" className="sm-said" aria-live="polite">
              {said}
            </p>
            {trace ? (
              <dl className="sm-trace-list">
                {trace.map((l) => (
                  <div key={l.layer}>
                    <dt className="caps-label">{l.layer}</dt>
                    <dd>{l.keys.join(" · ")}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {pinned !== null && model.columns[pinned].href ? (
              <Link href={model.columns[pinned].href!} className="sm-open">
                Open the project →
              </Link>
            ) : null}
          </div>
        </div>

        {/* The whole surface in words, for screen readers. */}
        <div className="sr-only">
          {surface.rings.map((r, li) => (
            <div key={r.name}>
              <h3>{r.name}</h3>
              <ul>
                {surface.nodes
                  .filter((n) => n.layer === li)
                  .map((n) => (
                    <li key={n.key}>
                      {n.key}, used in {listOf(n.cols.map((c) => columnName(model.columns[c])))}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
