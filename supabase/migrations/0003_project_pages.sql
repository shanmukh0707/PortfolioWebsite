-- Case-study fields for the project pages (/projects/<slug>). Additive only, like 0002:
-- no existing column, policy, grant or function changes. Every new column is nullable,
-- so rows written before this migration keep working (the site falls back to the
-- built-in copy in src/lib/content.ts for any column that doesn't exist yet).
-- Existing RLS policies are table-wide ("for all"), so they already cover these columns.

alter table public.projects
  add column if not exists context text check (context is null or char_length(context) <= 500),
  add column if not exists my_role text check (my_role is null or char_length(my_role) <= 500),
  add column if not exists team text check (team is null or char_length(team) <= 500),
  add column if not exists problem text check (problem is null or char_length(problem) <= 10000),
  add column if not exists steps text[],
  add column if not exists stats text[],
  add column if not exists learnings text[];
