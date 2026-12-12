import Link from "next/link";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { ProbeToggle } from "@/components/net/ProbeToggle";
import { copy } from "../copy";

export type FooterProps = { name: string; email: string; year: number; resumeUrl?: string; github?: string; linkedin?: string };

/** The page's close: the pages and profiles, the two switches, and the credit line. */
export function Footer({ name, email, year, resumeUrl, github, linkedin }: FooterProps) {
  const ext = { target: "_blank", rel: "noreferrer" } as const;
  return (
    <footer className="foot">
      <div className="m-wrap foot-in">
        <nav className="foot-nav" aria-label="Footer">
          <ul>
            <li>
              <Link href="/specs" data-slash={copy.footer.specs}>
                {copy.footer.specs}
              </Link>
            </li>
            <li>
              <Link href="/contact" data-slash={copy.footer.contact}>
                {copy.footer.contact}
              </Link>
            </li>
            {resumeUrl ? (
              <li>
                <a href={resumeUrl} download>
                  {copy.footer.resume}
                </a>
              </li>
            ) : null}
            <li>
              <a href={`mailto:${email}`}>{copy.footer.email}</a>
            </li>
            {github ? (
              <li>
                <a href={github} {...ext}>
                  GitHub
                </a>
              </li>
            ) : null}
            {linkedin ? (
              <li>
                <a href={linkedin} {...ext}>
                  LinkedIn
                </a>
              </li>
            ) : null}
          </ul>
        </nav>
        <div className="foot-row">
          <div className="foot-switches">
            <ThemeToggle className="foot-switch" />
            <ProbeToggle className="foot-switch foot-probe" />
          </div>
          <p className="foot-legal">
            © {year} {name}
          </p>
        </div>
      </div>
    </footer>
  );
}
