"use client";

import Link from "next/link";
import { useRouter, useSelectedLayoutSegment } from "next/navigation";
import { useRef, useState } from "react";
import type { Model } from "@/lib/admin/models";
import { rowFormData } from "@/lib/admin/form-values";
import { moveItem, reorderPlan } from "@/lib/admin/order";
import { canonicalSlug } from "@/lib/slugs";
import { saveRecord } from "@/app/admin/content/actions";
import { stageFor } from "@/components/stage/stage-config";

export type Row = Record<string, unknown> & { id: string };

type Drag = { id: string; from: number; to: number; dy: number; step: number };

/** saveRecord ends by redirecting to the list. Called from here that arrives as a rejection; its digest names the URL. */
function redirectedTo(e: unknown): string | null {
  const digest = (e as { digest?: unknown } | null)?.digest;
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT;") ? (digest.split(";")[2] ?? null) : null;
}

/**
 * The list column: published rows first (drag the grip, or focus it and press ↑ ↓, to change the order the site
 * shows them in), drafts folded away under them. Reordering saves through the same `saveRecord` as the editor,
 * one row at a time, so it passes the same admin and two-step checks.
 */
export function RecordList({ model, rows, error }: { model: Model; rows: Row[]; error?: string }) {
  const active = useSelectedLayoutSegment();
  const router = useRouter();
  const base = `/admin/content/${model.slug}`;
  const hasDrafts = model.fields.some((f) => f.name === "published");
  const sortable = model.orderBy === "sort_order";
  const published = hasDrafts ? rows.filter((r) => r.published !== false) : rows;
  const drafts = hasDrafts ? rows.filter((r) => r.published === false) : [];

  const [order, setOrder] = useState<string[] | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const grab = useRef<{ y: number; mids: number[] } | null>(null);
  const timer = useRef(0);

  // While a new order saves, show it; once the server's rows match (or change), they win.
  const ids = published.map((r) => r.id);
  const pending = order && order.length === ids.length && order.every((id) => ids.includes(id)) ? order : null;
  const list = pending ? pending.map((id) => published.find((r) => r.id === id)!) : published;

  const title = (r: Row) => String(r[model.titleField] ?? "") || "Untitled";

  async function persist(next: Row[], movedId: string) {
    if (document.querySelector("form[data-dirty]")) {
      setOrder(null);
      setNote("Save or discard the open edits first, then reorder.");
      return;
    }
    const plan = reorderPlan(
      next.map((r) => ({ id: r.id, sort_order: Number(r.sort_order) })),
      movedId,
    );
    if (!plan.length) return;
    const back = window.location.pathname;
    setSaving(true);
    try {
      for (const [k, step] of plan.entries()) {
        setNote(plan.length > 1 ? `Saving the order… ${k + 1} of ${plan.length}` : "Saving the order…");
        const row = rows.find((r) => r.id === step.id);
        if (!row) throw new Error("the list changed; reload and try again.");
        try {
          const result = await saveRecord({}, rowFormData(model, { ...row, sort_order: step.sort_order }));
          throw new Error(`${title(row)}: ${result.error ?? "not saved"}`);
        } catch (e) {
          // Saved: the action redirected back here. Any other redirect (signed out, code needed) stops the run.
          if (redirectedTo(e) !== base) throw e;
        }
      }
      setNote("Order saved. The site shows it now.");
    } catch (e) {
      setOrder(null);
      setNote(redirectedTo(e) ? "" : `Couldn’t save the order: ${e instanceof Error ? e.message : "try again."}`);
      router.refresh();
    } finally {
      setSaving(false);
      if (back !== base && window.location.pathname === base) router.replace(back);
    }
  }

  function commit(next: Row[], movedId: string, delay: number) {
    setOrder(next.map((r) => r.id));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void persist(next, movedId), delay);
  }

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, from: number, id: string) => {
    if (saving || e.button !== 0) return;
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])].map((el) => el.getBoundingClientRect());
    if (!items[from]) return;
    grab.current = { y: e.clientY, mids: items.map((r) => r.top + r.height / 2) };
    const step = items.length > 1 ? Math.abs(items[1].top - items[0].top) : items[from].height;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id, from, to: from, dy: 0, step });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = grab.current;
    if (!g || !drag) return;
    const dy = e.clientY - g.y;
    const center = g.mids[drag.from] + dy;
    const to = g.mids.filter((m, k) => k !== drag.from && m < center).length;
    setDrag({ ...drag, dy, to });
  };
  const onPointerUp = () => {
    const d = drag;
    grab.current = null;
    setDrag(null);
    if (!d || d.to === d.from) return;
    setNote(`${title(list[d.from])} moved to ${d.to + 1} of ${list.length}.`);
    commit(moveItem(list, d.from, d.to), d.id, 0);
  };
  const onKeyDown = (e: React.KeyboardEvent, from: number, id: string) => {
    const to = e.key === "ArrowUp" ? from - 1 : e.key === "ArrowDown" ? from + 1 : -1;
    if (saving || to < 0 || to >= list.length) return;
    e.preventDefault();
    setNote(`${title(list[from])} moved to ${to + 1} of ${list.length}.`);
    commit(moveItem(list, from, to), id, 700);
    // Moving a row can take focus with it; put it back on the same grip.
    requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-grip="${id}"]`)?.focus());
  };

  const shift = (k: number) => {
    if (!drag) return undefined;
    if (k === drag.from) return `translateY(${drag.dy}px)`;
    if (drag.from < drag.to && k > drag.from && k <= drag.to) return `translateY(${-drag.step}px)`;
    if (drag.to < drag.from && k >= drag.to && k < drag.from) return `translateY(${drag.step}px)`;
    return undefined;
  };

  const link = (r: Row) => {
    const sub = model.slug === "projects" ? null : model.subtitleField ? String(r[model.subtitleField] ?? "") : null;
    return (
      <Link
        href={`${base}/${r.id}`}
        aria-current={active === r.id ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-[10px] px-2.5 py-2.5 text-[14px] text-ink"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {model.slug === "projects" ? <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: stageFor(canonicalSlug(String(r.slug ?? ""))).accent }} /> : null}
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{title(r)}</span>
            {sub ? <span className="truncate text-[12px] text-adm-mute">{sub}</span> : null}
          </span>
        </span>
        {model.slug === "projects" && r.year ? <span className="shrink-0 text-[12px] text-adm-mute">{String(r.year)}</span> : null}
      </Link>
    );
  };
  const rowClass = "flex items-center rounded-[10px] hover:bg-white/5 has-[[aria-current=page]]:bg-white/9";

  return (
    <section
      aria-label={model.label}
      className={`${active ? "hidden lg:flex" : "flex"} flex-col gap-1 border-white/8 px-3.5 py-6 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:py-[30px]`}
    >
      <div className="flex items-center justify-between px-2.5 pb-2">
        <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-adm-mute">{hasDrafts ? "Published" : model.label}</h2>
        <Link href={`${base}/new`} className="rounded-full px-2 py-0.5 text-[13px] text-link hover:bg-white/5">
          New {model.singular}
        </Link>
      </div>
      {error ? <p className="px-2.5 text-[13px] text-danger">Couldn’t load the list: {error}</p> : null}
      {!error && rows.length === 0 ? (
        <p className="px-2.5 text-[13px] leading-[1.45] text-adm-mute">Nothing here yet. Add your first {model.singular}, or run `npm run seed` for the starter content.</p>
      ) : null}

      <ol ref={listRef} className="flex flex-col gap-1" aria-busy={saving}>
        {list.map((r, k) => (
          <li
            key={r.id}
            data-row
            style={{ transform: shift(k), transition: drag && drag.id !== r.id ? "transform 160ms ease" : undefined }}
            className={`${rowClass} ${drag?.id === r.id ? "relative z-10 bg-raised shadow-xl shadow-black/50" : ""}`}
          >
            {sortable && published.length > 1 ? (
              <button
                type="button"
                data-grip={r.id}
                aria-label={`Move ${title(r)}`}
                aria-describedby="reorder-help"
                disabled={saving}
                onPointerDown={(e) => onPointerDown(e, k, r.id)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onKeyDown={(e) => onKeyDown(e, k, r.id)}
                className="ml-1 flex h-8 w-5 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-[12px] text-steel hover:text-adm-soft active:cursor-grabbing disabled:cursor-wait"
              >
                <span aria-hidden>⋮⋮</span>
              </button>
            ) : null}
            {link(r)}
          </li>
        ))}
      </ol>
      {sortable && published.length > 1 ? (
        <p id="reorder-help" className="px-2.5 pt-1 text-[12px] leading-[1.45] text-steel">
          Drag ⋮⋮ or press ↑ ↓ on it to reorder. The site follows this order.
        </p>
      ) : null}
      <p aria-live="polite" className="px-2.5 text-[12px] text-adm-note">
        {note}
      </p>

      {drafts.length ? (
        <details open={drafts.some((r) => r.id === active) || undefined} className="group mt-2.5">
          <summary className="flex cursor-pointer list-none justify-between rounded-[10px] border border-dashed border-white/16 p-2.5 text-[14px] text-adm-soft hover:border-white/30">
            <span>
              {drafts.length} {drafts.length === 1 ? "draft" : "drafts"}
            </span>
            <span className="text-adm-mute group-open:hidden">Show</span>
            <span className="hidden text-adm-mute group-open:inline">Hide</span>
          </summary>
          <ul className="mt-1 flex flex-col gap-1">
            {drafts.map((r) => (
              <li key={r.id} className={rowClass}>
                {link(r)}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
