-- 0004 (2026-11-28): least privilege for visitors, and nothing identifying kept longer than 24 hours.

-- 1) Visitors (anon) and signed-in users (authenticated) only need what RLS governs. TRUNCATE skips RLS entirely,
--    and TRIGGER / REFERENCES are schema changes; PostgREST never uses any of them.
revoke truncate, trigger, references on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke truncate, trigger, references on tables from anon, authenticated;

-- 2) Retention (the owner's choice: 24 hours, same as src/lib/retention.ts).
--    auth.audit_log_entries and auth.mfa_challenges store IP addresses; auth.sessions stores IP and user agent.
--    Deleting a session also revokes its refresh tokens, so the admin signs in again (password + TOTP) daily.
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

select cron.schedule(
  'purge-identifying-data-24h',
  '7 * * * *',
  $$
    delete from auth.audit_log_entries where created_at < now() - interval '24 hours';
    delete from auth.mfa_challenges where created_at < now() - interval '24 hours';
    delete from auth.sessions where created_at < now() - interval '24 hours';
  $$
);
