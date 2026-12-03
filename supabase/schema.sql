-- Kompass: Datenbankschema für Supabase (Postgres).
-- Einmal komplett im SQL-Editor von Supabase ausführen. Das Skript kann gefahrlos erneut ausgeführt werden.

create extension if not exists pgcrypto with schema extensions;

-- Gemeinsame Spalten: id, erstellt_am, aktualisiert_am, geloescht_am, user_id, server_geaendert_am

create table if not exists public.zielbild (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  text text not null default '', zieldatum date
);

create table if not exists public.bereich (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  name text not null, art text not null check (art in ('ziel', 'alltag')), farbe text not null, reihenfolge int not null default 0
);

create table if not exists public.etappe (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  nummer int not null, beginn date not null, ende date not null
);

create table if not exists public.ziel (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  bereich_id uuid not null, etappe_id uuid not null, titel text not null, zielwert double precision not null,
  einheit text not null default '', startwert double precision, messart text not null check (messart in ('eintraege', 'messwert')), link text
);

create table if not exists public.projekt (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  bereich_id uuid not null, ziel_id uuid, titel text not null,
  status text not null check (status in ('aktiv', 'wartet', 'spaeter', 'erledigt')), frist date, link text
);

create table if not exists public.aufgabe (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  titel text not null, notiz text, bereich_id uuid, projekt_id uuid,
  status text not null check (status in ('inbox', 'offen', 'wartet', 'spaeter', 'erledigt')),
  ist_naechster_schritt boolean not null default false, frist date, geplant_fuer date,
  prioritaet_rang int check (prioritaet_rang between 1 and 3), bonus boolean not null default false,
  minuten_geschaetzt int, warten_auf text, nachfassen_am date,
  quelle text not null default 'app' check (quelle in ('app', 'kurzbefehl')), erledigt_am timestamptz
);

create table if not exists public.gewohnheit (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  bereich_id uuid not null, titel text not null, wochenziel int not null, obergrenze int,
  minimalversion text not null default '', ausloeser text not null default '', aktiv boolean not null default true
);

create table if not exists public.gewohnheitseintrag (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  gewohnheit_id uuid not null, datum date not null, art text not null check (art in ('voll', 'minimal', 'pause')), menge int not null default 1
);

create table if not exists public.block (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  titel text not null, bereich_id uuid, wochentage int[] not null, beginn text not null, ende text not null, art text not null
);

create table if not exists public.block_ausnahme (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  block_id uuid not null, datum date not null, aktion text not null check (aktion in ('entfaellt', 'verschoben')), neuer_beginn text
);

create table if not exists public.tag (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  datum date not null, energie int check (energie between 1 and 5), erholung_prozent int check (erholung_prozent between 0 and 100),
  ampel text check (ampel in ('gruen', 'gelb', 'rot')), tagesabschluss_am timestamptz
);

create table if not exists public.wochenrueckblick (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  jahr int not null, kalenderwoche int not null, lief_gut text not null default '', blockiert text not null default '',
  erfolge jsonb not null default '[]', fokus_je_bereich jsonb not null default '{}', abgeschlossen_am timestamptz, dauer_minuten int,
  beginn_am timestamptz
);

create table if not exists public.sperre (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  notfall_angefordert_am timestamptz, entsperrt_bis timestamptz
);

create table if not exists public.einstellung (
  id uuid primary key, erstellt_am timestamptz not null, aktualisiert_am timestamptz not null, geloescht_am timestamptz,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  server_geaendert_am timestamptz not null default clock_timestamp(),
  ruhezeiten jsonb not null default '{}', kurzbefehl_token_hash text, zeitzone text not null default 'Europe/Berlin',
  dunkel_automatisch boolean not null default true, eingerichtet_am timestamptz
);

-- Die jüngste Änderung gewinnt: ältere Updates werden still verworfen.
create or replace function public.kompass_letzte_aenderung_gewinnt() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' then
    if new.aktualisiert_am <= old.aktualisiert_am then
      return null;
    end if;
    new.user_id := old.user_id;
  end if;
  new.server_geaendert_am := clock_timestamp();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['zielbild','bereich','etappe','ziel','projekt','aufgabe','gewohnheit','gewohnheitseintrag',
                           'block','block_ausnahme','tag','wochenrueckblick','sperre','einstellung'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists nur_eigene_daten on public.%I', t);
    execute format('create policy nur_eigene_daten on public.%I for all to authenticated
                    using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('drop trigger if exists letzte_aenderung_gewinnt on public.%I', t);
    execute format('create trigger letzte_aenderung_gewinnt before insert or update on public.%I
                    for each row execute function public.kompass_letzte_aenderung_gewinnt()', t);
    execute format('create index if not exists %I on public.%I (user_id, server_geaendert_am)', t || '_sync_idx', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $$;

-- Kurzbefehl: legt Text in der Inbox ab. Geschützt durch ein persönliches Token, das nur als SHA-256-Hash gespeichert ist.
create or replace function public.kurzbefehl_erfassen(token text, text text)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  nutzer uuid;
  titel text := left(btrim(coalesce(text, '')), 500);
  jetzt timestamptz := clock_timestamp();
begin
  if token is null or length(token) < 32 then
    raise exception 'Token fehlt' using errcode = '28000';
  end if;
  select e.user_id into nutzer from public.einstellung e
   where e.kurzbefehl_token_hash = encode(extensions.digest(token, 'sha256'), 'hex')
     and e.geloescht_am is null
   limit 1;
  if nutzer is null then
    raise exception 'Token ungültig' using errcode = '28000';
  end if;
  if titel = '' then
    raise exception 'Kein Text' using errcode = '22023';
  end if;
  insert into public.aufgabe (id, erstellt_am, aktualisiert_am, user_id, titel, status, quelle)
  values (gen_random_uuid(), jetzt, jetzt, nutzer, titel, 'inbox', 'kurzbefehl');
  return json_build_object('ok', true, 'text', titel);
end $$;

revoke all on function public.kurzbefehl_erfassen(text, text) from public;
grant execute on function public.kurzbefehl_erfassen(text, text) to anon, authenticated;
