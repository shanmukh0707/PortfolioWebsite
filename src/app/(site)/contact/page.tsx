import type { Metadata } from "next";
import { getSiteContent } from "@/lib/data";
import { Contact } from "@/components/manga/Contact";
import { ContactForm } from "@/components/manga/ContactForm";
import { SectionHead } from "@/components/manga/Title";
import { Footer } from "@/components/manga/shell/Footer";
import { copy } from "@/components/manga/copy";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact",
  description: "Email, résumé and a contact card for Shanmukh Chavvakula, cybersecurity student at Kennesaw State.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const s = (await getSiteContent()).settings;
  const name = s.hero_name || s.name;
  return (
    <>
      <main id="main" className="contact">
        <section className="m-sec contact-sec contact-top" data-chapter="5|Contact" aria-labelledby="contact-title">
          <Contact email={s.email} availability={s.availability} detail={s.availability_detail} github={s.github_url || undefined} linkedin={s.linkedin_url || undefined} resumeUrl={s.resume_url || undefined} page />
        </section>
        <section id="write" className="m-sec contact-write" data-chapter="5|Message" aria-labelledby="write-title">
          <div className="m-wrap">
            <SectionHead no={1} label="Message" id="write-title" title={copy.contact.formTitle} sub={copy.contact.formBody} />
            <ContactForm name={name} email={s.email} location={s.location} github={s.github_url || undefined} linkedin={s.linkedin_url || undefined} />
          </div>
        </section>
      </main>
      <Footer name={name} email={s.email} year={new Date().getFullYear()} resumeUrl={s.resume_url || undefined} github={s.github_url || undefined} linkedin={s.linkedin_url || undefined} />
    </>
  );
}
