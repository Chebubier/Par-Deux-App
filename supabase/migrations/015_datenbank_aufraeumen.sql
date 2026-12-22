-- Par Deux · Datenbank schlank halten: tägliches Aufräumen
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 014 voraus.
-- Kann gefahrlos mehrfach laufen. Räumt am Ende einmal sofort auf und zeigt, was gelöscht wurde.
--
-- NIE gelöscht werden: beendete Matches samt Scorekarten, Ratings, Statistiken, Abzeichen und Spieler.
--
-- Gelöscht wird täglich:
--   * abgebrochene Matches, 7 Tage nach dem Abbruch
--   * Einladungen zu nie gestarteten Matches, 7 Tage nach dem Anlegen
--   * abgelehnte und verfallene Einladungen in beendeten Matches (werden nirgends angezeigt)
--   * Sandbox-Matches bis auf die letzten 10 (mehr zeigt die Sandbox nicht an)
--   * Anmelde-Protokoll von Supabase, älter als 7 Tage
--   * Protokoll der Zeitpläne (pg_cron), älter als 2 Tage

create or replace function public.cleanup_database()
returns table (bereich text, geloescht integer)
language plpgsql security definer set search_path = public
as $$
declare
  c integer;
begin
  -- Verweis Loch -> Lochwähler lösen, sonst blockiert er das Löschen des Matches
  update public.holes h set chosen_by = null
    from public.matches m
   where m.id = h.match_id and h.chosen_by is not null
     and m.status = 'aborted' and m.finished_at < now() - interval '7 days';
  delete from public.matches
   where status = 'aborted' and finished_at < now() - interval '7 days';
  get diagnostics c = row_count;
  bereich := 'Abgebrochene Matches'; geloescht := c; return next;

  delete from public.matches
   where status = 'inviting' and created_at < now() - interval '7 days';
  get diagnostics c = row_count;
  bereich := 'Nie gestartete Matches'; geloescht := c; return next;

  delete from public.match_participants mp
   using public.matches m
   where m.id = mp.match_id and m.status = 'finished'
     and mp.invite_status in ('declined', 'expired');
  get diagnostics c = row_count;
  bereich := 'Alte Einladungen'; geloescht := c; return next;

  delete from public.sandbox_matches
   where id not in (select id from public.sandbox_matches order by created_at desc, id limit 10);
  get diagnostics c = row_count;
  bereich := 'Sandbox-Matches'; geloescht := c; return next;

  -- Tabelle gehört Supabase: Sollte sich dort etwas ändern, läuft das übrige Aufräumen trotzdem weiter
  begin
    delete from auth.audit_log_entries where created_at < now() - interval '7 days';
    get diagnostics c = row_count;
  exception when others then
    raise warning 'Anmelde-Protokoll nicht aufgeräumt: %', sqlerrm;
    c := null;
  end;
  bereich := 'Anmelde-Protokoll'; geloescht := c; return next;

  -- Abgestürzte Läufe haben kein end_time, daher zählt dann der Start
  delete from cron.job_run_details
   where coalesce(end_time, start_time) < now() - interval '2 days';
  get diagnostics c = row_count;
  bereich := 'Zeitplan-Protokoll'; geloescht := c; return next;
end;
$$;

revoke all on function public.cleanup_database() from public, anon, authenticated;

-- Überflüssiger Index: unique (match_id, number) deckt die Suche nach match_id schon ab
drop index if exists public.holes_match;

-- Zeitplan: täglich um 03:23 UTC. Ersetzt das bisherige Aufräumen des Protokolls aus Migration 014.
select cron.unschedule(jobid) from cron.job where jobname = 'cron-protokoll-aufraeumen';
select cron.schedule('datenbank-aufraeumen', '23 3 * * *', 'select public.cleanup_database()');

-- Einmal sofort aufräumen
select * from public.cleanup_database();
