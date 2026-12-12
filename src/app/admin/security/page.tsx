import { createClient } from "@/lib/supabase/server";
import { MfaSetup } from "@/components/admin/MfaSetup";
import { removeFactor } from "./actions";
import { signOut } from "@/app/login/actions";
import { PendingButton } from "@/components/admin/PendingButton";
import { GroupTitle, Row, button, card } from "@/components/admin/kit";

const GUARDS = [
  ["Content Security Policy", "A fresh nonce per request; scripts without it don’t run."],
  ["Three checks on every change", "The request proxy, each server action and Postgres row level security all want a verified code."],
  ["Rate limits", "Sign-in and code attempts are limited here, and Supabase Auth adds its own per-IP limits."],
  ["Security headers", "Set once in next.config.ts for every page."],
] as const;

const on = "text-[13px] text-adm-note";

export default async function SecurityPage() {
  const supabase = await createClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const verified = (factors?.totp ?? []).filter((f) => f.status === "verified");
  const strong = aal?.currentLevel === "aal2";

  return (
    <div className="flex max-w-[980px] flex-col gap-8 px-5 pt-8 pb-16 sm:px-8 lg:px-14 lg:pt-10">
      <div className="flex flex-col gap-2">
        <h1 className="text-[34px] font-semibold tracking-[-0.02em]">Security</h1>
        <p className="text-[15px] leading-normal text-adm-mute">Two-step verification is required for every admin account. Nothing here can be edited without it.</p>
      </div>

      <section aria-labelledby="s-signin" className="flex flex-col gap-3.5">
        <GroupTitle id="s-signin">Signing in</GroupTitle>
        <div className={`${card} overflow-hidden`}>
          <Row title="Password and an authenticator code" detail="Both, every time. Without the code an account can’t reach the panel.">
            <span className={on}>Required</span>
          </Row>
          {verified.map((f) => (
            <Row key={f.id} title={f.friendly_name || "Authenticator app"} detail={`Added ${new Date(f.created_at).toLocaleDateString()}`}>
              <span className={on}>On</span>
              {strong ? (
                <form action={removeFactor}>
                  <input type="hidden" name="factorId" value={f.id} />
                  <PendingButton pendingText="Removing…" className={button.ghost}>
                    Remove
                  </PendingButton>
                </form>
              ) : null}
            </Row>
          ))}
          <Row title="Admins only" detail="A signed-in account that isn’t on the admin list sees “This account isn’t an admin”.">
            <span className={on}>Enforced</span>
          </Row>
        </div>
        {verified.length ? (
          <p className="px-1 text-[13px] text-adm-mute">Removing your only app immediately locks the admin until you set up a new one.</p>
        ) : (
          <div className={`${card} p-5`}>
            <h2 className="text-[17px] font-semibold">Set up an authenticator app</h2>
            <p className="mt-2 text-[15px] leading-normal text-adm-mute">
              Use 1Password, Bitwarden, Google Authenticator, or any TOTP app. Scan the code, then enter the 6 digits it shows.
            </p>
            <MfaSetup />
          </div>
        )}
      </section>

      <section aria-labelledby="s-guards" className="flex flex-col gap-3.5">
        <GroupTitle id="s-guards">Guards on every request</GroupTitle>
        <div className="grid gap-3 sm:grid-cols-2">
          {GUARDS.map(([title, text]) => (
            <div key={title} className={`${card} flex flex-col gap-1.5 px-5 py-[18px]`}>
              <span className="text-[15px] font-medium">{title}</span>
              <span className="text-[13px] leading-[1.45] text-adm-mute">{text}</span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="s-session" className="flex flex-col gap-3.5">
        <GroupTitle id="s-session">This session</GroupTitle>
        <div className={card}>
          <Row title="This browser" detail={`Signed in as ${user?.email ?? "you"} · ${strong ? "verified with your authenticator" : "code not verified yet"}`}>
            <form action={signOut}>
              <PendingButton pendingText="Signing out…" className={button.ghost}>
                Sign out
              </PendingButton>
            </form>
          </Row>
        </div>
      </section>
    </div>
  );
}
