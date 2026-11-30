-- Mimic the Supabase roles and default grants before the migration runs.
create role anon nologin;
create role authenticated nologin;
create role authenticator login noinherit;
grant anon, authenticated to authenticator;
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables    to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;

-- A minimal stand-in for the Supabase Storage schema. The migration registers the public
-- `images` bucket; no Storage policies are added anywhere, so the bucket stays read-only
-- for the app. A plain Postgres server has no storage schema of its own.
create schema storage;
create table storage.buckets (
  id     text primary key,
  name   text,
  public boolean
);
