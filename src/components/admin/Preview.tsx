import { canonicalSlug } from "@/lib/slugs";
import { stageFor } from "@/components/stage/stage-config";
import { GroupTitle } from "./kit";

// Same as the project page's.
function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "site";
  }
}

function Frame({ label, className, style, children }: { label: string; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  return (
    <figure className="m-0 overflow-hidden rounded-[20px] border border-white/8 bg-page">
      <figcaption className="border-b border-white/6 px-3.5 py-2.5 text-[12px] text-adm-mute">{label}</figcaption>
      <div className={className} style={style}>
        {children}
      </div>
    </figure>
  );
}

/** A project as the site will show it, redrawn on every keystroke: the hero's Action Button, its chapter in Projects, the page's buttons. */
export function Preview({ values, dots }: { values: Record<string, string>; dots: { count: number; index: number } }) {
  const a = stageFor(canonicalSlug(values.slug ?? "")).accent;
  const title = values.title?.trim() || "Untitled";
  const line = values.my_role?.trim() || values.tagline?.trim();
  const link = values.link_url?.trim();
  const repo = values.repo_url?.trim();

  return (
    <div className="flex flex-col gap-4">
      <GroupTitle>Live preview</GroupTitle>
      <Frame
        label="Homepage · Action Button"
        className="flex flex-col items-center gap-3.5 px-[18px] pt-7 pb-6"
        style={{
          background: `radial-gradient(ellipse 60% 55% at 50% 30%, color-mix(in srgb, ${a} 22%, transparent), transparent 70%), linear-gradient(90deg, #050506, #1a1a1d 24%, #0d0d0f 50%, #1a1a1d 76%, #050506)`,
        }}
      >
        <span
          aria-hidden
          className="h-[118px] w-[58px] rounded-full border-[3px] transition-[background,box-shadow] duration-500"
          style={{
            borderColor: `color-mix(in oklab, ${a}, #000 42%)`,
            background: `radial-gradient(ellipse 75% 62% at 50% 46%, color-mix(in oklab, ${a}, #fff 28%), ${a} 64%, color-mix(in oklab, ${a}, #000 22%))`,
            boxShadow: `0 0 48px color-mix(in srgb, ${a} 50%, transparent)`,
          }}
        />
        <span aria-hidden className="flex gap-1.5">
          {Array.from({ length: dots.count }, (_, i) => (
            <span key={i} className={`size-1.5 rounded-full ${i === dots.index ? "bg-white" : "bg-white/30"}`} />
          ))}
        </span>
        <span className="text-center text-[22px] font-semibold tracking-[-0.02em]">{title}</span>
        {line ? <span className="max-w-[300px] text-center text-[13px] leading-[1.45] text-adm-mute">{line}</span> : null}
      </Frame>

      <Frame label="Homepage · Projects caption" className="flex flex-col gap-1.5 px-[18px] py-5">
        {values.context?.trim() ? <span className="text-[12px] text-adm-mute">{values.context}</span> : null}
        <span className="text-[20px] font-semibold tracking-[-0.02em]">{title}</span>
        <span className="text-[14px] leading-[1.45] text-adm-soft">{values.tagline}</span>
      </Frame>

      <Frame label="Project page · buttons" className="flex flex-wrap items-center gap-2.5 p-[18px]">
        {link ? <span className="inline-flex h-[34px] items-center rounded-full bg-cta px-3.5 text-[13px] text-white">Visit {hostOf(link)} ↗</span> : null}
        {repo ? <span className="inline-flex h-[34px] items-center rounded-full border border-white/30 px-3.5 text-[13px]">View source ↗</span> : null}
        {!link && !repo ? <span className="text-[13px] text-adm-mute">No buttons: add a live or source link.</span> : null}
      </Frame>
    </div>
  );
}
