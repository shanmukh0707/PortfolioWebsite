import { cookies } from "next/headers";
import { SiteShell } from "@/components/site/SiteShell";
import { THEME_COOKIE, themeFrom } from "@/lib/theme";
import { getSiteContent } from "@/lib/data";
import "./manga.css";

export const dynamic = "force-dynamic";

/**
 * The public site's shell (smooth scrolling, the island and its map, the loader, the page transition, the
 * network field). It stays mounted across client navigations, so none of it restarts page to page.
 *
 * Pages render whole on the server (no streaming boundary), so visitors and crawlers without script get all of it;
 * the <noscript> rule keeps the loader (which only script can open) out of their way. The wrapper carries the theme
 * from its cookie, so the first paint is already right; it's `display: contents`.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const theme = themeFrom((await cookies()).get(THEME_COOKIE)?.value);
  const s = (await getSiteContent()).settings;
  return (
    <div className="site" data-theme={theme}>
      <noscript>
        <style>{".gate{display:none!important}"}</style>
      </noscript>
      <SiteShell
        header={{
          name: s.hero_name || s.name,
          email: s.email,
          year: new Date().getFullYear(),
          resumeUrl: s.resume_url || undefined,
          github: s.github_url || undefined,
          linkedin: s.linkedin_url || undefined,
        }}
      >
        {children}
      </SiteShell>
    </div>
  );
}
