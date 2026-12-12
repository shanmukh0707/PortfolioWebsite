/**
 * How long anything that identifies a person may live, chosen by the owner: 24 hours. It covers the auth cookies
 * (env.ts), the theme cookie (theme.ts) and, in the database, login logs, MFA challenges and sessions
 * (supabase/migrations/0004_least_privilege_and_retention.sql uses the same 24 hours).
 */
export const RETENTION_SECONDS = 60 * 60 * 24;
