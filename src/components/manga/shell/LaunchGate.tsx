"use client";

import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { copy } from "../copy";

type Phase = "load" | "mark" | "leave" | "gone";

/** Is the gate still up? Entrances in the first screen wait for `gate:enter` while it is. */
export const gateOpen = () => typeof document !== "undefined" && document.documentElement.dataset.gate === "open";

/**
 * The loader, on every full load: blood-red ink rises up the screen behind a torn surface as the first screen's faces
 * load (its level is the real progress, with a large counter), held for at least a beat so it reads. When it's full
 * the whole screen drains away upward behind a torn edge, the same ink the route changes use. No button: it opens
 * itself. Esc skips. Reduced motion fades.
 * Without script the gate never renders (layout's <noscript>).
 */
export function LaunchGate() {
  const [phase, setPhase] = useState<Phase>("load");
  const [progress, setProgress] = useState(0);
  const lenis = useLenis();
  const dialogRef = useRef<HTMLDivElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);
  const target = useRef(0);
  const left = useRef(false);

  // Hold the page still and out of reach while the gate is up.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.gate = "open";
    const main = document.querySelector("main");
    main?.setAttribute("inert", "");
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      main?.removeAttribute("inert");
      if (root.dataset.gate === "open") root.dataset.gate = "done";
    };
  }, []);
  useEffect(() => {
    if (phase === "load") lenis?.stop();
    else lenis?.start();
  }, [lenis, phase]);

  // Progress: the faces the first screen needs, plus a short warm-up so the counter reads. Five seconds at most.
  useEffect(() => {
    const faces = ['400 1em "Instrument Serif"|Shanmukh', '400 1em "Instrument Serif"|SC', '400 1em "Inter Variable"|Secure', '500 1em "IBM Plex Mono"|01'];
    let done = 0;
    let warm = false;
    let stopped = false;
    const update = () => {
      if (stopped) return;
      target.current = Math.min(1, (done / faces.length) * 0.7 + (warm ? 0.3 : 0));
    };
    for (const f of faces) {
      const [font, text] = f.split("|");
      (document.fonts?.load(font, text) ?? Promise.resolve())
        .catch(() => undefined)
        .finally(() => {
          done++;
          update();
        });
    }
    const t = window.setTimeout(() => {
      warm = true;
      update();
    }, 900);
    const cap = window.setTimeout(() => {
      done = faces.length;
      warm = true;
      update();
    }, 5000);
    return () => {
      stopped = true;
      window.clearTimeout(t);
      window.clearTimeout(cap);
    };
  }, []);

  const release = (how: "open" | "skip") => {
    if (left.current) return;
    left.current = true;
    const still = how === "skip" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mark = still ? 0 : 380;
    setPhase(still ? "leave" : "mark");
    window.setTimeout(() => setPhase("leave"), mark);
    window.setTimeout(
      () => {
        document.querySelector("main")?.removeAttribute("inert");
        document.documentElement.dataset.gate = "done";
        window.dispatchEvent(new Event("gate:enter"));
      },
      mark + (still ? 0 : 180),
    );
    window.setTimeout(
      () => {
        if (document.activeElement === dialogRef.current) document.getElementById("hero-title")?.focus({ preventScroll: true });
        setPhase("gone");
      },
      mark + (still ? 200 : 1000),
    );
  };

  // The counter eases toward the real progress; at 100 the gate lifts.
  useEffect(() => {
    if (phase !== "load") return;
    let raf = 0;
    let last = performance.now();
    let shown = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      shown += (target.current - shown) * Math.min(1, dt * 6);
      if (target.current >= 1 && shown > 0.992) shown = 1;
      if (pctRef.current) pctRef.current.textContent = String(Math.round(shown * 100)).padStart(2, "0");
      if (inkRef.current) inkRef.current.style.transform = `translateY(${((1 - shown) * 100).toFixed(2)}%)`;
      setProgress((p) => (Math.abs(p - shown) > 0.02 || shown === 1 ? shown : p));
      if (shown >= 1) {
        window.setTimeout(() => release("open"), 160);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") release("skip");
      else if (e.key === "Tab") e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (phase === "gone") return null;
  return (
    <div ref={dialogRef} className="gate" data-phase={phase} role="dialog" aria-modal="true" aria-label={copy.gate.loading} tabIndex={-1}>
      <div className="gate-ink" aria-hidden="true">
        <span ref={inkRef} className="gate-ink-in" />
      </div>
      <div className="gate-in">
        <p className="gate-num num" aria-hidden="true">
          <span ref={pctRef}>00</span>
        </p>
        <div className="gate-row" role="progressbar" aria-label={copy.gate.loading} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <span aria-hidden="true">{copy.gate.loading}</span>
        </div>
      </div>
      <button type="button" className="gate-skip" onClick={() => release("skip")}>
        {copy.gate.skip}
      </button>
    </div>
  );
}
