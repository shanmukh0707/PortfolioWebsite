import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { settings as builtIn } from "@/lib/content";
import { attention, type ProjectRow, type SettingRow } from "@/lib/admin/attention";
import { JumpTo, type Jump } from "@/components/admin/JumpTo";
import { GroupTitle, Row, button, card } from "@/components/admin/kit";

const PLACES = [
  ["Projects", "The hero’s Action Button (title and my role), the Projects stage (event and tagline), and each /projects page."],
  ["Experience", "The cipher wheel’s chapters: role, organisation, period, highlights."],
  ["Skills", "Skills by layer: one row per group, filled from what each project used."],
  ["Site settings", "Hero copy, availability, the Security chapter’s four points, contact details."],
] as const;

type Named = { id: string; published: boolean };

function tally(rows: Named[], noun = "") {
  const drafts = rows.filter((r) => !r.published).length;
  return { live: rows.length - drafts, note: `${noun}published${drafts ? ` · ${drafts} ${drafts === 1 ? "draft" : "drafts"}` : ""}` };
}

export default async function AdminHome() {
  const supabase = await createClient();
  const [projects, experiences, skills, settings] = await Promise.all([
    supabase.from("projects").select("id,title,link_url,repo_url,my_role,published").order("sort_order"),
    supabase.from("experiences").select("id,role,organization,published").order("sort_order"),
    supabase.from("skill_groups").select("id,name,published").order("sort_order"),
    supabase.from("settings").select("id,key,value").order("key"),
  ]);
  const failed = [projects, experiences, skills, settings].find((r) => r.error)?.error;
  const p = (projects.data ?? []) as ProjectRow[];
  const e = (experiences.data ?? []) as (Named & { role: string; organization: string })[];
  const g = (skills.data ?? []) as (Named & { name: string })[];
  const s = (settings.data ?? []) as SettingRow[];

  const tiles = [
    { label: "Projects", href: "/admin/content/projects", ...tally(p) },
    { label: "Experience", href: "/admin/content/experience", ...tally(e) },
    { label: "Skills", href: "/admin/content/skills", ...tally(g, "groups ") },
    { label: "Site settings", href: "/admin/content/settings", live: s.length, note: s.length === 1 ? "key" : "keys" },
  ];
  const jumps: Jump[] = [
    ...p.map((r) => ({ href: `/admin/content/projects/${r.id}`, title: r.title, kind: "Project" })),
    ...e.map((r) => ({ href: `/admin/content/experience/${r.id}`, title: `${r.role} · ${r.organization}`, kind: "Experience" })),
    ...g.map((r) => ({ href: `/admin/content/skills/${r.id}`, title: r.name, kind: "Skills" })),
    ...s.map((r) => ({ href: `/admin/content/settings/${r.id}`, title: r.key, kind: "Setting" })),
  ];
  const notices = failed ? [] : attention(p, s, builtIn);

  return (
    <div className="flex max-w-[1100px] flex-col gap-9 px-5 pt-8 pb-16 sm:px-8 lg:px-14 lg:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[34px] font-semibold tracking-[-0.02em]">Overview</h1>
        <div className="flex flex-wrap items-center gap-3">
          <JumpTo items={jumps} />
          <Link href="/admin/content/projects/new" className={button.primary}>
            New project
          </Link>
        </div>
      </div>

      <section aria-labelledby="o-content" className="flex flex-col gap-3.5">
        <GroupTitle id="o-content">Content</GroupTitle>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
          {tiles.map((t) => (
            <Link key={t.href} href={t.href} className={`${card} flex flex-col gap-1.5 p-5 transition-colors hover:border-white/16`}>
              <span className="text-[14px] text-adm-soft">{t.label}</span>
              <span className="text-[32px] font-semibold tracking-[-0.02em] tabular-nums">{t.live}</span>
              <span className="text-[13px] text-adm-mute">{t.note}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="o-attention" className="flex flex-col gap-3.5">
        <GroupTitle id="o-attention">Needs attention</GroupTitle>
        <div className={`${card} overflow-hidden`}>
          {notices.map((n) => (
            <Row key={n.title} dot={n.tone} title={n.title} detail={n.detail}>
              {n.href ? (
                <Link href={n.href} className="text-[14px] text-link hover:underline">
                  {n.action} ›
                </Link>
              ) : null}
            </Row>
          ))}
          {failed ? (
            <Row dot="warn" title="Couldn’t read the database" detail={failed.message} />
          ) : (
            <Row
              dot="info"
              title="Database is live"
              detail="Supabase’s free tier pauses after about a week without visits; the site then serves the built-in content after a ~7 s wait."
            >
              <span className="text-[13px] text-adm-mute">Checked as this page loaded</span>
            </Row>
          )}
        </div>
      </section>

      <section aria-labelledby="o-where" className="flex flex-col gap-3.5">
        <GroupTitle id="o-where">Where each part shows up</GroupTitle>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
          {PLACES.map(([label, text]) => (
            <div key={label} className={`${card} flex flex-col gap-1.5 px-5 py-[18px]`}>
              <span className="text-[15px] font-medium">{label}</span>
              <span className="text-[13px] leading-[1.45] text-adm-mute">{text}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
