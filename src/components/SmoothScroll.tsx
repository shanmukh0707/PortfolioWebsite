"use client";

import { ReactLenis, useLenis } from "lenis/react";
import type Lenis from "lenis";
import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import { usePrefersReducedMotion } from "@/lib/use-reduced-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** Keeps GSAP ScrollTrigger in sync with Lenis so pinned sections track the smoothed scroll position. */
function ScrollTriggerSync() {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      lenis.off("scroll", onScroll);
      gsap.ticker.remove(tick);
    };
  }, [lenis]);
  return null;
}

const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

/**
 * In-page links glide instead of jumping. Lenis's own `anchors` option doesn't cancel the browser's native
 * hash jump (one-frame flicker), so clicks are handled here. Sections' scroll-margin-top (the sticky local
 * nav) is respected by lenis.scrollTo. Focus moves to the target so keyboard users land where they read.
 */
function AnchorScroll({ still }: { still: boolean }) {
  const lenis = useLenis();
  useEffect(() => {
    if (!lenis) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
      const hash = a?.getAttribute("href");
      if (!a || !hash || hash.length < 2) return;
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      const distance = Math.abs(target.getBoundingClientRect().top);
      lenis.scrollTo(target, {
        immediate: still,
        duration: Math.min(2.4, 0.9 + distance / 3500),
        easing: easeInOutQuart,
        onComplete: () => {
          if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        },
      });
      history.pushState(null, "", hash);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [lenis, still]);
  return null;
}

const SCROLLS = "scroll:pos";

/** Drops whatever glide Lenis has under way and takes the window's position as its own (Lenis's reset is private). */
function settle(lenis: Lenis | undefined) {
  if (!lenis) return;
  const l = lenis as unknown as { reset?: () => void };
  if (typeof l.reset === "function") l.reset();
  else lenis.scrollTo(window.scrollY, { immediate: true, force: true });
}
const urlKey = () => location.pathname + location.hash;

/**
 * Before leaving a page for another (a link): remember where this one was read to (for Back), and stop
 * any glide still under way, or Lenis would carry on scrolling the new page toward the old page's target.
 */
export function beforeNavigate(lenis: Lenis | undefined) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SCROLLS) ?? "{}") as Record<string, number>;
    saved[urlKey()] = window.scrollY;
    sessionStorage.setItem(SCROLLS, JSON.stringify(saved));
  } catch {}
  settle(lenis);
}

/**
 * The shell outlives pages (app/(site)/layout.tsx), so page changes are handled here. Leaving: see beforeNavigate
 * (links are caught as they're clicked). Arriving (a layout effect placed after the page, so it runs once the
 * router has scrolled to the top or the hash): Lenis drops any leftover glide and re-reads the page, Back and
 * Forward return to where that page was read to (the router doesn't, and the
 * browser's own restoring happens while the old page is still up, so it's switched off), and scroll triggers
 * re-measure the new page.
 */
function RouteSync() {
  const lenis = useLenis();
  const pathname = usePathname();

  // A reload (or a Back into this page from another site): the browser's own restoring is off, so put the page
  // back where it was read to, once its pinned sections have measured.
  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (!nav || (nav.type !== "reload" && nav.type !== "back_forward") || location.hash) return;
    let saved: number | undefined;
    try {
      saved = (JSON.parse(sessionStorage.getItem(SCROLLS) ?? "{}") as Record<string, number>)[urlKey()];
    } catch {}
    if (!saved) return;
    const top = saved;
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      window.scrollTo({ top, behavior: "instant" });
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    history.scrollRestoration = "manual";
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      beforeNavigate(lenis);
    };
    const onPop = () => {
      popped = true;
    };
    const onHide = () => beforeNavigate(undefined);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("pagehide", onHide);
    };
  }, [lenis]);

  useLayoutEffect(() => {
    if (first) {
      first = false;
      return;
    }
    settle(lenis);
    let target: number | null = null;
    if (popped) {
      popped = false;
      try {
        const saved = JSON.parse(sessionStorage.getItem(SCROLLS) ?? "{}") as Record<string, number>;
        target = saved[urlKey()] ?? null;
      } catch {}
    }
    const restore = () => {
      if (target === null) return;
      if (lenis) lenis.scrollTo(target, { immediate: true, force: true });
      else window.scrollTo({ top: target, behavior: "instant" });
    };
    restore();
    lenis?.resize();
    let id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      // Pinned sections add their spacers on refresh: the restored position may only exist now.
      restore();
      id = requestAnimationFrame(() => lenis?.resize());
    });
    return () => cancelAnimationFrame(id);
    // Runs per page; lenis is read when it does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
}
let first = true;
let popped = false;

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  // false during SSR and hydration, then the real preference (see lib/use-reduced-motion).
  const reduceMotion = usePrefersReducedMotion();
  // Lenis stays mounted either way (so nothing below remounts when the preference arrives); under reduced motion
  // it lets the wheel and touch scroll natively and every programmatic scroll is a jump.
  return (
    <ReactLenis
      root
      options={{ lerp: reduceMotion ? 1 : 0.09, smoothWheel: !reduceMotion, wheelMultiplier: 1, touchMultiplier: 1.4, autoRaf: false }}
    >
      <ScrollTriggerSync />
      <AnchorScroll still={reduceMotion} />
      {children}
      <RouteSync />
    </ReactLenis>
  );
}
