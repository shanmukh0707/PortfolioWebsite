"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Arms the `[data-reveal]` entrances (base.css): marks <html> ready, then flags each element `data-in` the first time
 * it comes into view. Content stays visible until this runs, so no-JS visitors and failed scripts see everything.
 * While the launch gate is up, it waits for `gate:enter`, so the first screen plays its entrance after the launch.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-reveal-ready", "");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          io.unobserve(e.target);
        }
      },
      { threshold: 0.16, rootMargin: "0px 0px -6% 0px" },
    );
    const scan = () => document.querySelectorAll("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    let raf = 0;
    const start = () => {
      raf = requestAnimationFrame(scan);
    };
    if (root.dataset.gate === "open") window.addEventListener("gate:enter", start, { once: true });
    else start();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("gate:enter", start);
      io.disconnect();
    };
  }, [pathname]);
  return null;
}
