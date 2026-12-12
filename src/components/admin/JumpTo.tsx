"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type Jump = { href: string; title: string; kind: string };

/** "Jump to a record": type part of a title, Enter opens it. ⌘K (Ctrl K) focuses it from anywhere on the page. */
export function JumpTo({ items }: { items: Jump[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);

  const q = query.trim().toLowerCase();
  const hits = q ? items.filter((i) => i.title.toLowerCase().includes(q) || i.kind.toLowerCase().startsWith(q)).slice(0, 8) : [];
  const shown = open && q !== "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (hits.length) setAt((a) => (a + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
      setOpen(true);
    } else if (e.key === "Enter" && hits[at]) {
      e.preventDefault();
      router.push(hits[at].href);
    } else if (e.key === "Escape") {
      setQuery("");
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label className="flex h-10 items-center gap-2.5 rounded-xl border border-white/8 bg-card px-3.5 text-[14px] text-adm-mute focus-within:border-link">
        <span className="sr-only">Jump to a record</span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={shown}
          aria-controls="jump-list"
          aria-autocomplete="list"
          aria-activedescendant={shown && hits[at] ? `jump-${at}` : undefined}
          placeholder="Jump to a record"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="w-[min(200px,40vw)] bg-transparent text-ink outline-none placeholder:text-adm-mute [&::-webkit-search-cancel-button]:hidden"
        />
        <kbd aria-hidden className="rounded-md border border-white/14 px-1.5 py-px font-[inherit] text-[12px]">
          ⌘K
        </kbd>
      </label>
      {shown ? (
        <ul id="jump-list" role="listbox" aria-label="Records" className="absolute right-0 left-0 z-20 mt-2 overflow-hidden rounded-xl border border-white/10 bg-raised py-1 shadow-2xl shadow-black/60">
          {hits.length ? (
            hits.map((h, i) => (
              <li
                key={h.href}
                id={`jump-${i}`}
                role="option"
                aria-selected={i === at}
                onMouseDown={(e) => {
                  e.preventDefault();
                  router.push(h.href);
                }}
                onMouseEnter={() => setAt(i)}
                className="flex cursor-pointer items-baseline justify-between gap-3 px-3.5 py-2 text-[14px] text-ink aria-selected:bg-cta"
              >
                <span className="truncate">{h.title}</span>
                <span className="shrink-0 text-[12px] text-adm-soft">{h.kind}</span>
              </li>
            ))
          ) : (
            <li className="px-3.5 py-2 text-[14px] text-adm-mute">No record matches “{query.trim()}”</li>
          )}
        </ul>
      ) : null}
    </div>
  );
}
