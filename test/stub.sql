-- Nachbau der Teile von Supabase, die schema.sql braucht (nur für Tests)
create role anon nologin; create role authenticated nologin; create role authenticator login noinherit password 'x';
grant anon, authenticated to authenticator;
create schema auth; grant usage on schema auth to anon, authenticated; grant usage on schema public to anon, authenticated;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, pw text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true),'')::jsonb->>'sub')::uuid $$;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
