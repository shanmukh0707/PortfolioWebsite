"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useMediaQuery } from "@/lib/use-media-query";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { edgePoint, linksOf, nearestPoints, rng, seedPoints, stepPoints, type NetPoint } from "./net-field";
import { readProbeOff, subscribeProbe } from "./probe-pref";
import { currentTheme, onThemeChange } from "@/lib/theme";

/** What the probe can reach for: things you can press. */
const INTERACTIVE = 'a[href], button:not(:disabled), summary, [role="button"], [role="tab"], [role="switch"], select, label[for], input:is([type="checkbox"],[type="radio"],[type="range"],[type="submit"],[type="button"])';
const TEXT_ENTRY = 'input:not([type="checkbox"],[type="radio"],[type="range"],[type="submit"],[type="button"],[type="hidden"]), textarea, [contenteditable=""], [contenteditable="true"]';
/** How far the probe reaches for dots and for buttons, and how many dots it holds at once. */
const REACH = 170;
const SNAP = 90;
const HOLDS = 4;
/** The field is drawn in the ink's channel: white on the dark theme, black on the light one. */
const inkOf = () => (currentTheme() === "light" ? "rgba(0,0,0," : "rgba(255,255,255,");
// Blood red, for pulses, snap lines and the ring over something pressable.
const SIGNAL = [222, 44, 56];

type Pulse = { a: number; b: number; t: number; speed: number };

/**
 * The live network the whole site sits on, and the pointer as a probe in it. Behind the page, a field of points
 * drifts slowly, joined to its neighbours by fading lines; points near the pointer light up and lean away. Scrolling
 * carries the field with the page and sends signals (small red pulses) along its links, more the faster you go. On
 * top, with a mouse or trackpad, the pointer is a probe node: it throws thin live lines to the nearest points, and a
 * button or link within reach gets a line snapped onto its edge; over one, the probe's ring opens in red. Text fields
 * get the native I-beam. Off-ramps: touch has the field only; reduced motion keeps the field still (no drift, pulses
 * or lean); forced colours, more contrast or the footer's Probe switch bring the system pointer back.
 */
export function NetLayer() {
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const still = usePrefersReducedMotion();
  const fine = useMediaQuery("(hover: hover) and (pointer: fine)");
  const forced = useMediaQuery("(forced-colors: active)");
  const contrast = useMediaQuery("(prefers-contrast: more)");
  const off = useSyncExternalStore(subscribeProbe, readProbeOff, () => true);
  const probe = fine && !forced && !contrast && !off;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-net", "");
    return () => root.removeAttribute("data-net");
  }, []);
  useEffect(() => {
    if (!probe) return;
    const root = document.documentElement;
    root.setAttribute("data-probe", "");
    return () => root.removeAttribute("data-probe");
  }, [probe]);

  useEffect(() => {
    const bc = back.current;
    const fc = front.current;
    if (!bc || forced) return;
    const bx = bc.getContext("2d");
    const fx = probe && fc ? fc.getContext("2d") : null;
    if (!bx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    let points: NetPoint[] = [];
    let LINK = inkOf();
    const offTheme = onThemeChange(() => {
      LINK = inkOf();
      wake();
    });
    const resize = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      for (const c of [bc, fc]) {
        if (!c) continue;
        c.width = Math.round(nw * dpr);
        c.height = Math.round(nh * dpr);
      }
      // Keep the field when only the height changes (a phone's toolbar); reseed when the shape really changes.
      if (!points.length || Math.abs(nw - w) > 40) points = seedPoints(nw, nh, rng(Math.round(nw) * 7919 + 17));
      w = nw;
      h = nh;
      if (still) points.forEach((p) => ((p.vx = 0), (p.vy = 0)));
      wake();
    };

    let pointer: { x: number; y: number } | null = null;
    let down = false;
    let target: Element | null = null;
    let typing = false;
    let near: { x: number; y: number } | null = null;
    let lastScroll = window.scrollY;
    let shift = 0;
    let speed = 0;
    const pulses: Pulse[] = [];
    let raf = 0;
    let last = 0;
    let idleSince = 0;

    // The buttons and links on screen, measured once per frame at most when the probe needs them.
    let boxes: { el: Element; r: DOMRect }[] = [];
    let boxesAt = -1;
    const measure = (now: number) => {
      if (now - boxesAt < 120) return;
      boxesAt = now;
      boxes = [];
      document.querySelectorAll(INTERACTIVE).forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width && r.height && r.bottom > -SNAP && r.top < h + SNAP && r.right > -SNAP && r.left < w + SNAP) boxes.push({ el, r });
      });
    };

    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      speed *= Math.exp(-dt * 4);
      stepPoints(points, still ? 0 : dt, w, h, still ? null : pointer, shift);
      shift = 0;

      // The field.
      bx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bx.clearRect(0, 0, w, h);
      const links = linksOf(points);
      bx.lineWidth = 1;
      for (const l of links) {
        const a = points[l.a];
        const b = points[l.b];
        const hl = Math.max(a.hl, b.hl);
        bx.strokeStyle = `${LINK}${(l.alpha * 0.1 + hl * 0.28).toFixed(3)})`;
        bx.beginPath();
        bx.moveTo(a.x, a.y);
        bx.lineTo(b.x, b.y);
        bx.stroke();
      }
      for (const p of points) {
        bx.fillStyle = `${LINK}${(0.22 + p.hl * 0.6).toFixed(3)})`;
        bx.beginPath();
        bx.arc(p.x, p.y, 1.2 + p.hl * 1.4, 0, Math.PI * 2);
        bx.fill();
      }
      // Signals: pulses along the links, sent by scrolling.
      if (!still && speed > 40 && links.length && pulses.length < 24 && Math.random() < Math.min(0.9, speed / 2400)) {
        const l = links[Math.floor(Math.random() * links.length)];
        pulses.push({ a: l.a, b: l.b, t: 0, speed: 1.4 + Math.random() * 1.2 });
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const s = pulses[i];
        s.t += dt * s.speed;
        const a = points[s.a];
        const b = points[s.b];
        if (!a || !b || s.t >= 1 || Math.hypot(a.x - b.x, a.y - b.y) > 200) {
          pulses.splice(i, 1);
          continue;
        }
        const x = a.x + (b.x - a.x) * s.t;
        const y = a.y + (b.y - a.y) * s.t;
        const fade = Math.sin(Math.PI * s.t);
        bx.strokeStyle = `rgba(${SIGNAL.join(",")},${(0.55 * fade).toFixed(3)})`;
        bx.beginPath();
        bx.moveTo(a.x + (b.x - a.x) * Math.max(0, s.t - 0.25), a.y + (b.y - a.y) * Math.max(0, s.t - 0.25));
        bx.lineTo(x, y);
        bx.stroke();
        bx.fillStyle = `rgba(${SIGNAL.join(",")},${(0.95 * fade).toFixed(3)})`;
        bx.beginPath();
        bx.arc(x, y, 1.8, 0, Math.PI * 2);
        bx.fill();
      }

      // The probe.
      if (fx) {
        fx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fx.clearRect(0, 0, w, h);
        if (pointer && !typing) {
          measure(now);
          const { x, y } = pointer;
          const locked = !!target;
          // Lines to the nearest dots.
          for (const n of nearestPoints(points, x, y, HOLDS, REACH)) {
            const p = points[n.i];
            const a = (1 - n.d / REACH) * (locked ? 0.55 : 0.4);
            fx.strokeStyle = locked ? `rgba(${SIGNAL.join(",")},${a.toFixed(3)})` : `${LINK}${a.toFixed(3)})`;
            fx.lineWidth = 1;
            fx.beginPath();
            fx.moveTo(x, y);
            fx.lineTo(p.x, p.y);
            fx.stroke();
          }
          // A line snapped onto the nearest button or link within reach (not the one it's already over).
          near = null;
          if (!locked) {
            let best = SNAP;
            for (const b of boxes) {
              const e = edgePoint(b.r, x, y);
              if (e.d > 0 && e.d < best) {
                best = e.d;
                near = e;
              }
            }
            if (near) {
              const a = (1 - best / SNAP) * 0.8;
              fx.strokeStyle = `rgba(${SIGNAL.join(",")},${a.toFixed(3)})`;
              fx.setLineDash([3, 3]);
              fx.beginPath();
              fx.moveTo(x, y);
              fx.lineTo(near.x, near.y);
              fx.stroke();
              fx.setLineDash([]);
              fx.fillStyle = `rgba(${SIGNAL.join(",")},${a.toFixed(3)})`;
              fx.beginPath();
              fx.arc(near.x, near.y, 2.2, 0, Math.PI * 2);
              fx.fill();
            }
          }
          // The node: a bright core in a thin ring, which opens in red over something you can press.
          const ring = (locked ? 15 : 10) * (down ? 0.75 : 1);
          fx.strokeStyle = locked ? `rgba(${SIGNAL.join(",")},0.95)` : `${LINK}0.55)`;
          fx.lineWidth = 1.25;
          fx.beginPath();
          fx.arc(x, y, ring, 0, Math.PI * 2);
          fx.stroke();
          fx.fillStyle = `${LINK}1)`;
          fx.beginPath();
          fx.arc(x, y, locked ? 2.4 : 3, 0, Math.PI * 2);
          fx.fill();
        }
      }

      // Keep drawing while anything moves; a still field under a still pointer rests after a moment.
      const moving = !still || pulses.length > 0;
      if (moving || now - idleSince < 600) raf = requestAnimationFrame(draw);
    };
    function wake() {
      idleSince = performance.now();
      if (raf || document.visibilityState === "hidden") return;
      last = performance.now();
      raf = requestAnimationFrame(draw);
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") {
        pointer = null;
        return;
      }
      pointer = { x: e.clientX, y: e.clientY };
      const el = e.target as Element | null;
      typing = !!el?.closest?.(TEXT_ENTRY);
      target = typing ? null : (el?.closest?.(INTERACTIVE) ?? null);
      wake();
    };
    const onLeave = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      pointer = null;
      target = null;
      wake();
    };
    const onDown = () => {
      down = true;
      wake();
    };
    const onUp = () => {
      down = false;
      wake();
    };
    const onScroll = () => {
      const y = window.scrollY;
      const d = y - lastScroll;
      lastScroll = y;
      // The field travels a quarter as fast as the page, so it reads as depth behind it.
      if (!still) shift += d * 0.25;
      speed = Math.max(speed, Math.abs(d) * 60);
      boxesAt = -1;
      if (pointer) target = document.elementFromPoint(pointer.x, pointer.y)?.closest(INTERACTIVE) ?? null;
      wake();
    };
    const onVisible = () => wake();

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisible);
    if (fx) {
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerdown", onDown, { passive: true });
      document.addEventListener("pointerup", onUp, { passive: true });
      document.addEventListener("mouseout", onLeave);
    }
    return () => {
      offTheme();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisible);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseout", onLeave);
    };
  }, [probe, still, forced]);

  if (forced) return null;
  return (
    <>
      <canvas ref={back} aria-hidden className="net-field" />
      {probe ? <canvas ref={front} aria-hidden className="net-probe" /> : null}
    </>
  );
}
