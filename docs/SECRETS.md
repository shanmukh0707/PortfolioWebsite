# Secrets

Nothing secret lives in this folder. This page is the one place that says where secrets do live and how to handle them.

## Where they live

| Where | What |
| --- | --- |
| Your Mac | The login Keychain, service `dev.shan-portfolio.env`, one item per variable in `.env.example`. Keychain Access → search "shan-portfolio" shows them. |
| The host (Cloudflare) | Only the three `NEXT_PUBLIC_*` values, as **build** variables if you build there; they're baked into the bundle at build time. Never `SUPABASE_SERVICE_ROLE_KEY`. |
| Git | Nothing secret. `.env*` (except `.env.example`), `.dev.vars*`, `.venv/`, `venv/` and build output are ignored, and gitleaks checks every commit and pull request. |

`npm run dev`, `build`, `start` and `seed` load the values through `scripts/secrets.sh run`, for that process only. They get the `NEXT_PUBLIC_*` values; only `seed` also gets `SUPABASE_SERVICE_ROLE_KEY`. A variable already set in your environment wins. Without a Keychain (CI, Cloudflare) the script just runs the command.

Why not `.env.local` or a venv: both are plaintext files in the project folder, so they get zipped, synced, indexed and backed up with it. A venv isn't covered by `.gitignore` by default, and gitleaks' default rules skip venv `lib/` folders. The Keychain is encrypted at rest and lives outside the folder. Its limit: while you're logged in, any program running as you can ask for these items.

## Commands

- `npm run secrets -- set NAME`: store or replace a value (paste it twice, hidden). It's checked before it's saved, so a half-paste or the wrong thing copied changes nothing.
- `npm run secrets -- set NAME --clipboard`: the same, read straight from the clipboard (copy it first); the clipboard is cleared afterwards
- `npm run secrets -- list`: which names are stored (never the values)
- `npm run secrets -- rm NAME`: delete one
- `gitleaks dir . --redact`: full local scan (save reports outside the repo, or keep `--redact`)

## Rotating

**Supabase publishable key** (`NEXT_PUBLIC_SUPABASE_ANON_KEY`). It's public by design, so rotate it after a leak, or once a year:
1. Supabase → Project Settings → API Keys → create a new publishable key.
2. Copy it, then run `npm run secrets -- set NEXT_PUBLIC_SUPABASE_ANON_KEY --clipboard`. Restart `npm run dev`, or rebuild.
3. Check that the site shows live content, then delete the old key in the dashboard and redeploy (the key is baked into the build).

**Supabase secret key** (`sb_secret_…`, stored as `SUPABASE_SERVICE_ROLE_KEY`): only create one to seed. Afterwards, delete it in the dashboard and run `npm run secrets -- rm SUPABASE_SERVICE_ROLE_KEY`.

**Legacy `anon` / `service_role` JWT keys**: on the same API Keys page, disable them once "last used" shows they get no traffic. You can turn them back on.

**Next.js build keys** (preview mode and Server Actions encryption, generated in `.next/` by every build): `rm -rf .next && npm run build`.

## Guardrails

- **Pre-commit**: `.githooks/pre-commit` runs `gitleaks git --pre-commit --staged --redact`, which is the current form of `gitleaks protect --staged`. `npm install` turns it on with `git config core.hooksPath .githooks`. If you ever bypass it with `--no-verify`, rotate whatever went in.
- **CI**: `.github/workflows/gitleaks.yml` scans each pull request's new commits, and the full history on every push to `main`. Make the `gitleaks` check required (Settings → Rules → Rulesets) so a leak blocks the merge.
- **Config**: `.gitleaks.toml` keeps every default rule. It adds two narrow allowlists: Next.js's own key lines in its build files, and SHA-256 lines in `docs/forge-fidelity/security-baseline.json`. Never allowlist a real credential. Remove it and rotate it instead.

## If a secret is ever committed

1. Rotate it first. If it was pushed, treat it as public no matter what you do next.
2. `brew install git-filter-repo`. Then, in a fresh clone, either:
   - drop the whole file: `git filter-repo --invert-paths --path .env.local`
   - or replace the value: `git filter-repo --replace-text ../replace.txt`, where that file holds `the-secret==>REDACTED`. Delete that file afterwards.
3. filter-repo removes `origin`, so add it back, then run `git push --force --all && git push --force --tags`. Collaborators must re-clone. GitHub can keep showing old commits in cached pull request views; GitHub Support can purge them.
4. Confirm with `gitleaks git --redact`.
