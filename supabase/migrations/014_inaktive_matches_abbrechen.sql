-- Par Deux · Laufende Matches nach 20 Minuten ohne Eintrag automatisch ohne Wertung abbrechen
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Kann gefahrlos mehrfach laufen.
--
-- Die Prüfung läuft minütlich direkt in der Datenbank (Erweiterung pg_cron, im Free-Plan enthalten),
-- also auch dann, wenn niemand die App offen hat.

-- Letzte Aktivität je Match ----------------------------------------------------------------------
-- Matches, die beim Ausführen gerade laufen, bekommen durch den Standardwert noch volle 20 Minuten.

alter table public.matches add column if not exists last_activity_at timestamptz not null default now();
alter table public.matches add column if not exists auto_aborted boolean not null default false;

-- Beim Start beginnt die Zeit neu (die Wartezeit auf Zusagen zählt nicht)
create or replace function public.match_started_activity()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.status = 'running' and old.status is distinct from 'running' then
    new.last_activity_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists matches_started_activity on public.matches;
create trigger matches_started_activity before update of status on public.matches
  for each row execute function public.match_started_activity();

-- Jede Änderung an Löchern oder Schlägen zählt als Aktivität
create or replace function public.touch_match_activity()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_match uuid;
begin
  if tg_op = 'DELETE' then v_match := old.match_id; else v_match := new.match_id; end if;
  update public.matches set last_activity_at = now() where id = v_match and status = 'running';
  return null;
end;
$$;

drop trigger if exists holes_activity on public.holes;
create trigger holes_activity after insert or delete on public.holes
  for each row execute function public.touch_match_activity();

drop trigger if exists scores_activity on public.scores;
create trigger scores_activity after insert or update or delete on public.scores
  for each row execute function public.touch_match_activity();

-- Abbrechen ----------------------------------------------------------------------------------------

create or replace function public.abort_inactive_matches()
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  c integer;
begin
  update public.matches
     set status = 'aborted', finished_at = now(), auto_aborted = true
   where status = 'running' and last_activity_at <= now() - interval '20 minutes';
  get diagnostics c = row_count;
  return c;
end;
$$;

revoke all on function public.match_started_activity() from public, anon, authenticated;
revoke all on function public.touch_match_activity() from public, anon, authenticated;
revoke all on function public.abort_inactive_matches() from public, anon, authenticated;

-- Zeitplan: jede Minute prüfen, Protokoll täglich aufräumen (sonst wächst es unbegrenzt) ------------

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('inaktive-matches-abbrechen', '* * * * *', 'select public.abort_inactive_matches()');
select cron.schedule('cron-protokoll-aufraeumen', '23 3 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '2 days'$$);
