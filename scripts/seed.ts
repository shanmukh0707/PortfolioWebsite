/**
 * Pushes the starter content from src/lib/content.ts into Supabase.
 * Needs a Supabase secret key stored as SUPABASE_SERVICE_ROLE_KEY (docs/SECRETS.md); server-side only, never expose it.
 *   npm run seed
 * Safe to re-run: rows are upserted by slug/key. Anything you edited in /admin is overwritten
 * for those rows, so run it once and then use the admin panel.
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { experiences, projects, settings, skillGroups } from "../src/lib/content";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Store NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first: npm run secrets -- set NAME (docs/SECRETS.md).");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

async function upsert(table: string, rows: object[], onConflict: string) {
  const { error } = await supabase.from(table).upsert(rows, { onConflict });
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`${table}: ${rows.length} rows`);
}

(async () => {
  await upsert("settings", settings, "key");
  await upsert("projects", projects, "slug");
  await upsert("experiences", experiences, "slug");
  await upsert("skill_groups", skillGroups, "slug");
  console.log("Done. Open /admin to edit.");
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
