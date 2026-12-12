"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLenis } from "lenis/react";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { ProbeToggle } from "@/components/net/ProbeToggle";
import { copy } from "../copy";
import { Menu } from "./Menu";

export type IslandProps = { name: string; email: string; year: number; resumeUrl?: string; github?: string; linkedin?: string };

type Chapter = { id: string; no: number; label: string };

const FOCUSABLE = 'a[href], button:not([disabled])';

/**
 * The navigation, after the reference site's: the monogram and my name set vertically at the top left, a menu button
 * framed in a diamond at the top right, and two profile links fixed bottom left. The button opens a full-screen index
 * over the smoke; Esc, the button again, or picking a section closes it. While open the page is inert and Tab stays
 * inside.
 */
export function Island({ name, email, year, resumeUrl, github, linkedin }: IslandProps) {
  const [open, setOpen] = useState(false);
  const [chapter, setChapter] = useState<Chapter>({ id: "top", no: 0, label: copy.chapters[0].label });
  const islandRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const lenis = useLenis();
  const pathname = usePathname();
  const home = pathname === "/";

  // The chapter being read: the last [data-chapter] whose top has passed 35% of the viewport ("no|label").
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"));
    if (!els.length) return;
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let best = els[0];
      for (const el of els) if (el.getBoundingClientRect().top <= line) best = el;
      const [no, ...rest] = (best.dataset.chapter ?? "0|").split("|");
      const next = { id: best.id, no: Number(no) || 0, label: rest.join("|") };
      setChapter((c) => (c.id === next.id && c.label === next.label && c.no === next.no ? c : next));
    };
    pick();
    let raf = 0;
    const onScroll = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          pick();
        });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Open: hold the page, focus the first stop, keep Tab inside, Esc closes.
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    const main = document.querySelector("main");
    const wasInert = main?.hasAttribute("inert");
    main?.setAttribute("inert", "");
    const first = islandRef.current?.querySelector<HTMLElement>(".menu a[href]");
    const t = window.setTimeout(() => first?.focus({ preventScroll: true }), 120);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus({ preventScroll: true });
      }
      if (e.key === "Tab") {
        const controls = Array.from(islandRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
        const index = controls.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && index <= 0) {
          e.preventDefault();
          controls.at(-1)?.focus();
        } else if (!e.shiftKey && (index === controls.length - 1 || index < 0)) {
          e.preventDefault();
          controls[0]?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      if (!wasInert) main?.removeAttribute("inert");
      lenis?.start();
    };
  }, [open, lenis]);

  // A route change landed: close.
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    setOpen(false);
  }

  // Picking a stop: release the page first, so the anchor's smooth scroll (document listener) can run.
  const onPick = () => {
    lenis?.start();
    setOpen(false);
  };

  const external = (href: string) => (/^https?:/.test(href) ? { target: "_blank", rel: "noreferrer" } : {});

  const initials = name
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");

  return (
    <header className="nav">
      <Link href="/" className="nav-mark" aria-label={`${name}, home`} data-slash={copy.menu.home}>
        <span className="nav-mono" aria-hidden="true">
          {initials}
        </span>
        <span className="nav-name" aria-hidden="true">
          {name}
        </span>
      </Link>

      <div ref={islandRef} className="nav-menu" data-open={open || undefined}>
        <button ref={toggleRef} type="button" className="nav-toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
          <span className="sr-only">{open ? copy.menu.close : copy.menu.open}</span>
          <span className="nav-diamond" aria-hidden="true" />
          <span className="nav-bars" aria-hidden="true" />
        </button>

        <div id="site-menu" className="menu" inert={!open} aria-hidden={!open} role="dialog" aria-modal={open || undefined} aria-labelledby="site-menu-title" data-lenis-prevent>
          <div className="menu-in">
            <h2 id="site-menu-title" className="m-label menu-title">
              {copy.menu.title}
            </h2>
            <Menu current={chapter.id} home={home} open={open} onPick={onPick} />
            <div className="menu-more">
              <nav aria-label="Pages">
                <ul className="menu-pages">
                  <li>
                    <Link href="/specs" onClick={() => setOpen(false)} data-slash={copy.menu.specs}>
                      {copy.menu.specs}
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" onClick={() => setOpen(false)} data-slash={copy.menu.contact}>
                      {copy.menu.contact}
                    </Link>
                  </li>
                  {resumeUrl ? (
                    <li>
                      <a href={resumeUrl} download>
                        {copy.footer.resume}
                      </a>
                    </li>
                  ) : null}
                  <li>
                    <a href={`mailto:${email}`}>{copy.footer.email}</a>
                  </li>
                </ul>
              </nav>
              <div className="island-switches">
                <ThemeToggle className="island-switch" />
                <ProbeToggle className="island-switch island-probe" />
              </div>
              <p className="island-legal">
                © {year} {name}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ul className="nav-social">
        {github ? (
          <li>
            <a href={github} {...external(github)}>
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ) : null}
        {linkedin ? (
          <li>
            <a href={linkedin} {...external(linkedin)}>
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ) : null}
      </ul>
    </header>
  );
}
