"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type State = "idle" | "leaving" | "entering";
const LEAVE_MS = 380;
const ENTER_MS = 520;

/** The destination's name for the blade: an explicit `data-slash`, else the link's label, kept short. */
function labelOf(a: HTMLAnchorElement): string {
  const raw = a.dataset.slash || a.getAttribute("aria-label") || a.textContent || "";
  const s = raw.replace(/\s+/g, " ").trim();
  return s.length > 26 ? `${s.slice(0, 25).trimEnd()}…` : s;
}

/**
 * Route changes flood with ink: a charcoal field rises from the bottom behind a torn ink edge (the same edge the work
 * scenes use), the destination's name sets in the serif on it, the route changes underneath, and the ink drains away
 * off the top.
 * Same-page anchors, new tabs, downloads and modified clicks pass straight through; reduced motion skips it.
 */
export function SlashTransition() {
  const [state, setState] = useState<State>("idle");
  const [label, setLabel] = useState("");
  const router = useRouter();
  const pathname = usePathname();
  const leaving = useRef(false);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (/\.(pdf|vcf|png|jpe?g|webp|zip)$/i.test(url.pathname)) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault();
      if (leaving.current) return;
      leaving.current = true;
      setLabel(labelOf(a));
      setState("leaving");
      setTimeout(() => router.push(url.pathname + url.search + url.hash), LEAVE_MS);
    };
    // Capture before Next's Link handles the click itself.
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  const [shown, setShown] = useState(pathname);
  if (shown !== pathname) {
    setShown(pathname);
    if (state === "leaving") setState("entering");
  }
  useEffect(() => {
    if (state !== "entering") return;
    leaving.current = false;
    window.dispatchEvent(new Event("page:enter"));
    const t = setTimeout(() => setState("idle"), ENTER_MS);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <div className="slash" data-state={state} aria-hidden="true">
      <div className="slash-curtain" />
      {label ? (
        <p className="slash-label" key={label + state}>
          {label}
        </p>
      ) : null}
    </div>
  );
}
