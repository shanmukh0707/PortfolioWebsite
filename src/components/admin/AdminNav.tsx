"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; count?: number };

/** The sidebar's links. A column beside the page on wide screens, a scrolling row above it on phones. */
export function AdminNav({ items, tail }: { items: NavItem[]; tail: NavItem[] }) {
  const path = usePathname();
  const current = (href: string) => (href === "/admin" ? path === href : path === href || path.startsWith(`${href}/`));
  const link = (it: NavItem) => (
    <Link
      key={it.href}
      href={it.href}
      aria-current={current(it.href) ? "page" : undefined}
      className="flex shrink-0 items-center justify-between gap-3 rounded-[10px] px-3 py-[9px] text-[14px] text-adm-soft transition-colors hover:bg-white/5 hover:text-ink aria-[current=page]:bg-white/9 aria-[current=page]:font-medium aria-[current=page]:text-ink"
    >
      <span>{it.label}</span>
      {it.count != null ? <span className="tabular-nums text-adm-mute">{it.count}</span> : null}
    </Link>
  );
  return (
    <nav aria-label="Admin" className="-mx-1 flex gap-0.5 overflow-x-auto px-1 md:mx-0 md:flex-col md:overflow-visible md:px-0">
      {items.map(link)}
      <div aria-hidden className="mx-3 my-3.5 hidden h-px bg-white/8 md:block" />
      {tail.map(link)}
    </nav>
  );
}
