"use client";

import { useEffect, useRef, useState } from "react";
import { copy } from "./copy";
import { InkField } from "./InkField";

type Props = { lines: string[]; headline: string; intro: string; resumeUrl?: string };

/**
 * The opening, built like the reference site's key visual: layers at different depths that drift apart with the
 * pointer and the scroll. Behind: blood-red ink drifting through water (InkField), which the pointer stirs. In front:
 * the name, very large. On the right the catch line runs vertically; at the bottom left, who I am and the two actions.
 * Everything arrives once the loader has gone. Reduced motion keeps every layer still.
 */
export function Hero({ lines, headline, intro, resumeUrl }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (document.documentElement.dataset.gate === "open") {
      const on = () => setShown(true);
      window.addEventListener("gate:enter", on, { once: true });
      return () => window.removeEventListener("gate:enter", on);
    }
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Pointer and scroll write two pairs of numbers; each layer multiplies them by its own depth in CSS.
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    const frame = () => {
      raf = 0;
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      const r = el.getBoundingClientRect();
      const s = Math.min(1, Math.max(0, -r.top / r.height));
      el.style.setProperty("--mx", x.toFixed(4));
      el.style.setProperty("--my", y.toFixed(4));
      el.style.setProperty("--s", s.toFixed(4));
      if (Math.abs(tx - x) > 0.001 || Math.abs(ty - y) > 0.001) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      kick();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", kick, { passive: true });
    kick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", kick);
    };
  }, []);

  return (
    <section ref={ref} id="top" className="hero" data-shown={shown || undefined} data-chapter={`0|${copy.chapters[0].label}`} aria-labelledby="hero-title">
      <div className="hero-layer hero-ink-layer" aria-hidden="true">
        <InkField shown={shown} />
      </div>
      <div className="hero-layer hero-name-layer">
        <h1 id="hero-title" className="hero-name" tabIndex={-1}>
          {lines.map((line, i) => (
            <span key={line} className="hero-line">
              <span style={{ "--i": i } as React.CSSProperties}>{line}</span>
            </span>
          ))}
        </h1>
      </div>
      <p className="hero-catch" aria-hidden="true">
        {headline}
      </p>
      <div className="hero-foot">
        <p className="hero-intro">{intro}</p>
        <p className="sr-only">{headline}</p>
        <div className="hero-ctas">
          <a href="#work" className="m-btn">
            {copy.hero.work}
          </a>
          {resumeUrl ? (
            <a href={resumeUrl} className="m-ghost" download>
              {copy.hero.resume}
            </a>
          ) : null}
        </div>
      </div>
      <p className="hero-cue" aria-hidden="true">
        {copy.hero.scroll}
      </p>
    </section>
  );
}
