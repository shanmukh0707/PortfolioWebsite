import Link from "next/link";
import type { Project } from "@/lib/content";
import { canonicalSlug } from "@/lib/slugs";
import { projectMedia } from "./media";
import { parseStats } from "./types";
import { Footer } from "../manga/shell/Footer";
import { copy, pad2 } from "../manga/copy";

type Props = { project: Project; next: Project | null; settings: Record<string, string>; fileId: string; index: number; nextFileId: string };

/**
 * A project's case study, told like the reference site's story pages: the capture fills the opening screen and fades
 * into the smoke under the title; then centred passages (the problem, how it works, the numbers, how it's protected,
 * the credits, the build's screenshots, what I learned), ending on the next project as a blood-red scene that floods
 * up behind a torn ink edge.
 */
export function ProjectPage({ project: p, next, settings, fileId, index }: Props) {
  const stats = parseStats(p.stats);
  const media = projectMedia(canonicalSlug(p.slug));
  const hero = media.find((m) => m.wide);
  const shots = media.filter((m) => !m.wide);
  const status = p.award || p.status_label || (p.link_url ? "Live" : p.year) || null;
  const guards = p.highlights?.length ? p.highlights : p.security_note ? [p.security_note.replace(/`/g, "")] : [];
  const ext = { target: "_blank", rel: "noreferrer" } as const;
  const name = settings.hero_name || settings.name;

  return (
    <>
      <main id="main" className="chap">
        <header id="chapter" className="chap-head" data-chapter={`${index + 1}|${p.title}`}>
          {hero ? (
            // eslint-disable-next-line @next/next/no-img-element -- pre-encoded capture, cropped by CSS
            <img className="chap-art" src={hero.src} alt={hero.alt} width={2560} height={1656} fetchPriority="high" decoding="async" />
          ) : null}
          <div className="chap-plate m-wrap">
            <Link href="/#work" className="chap-back" data-slash={copy.chapter.back}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <path d="M14 8H3M7.5 3.5 3 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              </svg>
              {copy.chapter.back}
            </Link>
            <p className="m-label" data-reveal="rise">
              <span className="num">{pad2(index + 1)}</span>
              <span>{p.context || p.year}</span>
            </p>
            <h1 className="chap-title" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
              {p.title}
            </h1>
            <span className="m-rule" data-reveal="draw" aria-hidden="true" />
            <p className="chap-tagline" data-reveal="rise" style={{ "--i": 2 } as React.CSSProperties}>
              {p.tagline}
            </p>
            <dl className="chap-meta" data-reveal="rise" style={{ "--i": 3 } as React.CSSProperties}>
              {status ? (
                <div>
                  <dt>Status</dt>
                  <dd>{status}</dd>
                </div>
              ) : null}
              {fileId ? (
                <div>
                  <dt>File</dt>
                  <dd className="num">{fileId}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </header>

        <div className="m-wrap chap-body">
          <section className="chap-lead" aria-label="Overview">
            <p className="chap-desc" data-reveal="rise">
              {p.description}
            </p>
            {p.link_url || p.repo_url ? (
              <div className="actions" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
                {p.link_url ? (
                  <a href={p.link_url} className="m-btn" {...ext}>
                    {copy.chapter.visit}
                    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                      <path d="M5 3h8v8M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : null}
                {p.repo_url ? (
                  <a href={p.repo_url} className="m-ghost" {...ext}>
                    {copy.chapter.source}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>

          {p.problem ? (
            <section className="chap-part" aria-labelledby="chap-problem">
              <h2 id="chap-problem" className="m-label" data-reveal="rise">
                {copy.chapter.problem}
              </h2>
              <p className="chap-big" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
                {p.problem}
              </p>
            </section>
          ) : null}

          {p.steps?.length ? (
            <section className="chap-part" aria-labelledby="chap-how">
              <h2 id="chap-how" className="m-label" data-reveal="rise">
                {copy.chapter.how}
              </h2>
              <ol className="steps">
                {p.steps.map((s, i) => (
                  <li key={i} data-reveal="rise" style={{ "--i": Math.min(i, 3) } as React.CSSProperties}>
                    <span className="steps-no num" aria-hidden="true">
                      {pad2(i + 1)}
                    </span>
                    <p>{s}</p>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {stats.length ? (
            <section className="chap-part" aria-labelledby="chap-numbers">
              <h2 id="chap-numbers" className="m-label" data-reveal="rise">
                {copy.chapter.numbers}
              </h2>
              <dl className="facts facts-big">
                {stats.map((s, i) => (
                  <div key={s.value + s.label} data-reveal="rise" style={{ "--i": Math.min(i, 3) } as React.CSSProperties}>
                    <dt>{s.label}</dt>
                    <dd className="num">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          {guards.length ? (
            <section className="chap-part" aria-labelledby="chap-counter">
              <h2 id="chap-counter" className="m-label" data-reveal="rise">
                {copy.chapter.counter}
              </h2>
              <div className="chain" data-reveal="chain" style={{ "--n": guards.length } as React.CSSProperties}>
                <ol>
                  {guards.map((g, i) => (
                    <li key={g} style={{ "--i": i } as React.CSSProperties}>
                      <span className="chain-dot" aria-hidden="true" />
                      {g}
                    </li>
                  ))}
                  <li className="chain-held" style={{ "--i": guards.length } as React.CSSProperties}>
                    <span className="chain-dot" aria-hidden="true" />
                    {copy.security.held}
                  </li>
                </ol>
              </div>
            </section>
          ) : null}

          {p.my_role || p.team || p.tech?.length ? (
            <section className="chap-part" aria-labelledby="chap-credits">
              <h2 id="chap-credits" className="m-label" data-reveal="rise">
                {copy.chapter.credits}
              </h2>
              <dl className="credits" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
                {p.my_role ? (
                  <div>
                    <dt>Me</dt>
                    <dd>{p.my_role}</dd>
                  </div>
                ) : null}
                {p.team ? (
                  <div>
                    <dt>Team</dt>
                    <dd>{p.team}</dd>
                  </div>
                ) : null}
                {p.tech?.length ? (
                  <div>
                    <dt>{copy.chapter.stack}</dt>
                    <dd>{p.tech.join(" · ")}</dd>
                  </div>
                ) : null}
              </dl>
            </section>
          ) : null}

          {shots.length ? (
            <section className="chap-part" aria-labelledby="chap-panels">
              <h2 id="chap-panels" className="m-label" data-reveal="rise">
                {copy.chapter.panels}
              </h2>
              <div className="shots">
                {shots.map((g, i) => (
                  <figure key={g.src} className="shot" data-tall={g.tall || undefined} data-reveal="rise" style={{ "--i": i % 3 } as React.CSSProperties}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- pre-encoded captures keep their own ratios */}
                    <img src={g.src} alt={g.alt} loading="lazy" decoding="async" />
                  </figure>
                ))}
              </div>
            </section>
          ) : null}

          {p.learnings?.length ? (
            <section className="chap-part" aria-labelledby="chap-after">
              <h2 id="chap-after" className="m-label" data-reveal="rise">
                {copy.chapter.after}
              </h2>
              <ul className="points" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
                {p.learnings.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </section>
          ) : null}

        </div>

        {next ? (
          <nav className="chap-next" data-field="blood" aria-label={copy.chapter.next}>
            <Link href={`/projects/${canonicalSlug(next.slug)}`} className="chap-next-link" data-slash={next.title}>
              <span className="scene-ghost" aria-hidden="true">
                {next.title}
              </span>
              <span className="m-label">{copy.chapter.next}</span>
              <span className="chap-next-title">{next.title}</span>
              <span className="chap-next-line">{next.tagline}</span>
            </Link>
          </nav>
        ) : null}
      </main>
      <Footer name={name} email={settings.email} year={new Date().getFullYear()} resumeUrl={settings.resume_url || undefined} github={settings.github_url || undefined} linkedin={settings.linkedin_url || undefined} />
    </>
  );
}
