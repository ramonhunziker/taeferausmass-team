-- Täferausmass Team: Datenbank für Supabase.
-- Einmal im SQL-Editor ausführen. Nochmaliges Ausführen ist unschädlich, Daten bleiben erhalten.
--
-- Regeln, die hier (nicht nur im Programm) durchgesetzt werden:
--   * Ohne Login und ohne Freischaltung durch den Chef sieht niemand etwas.
--   * Das erste Konto wird Chef, alle weiteren sind Kollegen und warten auf die Freischaltung.
--   * Freigegebene Projekte sind für alle gesperrt, bis der Chef die Freigabe aufhebt.
--   * Gespeichert wird nur auf den Stand, den man gesehen hat (Versionsnummer).
--     So überschreibt niemand unbemerkt die Masse eines anderen.

create table if not exists public.profile (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  rolle text not null default 'kollege' check (rolle in ('chef','kollege')),
  aktiv boolean not null default false,
  erstellt timestamptz not null default now()
);

create sequence if not exists public.projekt_stand;

create table if not exists public.projekte (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  daten jsonb not null check (jsonb_typeof(daten) = 'object' and jsonb_typeof(daten->'surfaces') = 'array'
                              and octet_length(daten::text) < 8000000),
  erledigt jsonb not null default '{}'::jsonb,           -- Häkchen vom Zuschnitt
  version integer not null default 1,                    -- steigt bei jeder Änderung der Masse
  stand bigint not null default nextval('public.projekt_stand'), -- steigt bei jeder Änderung überhaupt
  status text not null default 'offen' check (status in ('offen','freigegeben')),
  freigegeben_von text,
  freigegeben_am timestamptz,
  geloescht boolean not null default false,
  geaendert_von uuid,
  geaendert_am timestamptz not null default now()
);

create table if not exists public.firma (
  id integer primary key default 1 check (id = 1),
  logo jsonb
);
insert into public.firma (id) values (1) on conflict do nothing;

-- Hilfsfunktionen
create or replace function public.ist_aktiv() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile where id = (select auth.uid()) and aktiv)
$$;

create or replace function public.ist_chef() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile where id = (select auth.uid()) and aktiv and rolle = 'chef')
$$;

-- Neues Konto: Profil anlegen. Das allererste wird Chef.
create or replace function public.neues_konto() returns trigger
language plpgsql security definer set search_path = '' as $$
declare erster boolean;
begin
  lock table public.profile in share row exclusive mode;
  erster := not exists (select 1 from public.profile);
  insert into public.profile (id, name, rolle, aktiv)
  values (new.id,
          left(coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1), 'Ohne Name'), 80),
          case when erster then 'chef' else 'kollege' end, erster);
  return new;
end $$;
drop trigger if exists neues_konto on auth.users;
create trigger neues_konto after insert on auth.users for each row execute function public.neues_konto();

-- Projekt speichern. p_version = Version, auf der die Änderung beruht (0 = neues Projekt).
create or replace function public.projekt_speichern(p_id text, p_daten jsonb, p_version integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare z public.projekte;
begin
  if not public.ist_aktiv() then raise exception 'Kein Zugriff' using errcode = '42501'; end if;
  if p_version = 0 then
    insert into public.projekte (id, daten, geaendert_von) values (p_id, p_daten, auth.uid())
    on conflict (id) do nothing returning * into z;
    if found then return jsonb_build_object('ok', true, 'zeile', to_jsonb(z)); end if;
  end if;
  select * into z from public.projekte where id = p_id for update;
  if not found then return jsonb_build_object('ok', false, 'grund', 'fehlt'); end if;
  if z.geloescht then return jsonb_build_object('ok', false, 'grund', 'geloescht', 'zeile', to_jsonb(z)); end if;
  if z.status = 'freigegeben' then return jsonb_build_object('ok', false, 'grund', 'gesperrt', 'zeile', to_jsonb(z)); end if;
  if z.version <> p_version then return jsonb_build_object('ok', false, 'grund', 'version', 'zeile', to_jsonb(z)); end if;
  update public.projekte set daten = p_daten, version = version + 1, stand = nextval('public.projekt_stand'),
         geaendert_von = auth.uid(), geaendert_am = now()
  where id = p_id returning * into z;
  return jsonb_build_object('ok', true, 'zeile', to_jsonb(z));
end $$;

-- Freigeben oder Freigabe aufheben, nur Chef. Freigegeben wird genau die Version, die er gesehen hat.
create or replace function public.projekt_freigeben(p_id text, p_version integer, p_frei boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare z public.projekte;
begin
  if not public.ist_chef() then raise exception 'Nur der Chef kann freigeben' using errcode = '42501'; end if;
  select * into z from public.projekte where id = p_id and not geloescht for update;
  if not found then return jsonb_build_object('ok', false, 'grund', 'fehlt'); end if;
  if z.version <> p_version then return jsonb_build_object('ok', false, 'grund', 'version', 'zeile', to_jsonb(z)); end if;
  update public.projekte set
    status = case when p_frei then 'freigegeben' else 'offen' end,
    freigegeben_von = case when p_frei then (select name from public.profile where id = auth.uid()) end,
    freigegeben_am = case when p_frei then now() end,
    stand = nextval('public.projekt_stand')
  where id = p_id returning * into z;
  return jsonb_build_object('ok', true, 'zeile', to_jsonb(z));
end $$;

-- Häkchen beim Zuschneiden, nur bei freigegebenen Projekten
create or replace function public.projekt_haken(p_id text, p_an text[], p_aus text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare z public.projekte;
begin
  if not public.ist_aktiv() then raise exception 'Kein Zugriff' using errcode = '42501'; end if;
  update public.projekte set
    erledigt = (erledigt - coalesce(p_aus, '{}'))
               || coalesce((select jsonb_object_agg(k, 1) from unnest(p_an) k), '{}'::jsonb),
    stand = nextval('public.projekt_stand')
  where id = p_id and status = 'freigegeben' and not geloescht returning * into z;
  if not found then return jsonb_build_object('ok', false, 'grund', 'nicht_frei'); end if;
  return jsonb_build_object('ok', true, 'zeile', to_jsonb(z));
end $$;

-- Löschen, nur Chef. Die Daten bleiben in der Datenbank und können zurückgeholt werden.
create or replace function public.projekt_loeschen(p_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ist_chef() then raise exception 'Nur der Chef kann löschen' using errcode = '42501'; end if;
  update public.projekte set geloescht = true, stand = nextval('public.projekt_stand'),
         geaendert_von = auth.uid(), geaendert_am = now() where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

-- Kollegen freischalten, sperren oder zum Chef machen, nur Chef. Sich selbst kann man nicht ändern.
create or replace function public.mitglied_setzen(p_id uuid, p_aktiv boolean, p_rolle text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ist_chef() then raise exception 'Nur der Chef kann das ändern' using errcode = '42501'; end if;
  if p_id = auth.uid() then raise exception 'Das eigene Konto kann nicht geändert werden' using errcode = '42501'; end if;
  update public.profile set aktiv = p_aktiv, rolle = p_rolle where id = p_id;
  return jsonb_build_object('ok', found);
end $$;

create or replace function public.firma_logo(p_logo jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ist_chef() then raise exception 'Nur der Chef kann das ändern' using errcode = '42501'; end if;
  if octet_length(p_logo::text) > 1000000 then raise exception 'Logo zu gross'; end if;
  update public.firma set logo = p_logo where id = 1;
  return jsonb_build_object('ok', true);
end $$;

-- Rechte: lesen nur über die Regeln unten, schreiben nur über die Funktionen oben.
alter table public.profile  enable row level security;
alter table public.projekte enable row level security;
alter table public.firma    enable row level security;

revoke all on public.profile, public.projekte, public.firma from anon, authenticated, public;
revoke all on sequence public.projekt_stand from anon, authenticated, public;
grant select on public.profile, public.projekte, public.firma to authenticated;

drop policy if exists lesen on public.profile;
create policy lesen on public.profile for select to authenticated using (id = (select auth.uid()) or (select public.ist_aktiv()));
drop policy if exists lesen on public.projekte;
create policy lesen on public.projekte for select to authenticated using ((select public.ist_aktiv()));
drop policy if exists lesen on public.firma;
create policy lesen on public.firma for select to authenticated using ((select public.ist_aktiv()));

revoke execute on function public.ist_aktiv(), public.ist_chef(), public.neues_konto(),
  public.projekt_speichern(text,jsonb,integer), public.projekt_freigeben(text,integer,boolean),
  public.projekt_haken(text,text[],text[]), public.projekt_loeschen(text),
  public.mitglied_setzen(uuid,boolean,text), public.firma_logo(jsonb) from public, anon, authenticated;
grant execute on function public.ist_aktiv(), public.ist_chef(),
  public.projekt_speichern(text,jsonb,integer), public.projekt_freigeben(text,integer,boolean),
  public.projekt_haken(text,text[],text[]), public.projekt_loeschen(text),
  public.mitglied_setzen(uuid,boolean,text), public.firma_logo(jsonb) to authenticated;

notify pgrst, 'reload schema';
