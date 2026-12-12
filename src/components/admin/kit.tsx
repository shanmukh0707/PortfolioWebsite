/** Shared look for the admin panel: grouped cards on the page black, Apple blue for the one main action. */

export const card = "rounded-[18px] border border-white/7 bg-adm-card";
export const well = "rounded-[18px] border border-white/8 bg-adm-well";
const control = "w-full rounded-[10px] border px-3 text-[15px] outline-none transition-colors placeholder:text-steel aria-[invalid=true]:border-danger";
export const field = `${control} border-white/12 bg-page text-ink focus:border-link`;
/** A field you have to unlock first (a saved record's slug). */
export const locked = `${control} border-white/8 bg-adm-card text-adm-mute focus:border-white/20`;
export const button = {
  primary:
    "inline-flex h-10 items-center justify-center rounded-full bg-cta px-5 text-[14px] font-medium text-white transition-colors hover:bg-cta-hover disabled:opacity-60",
  ghost:
    "inline-flex h-10 items-center justify-center rounded-full border border-white/22 px-[18px] text-[14px] text-ink transition-colors hover:border-white/40 disabled:opacity-60",
  danger:
    "inline-flex h-10 items-center justify-center rounded-full border border-danger/35 px-[18px] text-[14px] text-danger transition-colors hover:bg-danger/10 disabled:opacity-60",
};

export function GroupTitle({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="text-[12px] font-semibold uppercase tracking-[0.08em] text-adm-mute">
      {children}
    </h2>
  );
}

/** One row of a grouped card: a label, a line under it, and whatever sits on the right. */
export function Row({ title, detail, children, dot }: { title: React.ReactNode; detail?: React.ReactNode; children?: React.ReactNode; dot?: "warn" | "info" }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-white/7 px-5 py-[18px] last:border-b-0">
      {dot ? <span aria-hidden className={`size-2 shrink-0 rounded-full ${dot === "warn" ? "bg-adm-warn" : "bg-link"}`} /> : null}
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-[3px]">
        <span className="text-[15px] font-medium">{title}</span>
        {detail ? <span className="text-[13px] leading-[1.45] text-adm-mute">{detail}</span> : null}
      </div>
      {children}
    </div>
  );
}
