import { canonicalSlug, getSiteContent } from "@/lib/data";
import { skillRows } from "@/lib/skill-proof";
import { writeupIds } from "@/lib/dossier";
import { accentFor } from "@/lib/accents";
import { buildStack } from "@/components/skills/stack-model";
import { Hero } from "@/components/manga/Hero";
import { Intro } from "@/components/manga/Intro";
import { Work } from "@/components/manga/Work";
import { Security } from "@/components/manga/Security";
import { SurfacePanel } from "@/components/manga/SurfacePanel";
import { Experience } from "@/components/manga/Experience";
import { Contact } from "@/components/manga/Contact";
import { Footer } from "@/components/manga/shell/Footer";
import { beats, experienceFrom, nameLines, practicesFrom, workFrom } from "@/components/manga/model";
import { copy } from "@/components/manga/copy";

export const dynamic = "force-dynamic";

export default async function Home() {
  const content = await getSiteContent();
  const s = content.settings;
  const projects = content.projects.map((p) => ({ ...p, slug: canonicalSlug(p.slug) }));
  const fileIds = writeupIds(projects.map((p) => ({ slug: p.slug, year: p.year, context: p.context })));
  const model = buildStack(
    skillRows(content.skillGroups, content.projects),
    projects.map((p) => ({ slug: p.slug, title: p.title, accent: accentFor(p.slug), tech: p.tech, year: p.year, fileId: fileIds.get(p.slug) })),
    content.experiences
      .filter((e) => e.kind === "work" || e.kind === "research")
      .map((e) => ({
        slug: e.slug,
        role: e.role,
        organization: e.organization,
        text: [e.summary, e.statement ?? "", ...e.highlights].join(" "),
        stack: (s[`stack_${e.slug}`] ?? "")
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean),
      })),
  );

  const name = s.hero_name || s.name;
  const experience = experienceFrom(content.experiences);
  const resumeUrl = s.resume_url || undefined;
  const story = beats(s.hero_copy ?? "");

  return (
    <>
      <main id="main">
        <Hero lines={nameLines(name)} headline={s.hero_headline || "Secure by design."} intro={story[0] ?? ""} resumeUrl={resumeUrl} />
        <Intro build={story[1] ?? copy.intro.build} brk={story[2] ?? copy.intro.brk} />
        <Work items={projects.map((p) => workFrom(p, fileIds.get(p.slug) ?? ""))} />
        <Security items={practicesFrom(s, projects, experience.map((v) => v.slug))} />
        {model.layers.length && model.columns.length ? <SurfacePanel model={model} /> : null}
        <Experience items={experience} />
        <section id="contact" className="m-sec contact-sec" data-chapter={`5|${copy.chapters[5].label}`} aria-labelledby="contact-title">
          <Contact email={s.email} availability={s.availability} detail={s.availability_detail} github={s.github_url || undefined} linkedin={s.linkedin_url || undefined} resumeUrl={resumeUrl} />
        </section>
      </main>
      <Footer name={name} email={s.email} year={new Date().getFullYear()} resumeUrl={resumeUrl} github={s.github_url || undefined} linkedin={s.linkedin_url || undefined} />
    </>
  );
}
