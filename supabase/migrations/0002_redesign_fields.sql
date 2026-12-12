-- Fields added for the light MacBook redesign (see DESIGN.md). Additive only:
-- no existing column, policy, grant or function changes. Every new column is
-- nullable, so rows written before this migration keep working.
-- Existing RLS policies are table-wide ("for all"), so they already cover these columns.

alter table public.projects
  add column if not exists security_note text check (security_note is null or char_length(security_note) <= 500),
  add column if not exists award text check (award is null or char_length(award) <= 500),
  add column if not exists status_label text check (status_label is null or char_length(status_label) <= 500);

alter table public.experiences
  add column if not exists statement text check (statement is null or char_length(statement) <= 500),
  add column if not exists status_label text check (status_label is null or char_length(status_label) <= 500),
  add column if not exists image_url text check (image_url is null or image_url ~* '^https?://');
