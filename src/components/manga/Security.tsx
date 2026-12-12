"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { copy, pad2 } from "./copy";
import { drawDryBrush } from "./dry-brush";
import type { Practice } from "./model";
import { SectionHead } from "./Title";

type Band = { label: string; names: readonly string[] };

/** One stop per guard; guards that stand side by side share a stop. */
function bandsOf(r: Practice): Band[] {
  const groups = r.parallel && r.stages.length > 1 ? [r.stages] : r.stages.map((s) => [s]);
  let k = 0;
  return groups.map((g) => ({
    label: `${g.length > 1 ? copy.security.guards : copy.security.guard} ${g.map(() => pad2(++k)).join(" + ")}`,
    names: g,
  }));
}

/** The line the brush tip follows down the screen, as a share of its height. */
const READ_LINE = 0.62;

/**
 * Security as a timeline drawn in one brush stroke per attack. The stroke is the timeline's spine: it lands where the
 * attack comes in and is drawn down the page as you scroll. Each guard I built is a stop on it, a tick that cuts
 * across the stroke and soaks ink out of it, so after every guard the line runs thinner and streakier (the
 * calligrapher's "flying white") until it runs dry just short of what the attack was after, which is then sealed
 * "Held". Everything reads down one column beside the spine. Reduced motion shows every stroke finished; without
 * JavaScript there's no stroke, and the stops, the seal and the verdict read as a list.
 */
export function Security({ items }: { items: Practice[] }) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!still) list.setAttribute("data-live", "");
    const attacks = Array.from(list.querySelectorAll<HTMLElement>(".dry-attack")).map((el, i) => ({
      el,
      i,
      track: el.querySelector<HTMLElement>(".dry-track")!,
      canvas: el.querySelector<HTMLCanvasElement>(".dry-ink")!,
      guards: Array.from(el.querySelectorAll<HTMLElement>(".dry-guard")),
      held: el.querySelector<HTMLElement>(".dry-held")!,
      tops: [] as number[],
      end: 0,
    }));

    // Scroll: the stroke is drawn down to the reading line; each guard takes its hit as the tip reaches it, and the
    // seal comes down once the ink has run out.
    let raf = 0;
    const frame = () => {
      raf = 0;
      const line = window.innerHeight * READ_LINE;
      for (const a of attacks) {
        const tip = still ? Infinity : line - a.track.getBoundingClientRect().top;
        if (!still) a.track.style.setProperty("--tip", `${Math.round(Math.max(-80, Math.min(tip, a.end + 80)))}px`);
        a.guards.forEach((g, k) => {
          const hit = tip > a.tops[k];
          if (hit !== g.hasAttribute("data-hit")) g.toggleAttribute("data-hit", hit);
        });
        const held = tip > a.end;
        if (held !== a.el.hasAttribute("data-held")) a.el.toggleAttribute("data-held", held);
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    // Lay the stroke out against the stops as they actually sit on this screen, then paint it.
    const paint = () => {
      for (const a of attacks) {
        const base = a.track.getBoundingClientRect().top;
        // Each guard's tick is the top edge of its stop; the ink it takes is soaked up over a short stretch around it.
        a.tops = a.guards.map((g) => g.getBoundingClientRect().top - base);
        const bands = a.tops.map((y) => [y - 12, y + 12] as const);
        const heldTop = a.held.getBoundingClientRect().top - base;
        const last = a.tops.length ? a.tops[a.tops.length - 1] : 0;
        a.end = last + (heldTop - last) * 0.72;
        const width = a.canvas.clientWidth;
        const height = Math.max(1, Math.round(heldTop));
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        a.canvas.style.height = `${height}px`;
        a.canvas.width = Math.round(width * dpr);
        a.canvas.height = Math.round(height * dpr);
        const ctx = a.canvas.getContext("2d");
        if (!ctx || !width) continue;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const brush = width * 0.46;
        drawDryBrush(ctx, { width, height, bands, end: a.end, seed: a.i + 1, cut: 2.5, brush, hairs: brush * 1.4 });
      }
      kick();
    };

    let timer = 0;
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 120);
    };
    const ro = new ResizeObserver(later);
    for (const a of attacks) ro.observe(a.track);
    paint();
    document.fonts?.ready.then(later);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      list.removeAttribute("data-live");
    };
  }, []);

  if (!items.length) return null;
  const n = items.length;

  return (
    <section id="security" className="m-sec security" data-chapter={`2|${copy.chapters[2].label}`} aria-labelledby="security-title">
      <div className="m-wrap">
        <SectionHead no={2} label={copy.chapters[2].label} id="security-title" title={copy.security.title} sub={copy.security.sub} center />
      </div>
      <ol ref={listRef} className="dry">
        {items.map((r, i) => {
          const bands = bandsOf(r);
          return (
            <li key={r.n} id={`practice-${r.n}`} className="dry-attack" aria-labelledby={`practice-${r.n}-title`}>
              <div className="dry-col">
                <div className="dry-head">
                  <span className="dry-num num" aria-hidden="true">
                    {pad2(i + 1)}
                  </span>
                  <div>
                    <p className="dry-no">
                      {copy.security.round} {i + 1} {copy.security.of} {n}
                    </p>
                    <h3 id={`practice-${r.n}-title`} className="dry-title">
                      {r.title}
                    </h3>
                  </div>
                </div>
                <div className="dry-track" style={{ "--g": bands.length } as React.CSSProperties}>
                  <canvas className="dry-ink" aria-hidden="true" />
                  <p className="dry-start">
                    <span className="dry-tag">{copy.security.attack}</span>
                    {r.attack}
                  </p>
                  <ol className="dry-guards" aria-label={copy.security.counter}>
                    {bands.map((b) => (
                      <li key={b.label} className="dry-guard">
                        <span className="dry-guard-label">
                          <span className="dry-guard-no">{b.label}</span>
                          <span className="dry-guard-names">
                            {b.names.map((s) => (
                              <span key={s}>{s}</span>
                            ))}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className="dry-held">
                    <span className="dry-seal" aria-hidden="true">
                      <span>{copy.security.held}</span>
                    </span>
                    <div className="dry-held-in">
                      <p className="dry-asset">
                        <span className="dry-asset-label">{copy.security.after}</span>
                        {r.asset || r.title}
                        <span className="sr-only">: {copy.security.held}</span>
                      </p>
                      <p className="dry-result">{r.result}</p>
                      {r.detail ? <p className="dry-detail">{r.detail}</p> : null}
                      {r.proof ? (
                        r.proof.href.startsWith("#") ? (
                          <a href={r.proof.href} className="m-link">
                            {r.proof.label}
                          </a>
                        ) : (
                          <Link href={r.proof.href} className="m-link" data-slash={r.proof.label.replace(`${copy.security.proof} `, "")}>
                            {r.proof.label}
                          </Link>
                        )
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
