"use client";

import { useEffect, useRef, useState } from "react";
import { copy } from "./copy";
import type { ExperienceData } from "./model";
import { SectionHead } from "./Title";

/**
 * Experience as the reference site's cast and staff credits: a centred grid of names, each with its role above and
 * its dates below, and a small "Detail" button that opens the full entry in a dialog (the reference's "comment"
 * buttons). The dialog is the native modal, so focus, Esc and the backdrop behave as the platform does. A link to
 * #exp-<slug> (the hardening practice's "See it in Experience") opens that entry.
 */
export function Experience({ items }: { items: ExperienceData[] }) {
  const [open, setOpen] = useState<number>(-1);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open >= 0 && !d.open) d.showModal();
    if (open < 0 && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const openFor = (hash: string) => {
      const m = hash.match(/^#exp-(.+)$/);
      if (!m) return;
      const i = items.findIndex((v) => v.slug === decodeURIComponent(m[1]));
      if (i >= 0) setOpen(i);
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#exp-"]');
      if (a) openFor(a.getAttribute("href") ?? "");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [items]);

  if (!items.length) return null;
  const v = open >= 0 ? items[open] : null;

  return (
    <section id="experience" className="m-sec experience" data-chapter={`4|${copy.chapters[4].label}`} aria-labelledby="experience-title">
      <div className="m-wrap">
        <SectionHead no={4} label={copy.chapters[4].label} id="experience-title" title={copy.experience.title} sub={copy.experience.sub} center />
        <ul className="credits-grid">
          {items.map((e, i) => (
            <li key={e.slug} id={`exp-${e.slug}`} className="credit" data-reveal="rise" style={{ "--i": i % 3 } as React.CSSProperties}>
              <p className="credit-role">{e.role}</p>
              <h3 className="credit-name">{e.organization}</h3>
              {e.period ? <p className="credit-when">{e.period}</p> : null}
              <button type="button" className="credit-btn" onClick={() => setOpen(i)} aria-haspopup="dialog">
                {copy.experience.detail}
                <span className="sr-only">: {e.organization}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <dialog ref={dialogRef} className="sheet" aria-labelledby="sheet-title" onClose={() => setOpen(-1)} onClick={(e) => e.target === e.currentTarget && setOpen(-1)}>
        {v ? (
          <div className="sheet-in">
            <p className="credit-role">
              {copy.experience.kinds[v.kind] ?? v.kind}
              {v.status_label ? ` · ${v.status_label}` : ""}
            </p>
            <h3 id="sheet-title" className="sheet-title">
              {v.organization}
            </h3>
            <p className="sheet-meta">{[v.role, v.period, v.location].filter(Boolean).join(" · ")}</p>
            <span className="m-rule" aria-hidden="true" />
            {v.statement ? <p className="sheet-quote">{v.statement}</p> : null}
            <p className="sheet-text">{v.summary}</p>
            {v.highlights.length ? (
              <ul className="points">
                {v.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            ) : null}
            <button type="button" className="sheet-close" onClick={() => setOpen(-1)}>
              {copy.experience.close}
            </button>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
