"use client";

import { useState } from "react";
import { cleanText } from "@/lib/clean-text";
import { vcardFile, vcardFor } from "../contact/vcard";
import { copy } from "./copy";

type Props = { name: string; email: string; location?: string; github?: string; linkedin?: string };

/** Longest value each field accepts (also enforced by maxLength while typing). */
const LIMITS = { name: 100, company: 120, reply: 254, message: 4000 };

/**
 * The form writes the email in the visitor's own mail app (mailto); nothing is sent or stored by
 * this site. The contact card (.vcf, no phone number) is built in the browser.
 */
export function ContactForm({ name, email, location, github, linkedin }: Props) {
  const [said, setSaid] = useState("");

  const saveCard = () => {
    const links = [github && { label: "GitHub", href: github }, linkedin && { label: "LinkedIn", href: linkedin }].filter(Boolean) as { label: string; href: string }[];
    const blob = new Blob([vcardFor({ name, email, location, links })], { type: "text/vcard" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = vcardFile(name);
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setSaid(copy.contact.saved);
  };

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const who = cleanText(String(f.get("name") ?? ""), LIMITS.name);
    const org = cleanText(String(f.get("company") ?? ""), LIMITS.company);
    const picked = String(f.get("about") ?? "");
    const about = copy.contact.reasons.find((r) => r === picked) ?? copy.contact.reasons[0];
    const reply = cleanText(String(f.get("reply") ?? ""), LIMITS.reply);
    const note = cleanText(String(f.get("message") ?? ""), LIMITS.message);
    const subject = `${about || "Hello"}${org ? ` at ${org}` : ""}`;
    const sign = [who && `${who}${org ? `, ${org}` : ""}`, reply && `Reply to: ${reply}`].filter(Boolean);
    const body = [note, "", ...sign].join("\n");
    window.location.assign(`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.trim())}`);
  };

  return (
    <form className="form" onSubmit={send} data-reveal="rise">
      <div className="form-field">
        <label htmlFor="c-name">Your name</label>
        <input id="c-name" name="name" autoComplete="name" required maxLength={LIMITS.name} />
      </div>
      <div className="form-field">
        <label htmlFor="c-company">Company or team</label>
        <input id="c-company" name="company" autoComplete="organization" maxLength={LIMITS.company} />
      </div>
      <div className="form-field">
        <label htmlFor="c-about">What it&apos;s about</label>
        <select id="c-about" name="about" defaultValue={copy.contact.reasons[0]}>
          {copy.contact.reasons.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </div>
      <div className="form-field">
        <label htmlFor="c-reply">Where to reply</label>
        <input id="c-reply" name="reply" type="email" autoComplete="email" spellCheck={false} placeholder="you@company.com" maxLength={LIMITS.reply} />
      </div>
      <div className="form-field form-wide">
        <label htmlFor="c-message">Message</label>
        <textarea id="c-message" name="message" required rows={6} maxLength={LIMITS.message} placeholder="The role, the team, and anything I should know…" />
      </div>
      <div className="form-actions form-wide">
        <button type="submit" className="m-btn">
          {copy.contact.send}
        </button>
        <button type="button" className="m-ghost" onClick={saveCard}>
          {copy.contact.save}
        </button>
        <p className="form-said" role="status" aria-live="polite">
          {said}
        </p>
      </div>
    </form>
  );
}
