"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { copy, pad2 } from "./copy";
import type { WorkData } from "./model";
import { SectionHead } from "./Title";

/** Fields cycle crimson, bone, charcoal: the only three colours on the site. */
const FIELDS = ["blood", "bone", "char"] as const;

/** The ink drop's mask: 32 frames in a 4 × 8 grid (scripts/ink-bleed.mjs), played over 1.7 s. */
const BLEED_SRC = "/ink/bleed.webp";
const BLEED_FRAMES = 32;
const BLEED_COLS = 4;
const BLEED_ROWS = 8;
const BLEED_MS = 1700;

/**
 * Projects as the reference site's character scenes. Each project takes the whole screen on a flat field (blood red,
 * bone or charcoal) and the next one floods up over it behind a torn ink edge. Behind the capture its name is set
 * huge in outline, drifting slower than the page; in front sits a name plate (name, where it was made, what it does)
 * and the ways in (my part and the team live in the case study). The capture is a key frame: its line art inks in as it
 * rises, then ink drops on it and bleeds the real screen in, with no pointer needed. Phones and reduced motion keep the
 * scenes in plain order.
 */
export function Work({ items }: { items: WorkData[] }) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scenes = Array.from(list.querySelectorAll<HTMLElement>(".scene"));
    const root = document.documentElement;
    // The ink drop: once a key frame has risen well into view, ink lands on it and bleeds the real screen in under the
    // lines. It runs again each time the scene arrives from below. Reduced motion shows it in colour.
    const shots = scenes.map((s) => s.querySelector<HTMLElement>(".scene-shot"));
    if (still) for (const shot of shots) shot?.setAttribute("data-ink", "done");
    // The bleed's mask, decoded up front so its first frame never stalls the animation.
    const sprite = new Image();
    sprite.src = BLEED_SRC;
    const spriteReady = sprite.decode().catch(() => {});
    const pending = new Set<HTMLElement>();
    const runs = new Map<HTMLElement, { raf: number; next: HTMLImageElement }>();
    const mask = (el: HTMLElement, k: number) => {
      const at = `${((k % BLEED_COLS) / (BLEED_COLS - 1)) * 100}% ${(Math.floor(k / BLEED_COLS) / (BLEED_ROWS - 1)) * 100}%`;
      el.style.setProperty("-webkit-mask-position", at);
      el.style.setProperty("mask-position", at);
    };
    const stop = (shot: HTMLElement) => {
      const run = runs.get(shot);
      if (!run) return;
      cancelAnimationFrame(run.raf);
      run.next.remove();
      runs.delete(shot);
    };
    const clear = (shot: HTMLElement) => {
      const img = shot.querySelector<HTMLElement>(".genga-color");
      img?.style.removeProperty("-webkit-mask-position");
      img?.style.removeProperty("mask-position");
      shot.style.removeProperty("--wash");
    };
    // Play the bleed: the frames are equal steps of soaked paper; each is blended into the next on a second copy of
    // the screen, so the ink spreads continuously instead of jumping frame to frame, and the lines recede as it goes.
    const play = (shot: HTMLElement, img: HTMLImageElement) => {
      const next = img.cloneNode() as HTMLImageElement;
      next.removeAttribute("loading");
      next.classList.add("genga-next");
      next.style.opacity = "0";
      img.after(next);
      shot.dataset.ink = "run";
      const run = { raf: 0, next };
      runs.set(shot, run);
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / BLEED_MS);
        const e = 1 - Math.pow(1 - p, 1.8);
        const f = e * (BLEED_FRAMES - 1);
        const a = Math.floor(f);
        mask(img, a);
        mask(next, Math.min(BLEED_FRAMES - 1, a + 1));
        next.style.opacity = (f - a).toFixed(3);
        shot.style.setProperty("--wash", e.toFixed(3));
        if (p < 1) {
          run.raf = requestAnimationFrame(step);
          return;
        }
        stop(shot);
        clear(shot);
        shot.dataset.ink = "done";
      };
      run.raf = requestAnimationFrame(step);
    };
    // Wait for the real screen to arrive and decode first, so the colour never pops in behind the ink.
    const arm = (shot: HTMLElement) => {
      const img = shot.querySelector<HTMLImageElement>(".genga-color");
      if (!img) return;
      pending.add(shot);
      const loaded = img.complete ? Promise.resolve() : new Promise((done) => img.addEventListener("load", done, { once: true }));
      Promise.all([loaded.then(() => img.decode()).catch(() => {}), spriteReady]).then(() => {
        if (!pending.delete(shot)) return;
        play(shot, img);
      });
    };
    const reset = (shot: HTMLElement) => {
      pending.delete(shot);
      stop(shot);
      clear(shot);
      delete shot.dataset.ink;
    };
    let raf = 0;
    const frame = () => {
      raf = 0;
      const vh = window.innerHeight;
      let under = "";
      scenes.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        // -1 as it arrives from below, 0 when it fills the screen.
        if (!still) {
          s.style.setProperty("--k", Math.max(-1, Math.min(1, r.top / vh)).toFixed(4));
          // The line art inks in as the capture rises into view (pinned or not).
          const shot = shots[i];
          const top = shot ? shot.getBoundingClientRect().top : r.top;
          const rise = Math.min(1, Math.max(0, (vh - top) / (vh * 0.55)));
          s.style.setProperty("--r", rise.toFixed(4));
          if (shot) {
            if (rise >= 0.65 && !shot.dataset.ink && !pending.has(shot)) arm(shot);
            else if (rise <= 0 && (shot.dataset.ink || pending.has(shot))) reset(shot);
          }
        }
        // The field under the header: the frame turns to ink over bone.
        if (r.top <= 40 && r.bottom > 40) under = s.dataset.field ?? "";
      });
      if ((root.dataset.navOn ?? "") !== under) {
        if (under) root.dataset.navOn = under;
        else delete root.dataset.navOn;
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      for (const shot of shots) if (shot) reset(shot);
      delete root.dataset.navOn;
    };
  }, []);

  if (!items.length) return null;
  const ext = { target: "_blank", rel: "noreferrer" } as const;

  return (
    <section id="work" className="work" data-chapter={`1|${copy.chapters[1].label}`} aria-labelledby="work-title">
      <div className="m-wrap work-head">
        <SectionHead no={1} label={copy.chapters[1].label} id="work-title" title={copy.work.title} sub={copy.work.sub} />
      </div>
      <ol ref={listRef} className="scenes">
        {items.map((w, i) => (
          <li key={w.slug} className="scene" data-field={FIELDS[i % FIELDS.length]} aria-labelledby={`work-${w.slug}`}>
            <div className="scene-in">
              <p className="scene-side" aria-hidden="true">
                {copy.chapters[1].label} — {pad2(i + 1)} / {pad2(items.length)}
              </p>
              {w.status ? (
                <p className="scene-side scene-side-r" aria-hidden="true">
                  {w.status}
                </p>
              ) : null}
              <p className="scene-ghost" aria-hidden="true">
                {w.title}
              </p>
              {w.art ? (
                <Link href={`/projects/${w.slug}`} className="scene-shot genga" tabIndex={-1} data-slash={w.title} aria-hidden="true">
                  <span className="genga-cut" aria-hidden="true">
                    {copy.work.cut} {pad2(i + 1)}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- the real screen, painted in under the line art */}
                  <img className="genga-color" src={w.art.src} alt="" loading="lazy" decoding="async" width={2560} height={1656} />
                  <span className="genga-ink" style={{ "--ink": `url(/genga/${w.slug}.webp)` } as React.CSSProperties} />
                </Link>
              ) : null}
              <div className="scene-plate">
                <h3 id={`work-${w.slug}`} className="scene-name">
                  {w.title}
                </h3>
                <p className="scene-context">{w.context}</p>
                <p className="scene-line">{w.tagline}</p>
                <div className="scene-actions">
                  <Link href={`/projects/${w.slug}`} className="m-btn" data-slash={w.title}>
                    {copy.work.chapter}
                  </Link>
                  {w.link ? (
                    <a href={w.link} className="m-ghost" {...ext}>
                      {copy.work.visit}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : null}
                  {w.repo ? (
                    <a href={w.repo} className="m-ghost" {...ext}>
                      {copy.work.source}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
