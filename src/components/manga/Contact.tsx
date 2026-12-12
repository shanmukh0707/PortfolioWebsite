"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { copy } from "./copy";

type Props = {
  email: string;
  /** The availability line is this block's headline (its one home on the site). */
  availability?: string;
  detail?: string;
  github?: string;
  linkedin?: string;
  resumeUrl?: string;
  /** The contact page sets it as its page title and drops the link back to itself. */
  page?: boolean;
};

/** Buttons lean toward the pointer a little, and settle back when it leaves. */
const magnet = {
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--tx", `${((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1)}px`);
    el.style.setProperty("--ty", `${((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1)}px`);
  },
  onPointerLeave: (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty("--tx");
    e.currentTarget.style.removeProperty("--ty");
  },
};

/**
 * The close: a blood-red scene that floods in like the work scenes. "Let's talk" runs behind it as a huge outlined
 * marquee; in front, the availability headline, the address set large (its underline inks in on hover), a Copy button
 * that stamps a seal when it works, and wide buttons that lean toward the pointer.
 */
export function Contact({ email, availability, detail, github, linkedin, resumeUrl, page = false }: Props) {
  const [said, setSaid] = useState("");
  const [stamp, setStamp] = useState(0);
  const stampRef = useRef<HTMLSpanElement>(null);
  const Heading = page ? "h1" : "h2";
  const ext = { target: "_blank", rel: "noreferrer" } as const;
  const words = Array.from({ length: 6 }, () => copy.contact.marquee);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setSaid(copy.contact.copied);
      setStamp((n) => n + 1);
    } catch {
      setSaid(`${copy.contact.copyFailed} ${email}.`);
    }
  };

  return (
    <div className="close-scene">
      <div className="close-marquee" aria-hidden="true">
        <div className="close-track">
          {[0, 1].map((k) => (
            <span key={k}>
              {words.map((w, i) => (
                <span key={i}>
                  {w} <em>—</em>{" "}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="m-wrap close">
        <p className="m-label" data-reveal="rise">
          <span>{copy.chapters[5].label}</span>
        </p>
        <Heading id="contact-title" className="close-title" data-reveal="rise">
          {availability || copy.contact.fallback}
        </Heading>
        <span className="m-rule" data-reveal="draw" aria-hidden="true" />
        {detail ? (
          <p className="m-sub" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
            {detail}
          </p>
        ) : null}
        <a href={`mailto:${email}`} className="close-mail" data-reveal="rise" style={{ "--i": 2 } as React.CSSProperties}>
          {email}
        </a>
        <div className="close-copy-row">
          <button type="button" className="close-copy" onClick={copyEmail} {...magnet}>
            {copy.contact.copy}
          </button>
          {stamp ? (
            <span key={stamp} ref={stampRef} className="seal" aria-hidden="true">
              <span>{copy.contact.stamp}</span>
            </span>
          ) : null}
        </div>
        <p className="close-said" aria-live="polite">
          {said}
        </p>
        <ul className="close-links" data-reveal="rise" style={{ "--i": 3 } as React.CSSProperties}>
          {page ? null : (
            <li>
              <Link href="/contact#write" className="wide" data-slash={copy.contact.write} {...magnet}>
                {copy.contact.write}
              </Link>
            </li>
          )}
          {github ? (
            <li>
              <a href={github} className="wide" {...ext} {...magnet}>
                GitHub<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ) : null}
          {linkedin ? (
            <li>
              <a href={linkedin} className="wide" {...ext} {...magnet}>
                LinkedIn<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ) : null}
          {resumeUrl ? (
            <li>
              <a href={resumeUrl} className="wide" download {...magnet}>
                {copy.footer.resume}
              </a>
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
