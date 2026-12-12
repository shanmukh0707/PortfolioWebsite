"use client";

import { useEffect, useRef, useState } from "react";
import { MONO_INK, MONO_RULE } from "./Monogram";

type Props = { build: string; brk: string };

/**
 * What the word is cut into: this site's own security, as it's actually set (response headers from next.config.ts and
 * the proxy, the admin's checks, and the controls from the projects). Real type, so it stays sharp at any zoom.
 */
const SPEC = [
  "Strict-Transport-Security: max-age=63072000; includeSubDomains; preload",
  "Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'",
  "  style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'",
  "  worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  "X-Content-Type-Options: nosniff",
  "X-Frame-Options: DENY",
  "Referrer-Policy: strict-origin-when-cross-origin",
  "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy: same-origin",
  "X-DNS-Prefetch-Control: off",
  "// admin: request proxy → server action → Postgres row level security",
  "// every hop checks the session is aal2 (TOTP passed), not just signed in",
  "create policy admins_write on projects for all using (auth.jwt() ->> 'aal' = 'aal2');",
  "// hush: AES-256-GCM at rest, keyed HMAC for lookups, no plaintext phone numbers",
  "// saathifly: validate input, then Firestore rules: default deny",
  "// hardening: Windows + Linux images, weak accounts and open services closed",
  "upgrade-insecure-requests",
];
const LINES = Array.from({ length: 34 }, (_, i) => SPEC[i % SPEC.length]);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * The introduction, after the reference site's: one pinned stage that the scroll plays through.
 * 1. The SC monogram draws itself in the smoke, the way the title's brush character appears.
 * 2. SECURE arrives in solid bone, cut out of a page of this site's real security settings (its headers, the admin's
 *    checks, the projects' controls), set in red type that slowly scrolls.
 * 3. The word grows until its letters are the whole screen: the settings page, edge to edge, sharp at any size.
 * 4. On it, the line it was all for: "I build products… and then try to break them."
 * Short windows, phones and reduced motion get the same moments one after another, without the pin.
 */
export function Intro({ build, brk }: Props) {
  const trackRef = useRef<HTMLElement>(null);
  const [pin, setPin] = useState(false);

  useEffect(() => {
    const mq = matchMedia("(min-width: 760px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)");
    const sync = () => setPin(mq.matches);
    const t = window.setTimeout(sync, 0);
    mq.addEventListener("change", sync);
    return () => {
      window.clearTimeout(t);
      mq.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!pin || !el) return;
    const word = el.querySelector<SVGGElement>(".intro-word");
    const fill = el.querySelector<SVGRectElement>(".intro-fill");
    const ink = el.querySelector<SVGPathElement>(".intro-mono .mono-ink");
    const rule = el.querySelector<SVGPathElement>(".intro-mono .mono-rule");
    let raf = 0;
    const frame = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const room = r.height - window.innerHeight;
      const p = room > 0 ? clamp01(-r.top / room) : 1;
      const m = span(p, 0.02, 0.24);
      const mOut = 1 - span(p, 0.3, 0.36);
      const g = ease(span(p, 0.52, 0.8));
      const s = Math.pow(26, g);
      el.style.setProperty("--m", (Math.min(1, m * 1.6) * mOut).toFixed(3));
      el.style.setProperty("--w", span(p, 0.37, 0.44).toFixed(3));
      el.style.setProperty("--l1", span(p, 0.82, 0.88).toFixed(3));
      el.style.setProperty("--l2", span(p, 0.88, 0.94).toFixed(3));
      ink?.style.setProperty("stroke-dashoffset", (1 - m).toFixed(4));
      rule?.style.setProperty("stroke-dashoffset", (1 - span(p, 0.22, 0.3)).toFixed(4));
      word?.setAttribute("transform", `translate(800 452) scale(${s.toFixed(4)}) translate(-800 -452)`);
      fill?.setAttribute("opacity", span(p, 0.72, 0.8).toFixed(3));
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
      for (const v of ["--m", "--w", "--l1", "--l2"]) el.style.removeProperty(v);
    };
  }, [pin]);

  return (
    <section ref={trackRef} className="intro" data-pin={pin || undefined} aria-label="About">
      <div className="intro-stage">
        <svg className="intro-mono mono" viewBox="0 0 200 132" aria-hidden="true">
          <path className="mono-ink" d={MONO_INK} pathLength={1} />
          <path className="mono-rule" d={MONO_RULE} pathLength={1} />
        </svg>

        <svg className="intro-window" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="intro-clear">
              <stop offset="0.66" stopColor="#e9e4da" />
              <stop offset="1" stopColor="#e9e4da" stopOpacity="0" />
            </radialGradient>
            <mask id="intro-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">
              <rect width="1600" height="900" fill="#000" />
              <g className="intro-word">
                <text x="800" y="580" textAnchor="middle">
                  SECURE
                </text>
              </g>
              <rect className="intro-fill" width="1600" height="900" fill="#fff" opacity="0" />
            </mask>
          </defs>
          <g mask="url(#intro-mask)">
            <rect width="1600" height="900" className="intro-ground" />
            <g className="intro-spec">
              {LINES.map((line, i) => (
                <text key={i} x="36" y={30 + i * 34} data-note={line.startsWith("//") || undefined}>
                  {line}
                </text>
              ))}
            </g>
            {/* A clearing under the line, so the cracks never run through the words. */}
            <ellipse className="intro-clear" cx="800" cy="452" rx="700" ry="210" fill="url(#intro-clear)" />
          </g>
        </svg>

        <p className="intro-line">
          <span className="intro-l1">{build}</span> <span className="intro-l2">{brk}</span>
        </p>
      </div>
    </section>
  );
}
