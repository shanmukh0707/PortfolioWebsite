import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { models } from "@/lib/admin/models";
import { settings as builtIn } from "@/lib/content";
import { signOut } from "@/app/login/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import { PendingButton } from "@/components/admin/PendingButton";
import { button } from "@/components/admin/kit";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const NAME = builtIn.find((s) => s.key === "name")?.value ?? "Admin";

function SetupNotice() {
  return (
    <div className="theme-admin min-h-dvh">
      <div className="mx-auto max-w-xl px-5 py-24">
      <h1 className="t-h2">Admin isn&apos;t configured yet</h1>
      <p className="t-body mt-4 text-muted">
        Set <code className="text-fg">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="text-fg">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, run the
        migration in <code className="text-fg">supabase/migrations</code>, then follow the README to create your admin user.
      </p>
      <p className="t-body mt-4 text-muted">The public site works without this and shows the built-in content.</p>
      </div>
    </div>
  );
}

function NotAdmin() {
  return (
    <div className="max-w-xl px-5 py-10 sm:px-10">
      <h1 className="text-[30px] font-semibold tracking-[-0.02em]">This account isn&apos;t an admin</h1>
      <p className="mt-3 text-[15px] leading-normal text-adm-mute">
        You&apos;re signed in, but your user id isn&apos;t in the <code className="text-ink">admins</code> table. Add it with the SQL in the README, then reload.
      </p>
      <form action={signOut} className="mt-6">
        <PendingButton pendingText="Signing out…" className={button.ghost}>
          Sign out
        </PendingButton>
      </form>
    </div>
  );
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabaseEnv()) return <SetupNotice />;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: adminRow } = await supabase.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  const isAdmin = Boolean(adminRow);

  // Rows per content type for the sidebar, drafts included.
  const types = Object.values(models);
  const counts = isAdmin
    ? await Promise.all(types.map(async (m) => (await supabase.from(m.table).select("*", { count: "exact", head: true })).count ?? undefined))
    : [];

  return (
    <div className="theme-admin min-h-dvh bg-page md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-3 border-b border-white/8 bg-adm-side px-3.5 pt-5 pb-3 md:sticky md:top-0 md:h-dvh md:gap-[22px] md:border-r md:border-b-0 md:pt-7 md:pb-6">
        <Link href="/admin" className="flex flex-col gap-0.5 px-3">
          <span className="text-[15px] font-semibold">{NAME}</span>
          <span className="text-[12px] text-adm-mute">Admin</span>
        </Link>
        {isAdmin ? (
          <AdminNav
            items={[{ href: "/admin", label: "Overview" }, ...types.map((m, i) => ({ href: `/admin/content/${m.slug}`, label: m.label, count: counts[i] }))]}
            tail={[{ href: "/admin/security", label: "Security" }]}
          />
        ) : null}
        <div className="mt-auto hidden flex-col gap-1 px-3 md:flex">
          <Link href="/" target="_blank" rel="noreferrer" className="text-[13px] text-link hover:underline">
            View site ↗
          </Link>
          <span className="truncate text-[12px] text-adm-mute" title={user.email ?? ""}>
            {user.email}
          </span>
        </div>
      </aside>
      <main className="min-w-0">{isAdmin ? children : <NotAdmin />}</main>
    </div>
  );
}
