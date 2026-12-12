import Link from "next/link";
import type { Experience, Project } from "@/lib/content";
import type { SiteContent } from "@/lib/data";
import { canonicalSlug } from "@/lib/slugs";
import { skillRows } from "@/lib/skill-proof";
import { parseStats } from "../project/types";
import { Footer } from "../manga/shell/Footer";
import { PrintButton } from "./PrintButton";

/** At most this many stack items per project line; the case study has the rest. */
const STACK = 6;

const strip = (s: string) => s.replace(/`/g, "");

function Row({ label, id, children }: { label: string; id?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id ? `${id}-label` : undefined} className="specs-row">
      <h2 id={id ? `${id}-label` : undefined} className="specs-label f-label">
        {label}
      </h2>
      <div className="specs-body">{children}</div>
    </section>
  );
}

function ProjectLine({ p, n }: { p: Project; n: number }) {
  const slug = canonicalSlug(p.slug);
  const [stat] = parseStats(p.stats);
  const stack = p.tech.slice(0, STACK);
  const more = p.tech.length - stack.length;
  const tag = p.award || p.status_label;
  return (
    <li id={`spec-${slug}`} className="specs-item">
      <p className="specs-item-head">
        <span aria-hidden className="specs-n font-mono">{n}</span>
        <Link href={`/projects/${slug}`} className="specs-item-title">
          {p.title}
        </Link>
        <span className="specs-meta">{p.context || p.year}</span>
        {tag ? <span className="specs-tag">{tag}</span> : null}
      </p>
      <p className="specs-text">{p.tagline}</p>
      <p className="specs-fine">
        {stack.join(" · ")}
        {more > 0 ? ` · and ${more} more` : ""}
        {stat ? (
          <>
            <span aria-hidden className="specs-sep">
              /
            </span>
            <span className="text-ink">{stat.value}</span> {stat.label}
          </>
        ) : null}
      </p>
    </li>
  );
}

function ExperienceLine({ e }: { e: Experience }) {
  return (
    <li className="specs-item">
      <p className="specs-item-head">
        <span className="specs-item-title">{e.role}</span>
        <span className="specs-meta">
          {e.organization}
          {e.period ? ` · ${e.period}` : ""}
        </span>
        {e.status_label ? <span className="specs-tag">{e.status_label}</span> : null}
      </p>
      <p className="specs-text">{e.summary}</p>
    </li>
  );
}

/**
 * Tech Specs: the whole site on one page, laid out like an Apple tech specs page (a label column and dense rows).
 * For a recruiter's 30 seconds; it prints to a single sheet. Projects are numbered so the skills can cite them.
 */
export function SpecsPage({ content }: { content: SiteContent }) {
  const s = content.settings;
  const projects = content.projects;
  const numbers = new Map(projects.map((p, i) => [canonicalSlug(p.slug), i + 1]));
  const rows = skillRows(content.skillGroups, projects);
  const exp = content.experiences.filter((e) => e.published !== false).sort((a, b) => a.sort_order - b.sort_order);
  const work = exp.filter((e) => e.kind === "work" || e.kind === "research");
  const activities = exp.filter((e) => e.kind === "activity");
  const education = exp.filter((e) => e.kind === "education");
  const credentials = exp.filter((e) => e.kind === "credential");
  const practices = [1, 2, 3, 4]
    .map((n) => ({ title: s[`security_${n}`] ?? "", detail: s[`security_${n}_detail`] ?? "", project: canonicalSlug((s[`security_${n}_project`] ?? "").trim()) }))
    .filter((p) => p.title);
  const name = s.hero_name || s.name;
  const links = [
    s.resume_url ? { href: s.resume_url, label: "Resume" } : null,
    s.github_url ? { href: s.github_url, label: "GitHub" } : null,
    s.linkedin_url ? { href: s.linkedin_url, label: "LinkedIn" } : null,
  ].filter((l): l is { href: string; label: string } => !!l);

  return (
    <>
      <main id="top" className="specs" data-chapter="0|Tech specs">
        <header className="specs-header">
          <h1 className="specs-title">Tech Specs</h1>
          <p className="specs-lede">{name}: everything on this site, on one page. It prints on a single sheet.</p>
          <div className="specs-actions">
            <PrintButton />
            {s.resume_url ? (
              <a href={s.resume_url} target="_blank" rel="noreferrer" className="m-ghost">
                Résumé
                <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                  <path d="M5 3h8v8M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}
          </div>
        </header>

        <div className="specs-rows">
          <Row label="At a glance" id="glance">
            <dl className="specs-facts">
              {s.title ? (
                <div>
                  <dt>Focus</dt>
                  <dd>{s.title}</dd>
                </div>
              ) : null}
              {s.degree || s.school ? (
                <div>
                  <dt>Studying</dt>
                  <dd>{[s.degree, s.school].filter(Boolean).join(", ")}</dd>
                </div>
              ) : null}
              {s.availability ? (
                <div>
                  <dt>Looking for</dt>
                  <dd>{s.availability}</dd>
                </div>
              ) : null}
              {s.location ? (
                <div>
                  <dt>Based in</dt>
                  <dd>{s.location}</dd>
                </div>
              ) : null}
              {s.email ? (
                <div>
                  <dt>Email</dt>
                  <dd>
                    <a href={`mailto:${s.email}`} className="text-link hover:underline">
                      {s.email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {links.length ? (
                <div>
                  <dt>Links</dt>
                  <dd className="specs-links">
                    {links.map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="text-link hover:underline">
                        {l.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Row>

          {projects.length ? (
            <Row label="Projects" id="projects">
              <ol className="specs-list specs-pair">
                {projects.map((p, i) => (
                  <ProjectLine key={p.slug} p={p} n={i + 1} />
                ))}
              </ol>
            </Row>
          ) : null}

          {work.length ? (
            <Row label="Experience" id="experience">
              <ul className="specs-list specs-pair">
                {work.map((e) => (
                  <ExperienceLine key={e.slug} e={e} />
                ))}
              </ul>
            </Row>
          ) : null}

          {activities.length ? (
            <Row label="Activities" id="activities">
              <ul className="specs-list specs-pair">
                {activities.map((e) => (
                  <ExperienceLine key={e.slug} e={e} />
                ))}
              </ul>
            </Row>
          ) : null}

          {education.length ? (
            <Row label="Education" id="education">
              <ul className="specs-list specs-pair">
                {education.map((e) => (
                  <ExperienceLine key={e.slug} e={e} />
                ))}
              </ul>
            </Row>
          ) : null}

          {credentials.length ? (
            <Row label="Credentials" id="credentials">
              <ul className="specs-list specs-pair">
                {credentials.map((e) => (
                  <li key={e.slug} className="specs-item">
                    <p className="specs-item-head">
                      <span className="specs-item-title">{e.role}</span>
                      <span className="specs-meta">
                        {e.organization} · {e.period}
                      </span>
                      {e.status_label ? <span className="specs-tag">{e.status_label}</span> : null}
                    </p>
                  </li>
                ))}
              </ul>
            </Row>
          ) : null}

          {practices.length ? (
            <Row label="Security" id="security">
              <ul className="specs-list specs-pair">
                {practices.map((p) => (
                  <li key={p.title} className="specs-item">
                    <p className="specs-item-head">
                      <span className="specs-item-title">{p.title}</span>
                      {p.project && numbers.has(p.project) ? (
                        <a href={`#spec-${p.project}`} className="specs-cite font-mono" aria-label={`Project ${numbers.get(p.project)}`}>
                          {numbers.get(p.project)}
                        </a>
                      ) : null}
                    </p>
                    <p className="specs-text">{strip(p.detail)}</p>
                  </li>
                ))}
              </ul>
            </Row>
          ) : null}

          {rows.length ? (
            <Row label="Skills" id="skills">
              <dl className="specs-skills">
                {rows.map((row) => (
                  <div key={row.slug}>
                    <dt>{row.name}</dt>
                    <dd>
                      {row.keys.map((k, i) => (
                        <span key={k.name} className="specs-skill">
                          {k.name}
                          {k.proof.map((pr) => {
                            const n = numbers.get(pr.slug);
                            return n ? (
                              <a key={pr.slug} href={`#spec-${pr.slug}`} className="specs-cite font-mono" aria-label={`used in ${pr.title}`}>
                                {n}
                              </a>
                            ) : null;
                          })}
                          {i < row.keys.length - 1 ? <span aria-hidden className="specs-dot"> · </span> : null}
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="specs-note">Numbers point to the projects above that used each skill.</p>
            </Row>
          ) : null}
        </div>
      </main>
      <Footer name={s.hero_name || s.name} email={s.email} year={new Date().getFullYear()} resumeUrl={s.resume_url || undefined} github={s.github_url || undefined} linkedin={s.linkedin_url || undefined} />
    </>
  );
}
