"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { Field, Model } from "@/lib/admin/models";
import { fieldValue, slugify } from "@/lib/admin/form-values";
import { deleteRecord, saveRecord } from "@/app/admin/content/actions";
import { layouts, limits, managed, wraps, type Section } from "./sections";
import { Preview } from "./Preview";
import { PendingButton } from "./PendingButton";
import { SAVED_KEY, type Saved } from "./SavedNote";
import { button, field as fieldClass, locked as lockedClass, well } from "./kit";

type Props = {
  model: Model;
  record: Record<string, unknown> | null;
  /** Starting values for a new record: its place at the end of the list, or a setting's key and built-in value. */
  initial?: Record<string, string>;
  /** Where a project sits among the hero's dots. */
  dots?: { count: number; index: number };
};

function startValues(model: Model, record: Record<string, unknown> | null, initial: Record<string, string>) {
  const out: Record<string, string> = {};
  for (const f of model.fields) {
    const v = fieldValue(f, record);
    if (typeof v === "string") out[f.name] = v;
  }
  return record ? out : { ...out, ...initial };
}

function sectionsFor(model: Model): Section[] {
  const layout = layouts[model.slug]?.sections ?? [];
  const placed = new Set(layout.flatMap((s) => s.fields));
  const rest = model.fields.filter((f) => !placed.has(f.name) && !managed.has(f.name)).map((f) => f.name);
  return rest.length ? [...layout, { title: "More", fields: rest, closed: true }] : layout;
}

const entries = (form: HTMLFormElement) => [...new FormData(form)].map(([k, v]) => [k, String(v)] as const);
const snapshot = (form: HTMLFormElement) => JSON.stringify(entries(form));

// One-line fields shown as a few wrapping lines: Enter doesn't add a line break, and a pasted one becomes a space.
const noEnter = (e: React.KeyboardEvent) => e.key === "Enter" && e.preventDefault();
const oneLine = (e: React.FormEvent<HTMLTextAreaElement>) => {
  const t = e.currentTarget;
  if (t.value.includes("\n")) t.value = t.value.replace(/\s*\n+\s*/g, " ");
};

/**
 * Edits one record. Fields are grouped the way the site uses them, a project gets a live preview of where it
 * shows up, and saving goes through the same `saveRecord` action as before: the form still sends every field.
 * Typed edits survive a failed save (the form isn't reset), and leaving with unsaved edits asks first.
 */
export function Editor({ model, record, initial = {}, dots = { count: 1, index: 0 } }: Props) {
  const [state, dispatch, pending] = useActionState(saveRecord, {});
  const form = useRef<HTMLFormElement>(null);
  const clean = useRef("");
  const [start] = useState(() => startValues(model, record, initial));
  const [values, setValues] = useState(start);
  const [dirty, setDirty] = useState(false);
  const [intent, setIntent] = useState("");
  const layout = layouts[model.slug];
  const slugField = model.fields.find((f) => f.type === "slug");
  const [slugLocked, setSlugLocked] = useState(Boolean(record));
  const [slugTyped, setSlugTyped] = useState(Boolean(record) || Boolean(slugField && initial[slugField.name]));
  const canPublish = model.fields.some((f) => f.name === "published");
  const live = Boolean(record?.published);
  const id = record ? String(record.id) : "";
  const list = `/admin/content/${model.slug}`;

  useEffect(() => {
    if (form.current) clean.current = snapshot(form.current);
    try {
      sessionStorage.removeItem(SAVED_KEY);
    } catch {}
  }, []);

  useEffect(() => {
    if (!state.error) return;
    try {
      sessionStorage.removeItem(SAVED_KEY);
    } catch {}
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  useEffect(() => {
    if (!dirty) return;
    const hold = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", hold);
    return () => window.removeEventListener("beforeunload", hold);
  }, [dirty]);

  const onChange = (e: React.FormEvent<HTMLFormElement>) => {
    const f = e.currentTarget;
    const next: Record<string, string> = Object.fromEntries(entries(f));
    const from = layout?.slugFrom;
    if (slugField && from && !slugTyped && (e.target as HTMLElement).getAttribute("name") === from) next[slugField.name] = slugify(next[from] ?? "");
    setValues(next);
    setDirty(snapshot(f) !== clean.current);
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    const publish = data.get("published") === "on";
    setIntent(canPublish ? (publish ? "publish" : "draft") : "save");
    const saved: Saved = { model: model.slug, title: values[model.titleField] || `The ${model.singular}`, live: canPublish ? publish : null };
    try {
      sessionStorage.setItem(SAVED_KEY, JSON.stringify(saved));
    } catch {}
    startTransition(() => dispatch(data));
  };

  const busy = (kind: string, idle: string, working: string) => (pending && intent === kind ? working : idle);
  const status = dirty
    ? { text: "Unsaved changes", tone: "text-adm-warn" }
    : !record
      ? { text: "Not saved yet", tone: "text-adm-mute" }
      : !canPublish
        ? { text: "Saved", tone: "text-adm-mute" }
        : live
          ? { text: "Published", tone: "text-adm-mute" }
          : { text: "Draft · not on the site", tone: "text-adm-note" };

  const control = (f: Field) => {
    const fid = `f-${f.name}`;
    const error = state.fieldErrors?.[f.name];
    const limit = limits[f.name];
    const isSlug = f === slugField;
    const help = isSlug && record && layout ? (slugLocked ? layout.lock.note : `${layout.lock.warn} ${f.help ?? ""}`.trim()) : f.help;
    const noteId = error || limit || help ? `${fid}-note` : undefined;

    if (f.type === "boolean") {
      return (
        <label key={f.name} htmlFor={fid} className="flex items-start gap-3 sm:col-span-2">
          <input id={fid} name={f.name} type="checkbox" defaultChecked={Boolean(fieldValue(f, record))} className="mt-0.5 size-4 shrink-0 accent-[#0071e3]" />
          <span className="flex flex-col gap-0.5">
            <span className="text-[14px] text-adm-soft">{f.label}</span>
            {f.help ? <span className="text-[12px] leading-[1.45] text-adm-mute">{f.help}</span> : null}
          </span>
        </label>
      );
    }

    const common = {
      id: fid,
      name: f.name,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": noteId,
      "aria-required": f.required || undefined,
    };
    const wide = f.type === "textarea" || f.type === "list" || f.name in wraps || f.name === model.titleField;
    let input: React.ReactNode;
    if (f.type === "textarea" || f.type === "list") {
      input = <textarea {...common} rows={f.rows ?? 5} defaultValue={start[f.name]} className={`${fieldClass} resize-y py-2.5 leading-[1.45]`} />;
    } else if (f.name in wraps) {
      input = (
        <textarea {...common} rows={wraps[f.name]} defaultValue={start[f.name]} onKeyDown={noEnter} onInput={oneLine} className={`${fieldClass} resize-y py-2.5 leading-[1.45]`} />
      );
    } else if (f.type === "select") {
      input = (
        <select {...common} defaultValue={start[f.name] || f.options?.[0]} className={`${fieldClass} h-10`}>
          {f.options?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    } else if (isSlug) {
      input = (
        <input
          {...common}
          type="text"
          value={values[f.name] ?? ""}
          readOnly={slugLocked}
          onChange={() => setSlugTyped(true)}
          spellCheck={false}
          autoCapitalize="none"
          className={`${slugLocked ? lockedClass : fieldClass} h-10`}
        />
      );
    } else {
      input = (
        <input
          {...common}
          type={f.type === "number" ? "number" : f.type === "url" ? "url" : "text"}
          placeholder={f.type === "url" ? "https://" : undefined}
          defaultValue={start[f.name]}
          className={`${fieldClass} h-10`}
        />
      );
    }

    const length = (values[f.name] ?? "").length;
    const over = limit ? length - limit.max : 0;
    return (
      <div key={f.name} className={`flex min-w-0 flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}>
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={fid} className="text-[13px] text-adm-soft">
            {f.label}
            {f.required ? <span className="text-steel"> · required</span> : null}
          </label>
          {isSlug && record && slugLocked ? (
            <button type="button" onClick={() => setSlugLocked(false)} className="text-[12px] text-link hover:underline">
              Change
            </button>
          ) : null}
        </div>
        {input}
        {error ? (
          <p id={noteId} className="text-[12px] text-danger">
            {error}
          </p>
        ) : limit ? (
          <p id={noteId} className="flex justify-between gap-3 text-[12px] text-adm-mute">
            <span className={over > 0 ? "text-adm-warn" : undefined}>{over > 0 ? `${over} over: ${limit.over}` : limit.note}</span>
            <span className="tabular-nums">
              {length} / {limit.max}
            </span>
          </p>
        ) : help ? (
          <p id={noteId} className={`text-[12px] leading-[1.45] ${isSlug && record && !slugLocked ? "text-adm-warn" : "text-adm-mute"}`}>
            {help}
          </p>
        ) : null}
      </div>
    );
  };

  const heading = values[model.titleField]?.trim() || (record ? "Untitled" : `New ${model.singular}`);
  const preview = model.slug === "projects";

  return (
    <div className={preview ? "xl:grid xl:grid-cols-[minmax(0,1fr)_300px]" : undefined}>
      <form
        ref={form}
        noValidate
        onSubmit={onSubmit}
        onChange={onChange}
        data-dirty={dirty || undefined}
        aria-label={`Edit ${model.singular}`}
        className="flex min-w-0 flex-col gap-6 px-5 pb-8 sm:px-8 lg:px-10"
      >
        <input type="hidden" name="_model" value={model.slug} />
        <input type="hidden" name="_id" value={id} />
        {model.fields.some((f) => f.name === "sort_order") ? <input type="hidden" name="sort_order" value={start.sort_order ?? "0"} /> : null}

        <header className="sticky top-0 z-10 -mx-5 flex flex-wrap items-center justify-between gap-3.5 border-b border-white/6 bg-page/85 px-5 py-4 backdrop-blur-xl sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10 lg:pt-[26px]">
          <div className="flex min-w-0 flex-col gap-1">
            <Link href={list} className="text-[13px] text-link lg:hidden">
              ‹ {model.label}
            </Link>
            <h1 className="truncate text-[26px] font-semibold tracking-[-0.02em] sm:text-[30px]">{heading}</h1>
            <span aria-live="polite" className={`text-[13px] ${status.tone}`}>
              {status.text}
            </span>
          </div>
          {/* The first button is the one Enter presses, so it's always the one that keeps the record where it is. */}
          <div className={`flex gap-2.5 ${canPublish && live ? "flex-row-reverse" : ""}`}>
            {!canPublish ? (
              <button type="submit" disabled={pending} className={button.primary}>
                {busy("save", "Save", "Saving…")}
              </button>
            ) : live ? (
              <>
                <button type="submit" name="published" value="on" disabled={pending} className={button.primary}>
                  {busy("publish", "Publish", "Publishing…")}
                </button>
                <button type="submit" name="published" value="" disabled={pending} title="Saves your edits and takes it off the site" className={button.ghost}>
                  {busy("draft", "Move to drafts", "Moving…")}
                </button>
              </>
            ) : (
              <>
                <button type="submit" name="published" value="" disabled={pending} className={button.ghost}>
                  {busy("draft", "Save draft", "Saving…")}
                </button>
                <button type="submit" name="published" value="on" disabled={pending} className={button.primary}>
                  {busy("publish", "Publish", "Publishing…")}
                </button>
              </>
            )}
          </div>
        </header>

        {state.error ? (
          <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[14px] text-danger">
            {state.error}
          </p>
        ) : null}

        {sectionsFor(model).map((s) => {
          const fields = s.fields.map((n) => model.fields.find((f) => f.name === n)).filter((f): f is Field => Boolean(f));
          if (!fields.length) return null;
          const grid = <div className="grid gap-4 sm:grid-cols-2">{fields.map(control)}</div>;
          if (!s.closed) {
            return (
              <fieldset key={s.title} className={`${well} m-0 flex min-w-0 flex-col gap-4 p-[22px]`}>
                <legend className="px-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-adm-mute">{s.title}</legend>
                {grid}
              </fieldset>
            );
          }
          const flagged = fields.some((f) => state.fieldErrors?.[f.name]);
          return (
            <details key={s.title} open={!record || flagged || undefined} className={`${well} group min-w-0`}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-[18px] px-[22px] py-[18px]">
                <span className="flex min-w-0 flex-col gap-[3px]">
                  <span className="text-[15px] font-medium">{s.title}</span>
                  <span className="text-[13px] text-adm-mute">{s.summary ?? fields.map((f) => f.label).join(" · ")}</span>
                </span>
                <span aria-hidden className="inline-flex h-9 items-center rounded-full border border-white/12 bg-card px-4 text-[14px]">
                  <span className="group-open:hidden">Open ›</span>
                  <span className="hidden group-open:inline">Close</span>
                </span>
              </summary>
              <div className="border-t border-white/7 p-[22px]">{grid}</div>
            </details>
          );
        })}
      </form>

      {preview ? (
        <aside aria-label="Live preview" className="px-5 pb-8 sm:px-8 xl:sticky xl:top-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:h-dvh xl:overflow-y-auto xl:border-l xl:border-white/8 xl:px-5 xl:pt-[30px]">
          <Preview values={values} dots={dots} />
        </aside>
      ) : null}

      {record ? (
        <form
          action={deleteRecord}
          onSubmit={(e) => {
            if (!confirm(`Delete this ${model.singular}? This can’t be undone.`)) e.preventDefault();
          }}
          className="mx-5 mb-14 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-6 sm:mx-8 lg:mx-10"
        >
          <input type="hidden" name="_model" value={model.slug} />
          <input type="hidden" name="_id" value={id} />
          <p className="text-[13px] text-adm-mute">{canPublish ? "To take it off the site but keep it, move it to drafts instead." : "Deleting can’t be undone."}</p>
          <PendingButton pendingText="Deleting…" className={button.danger}>
            Delete {model.singular}
          </PendingButton>
        </form>
      ) : null}
    </div>
  );
}
