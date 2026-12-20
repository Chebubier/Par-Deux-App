-- Par Deux · Start-Rating 10,0 statt 15,0
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 008 voraus.
--
-- Neue Spieler starten mit 10,0. Alle bestehenden Ratings (aktuell, bestes, Verlauf, Start)
-- werden einmalig um 5,0 nach unten verschoben. Die Abstände zwischen den Spielern bleiben exakt
-- gleich, es wird nichts neu berechnet. Mehrfaches Ausführen verschiebt nicht noch einmal.

do $$
begin
  if (select start_lk from public.rating_settings where id = 'live') = 15 then
    update public.profiles
       set lk = greatest(0, lk - 5), best_lk = greatest(0, best_lk - 5), start_lk = greatest(0, start_lk - 5)
     where true;
    update public.match_participants
       -- greatest() würde NULL zu 0 machen, daher NULL ausdrücklich erhalten
       set lk_before = case when lk_before is null then null else greatest(0, lk_before - 5) end,
           lk_after  = case when lk_after  is null then null else greatest(0, lk_after - 5) end,
           frozen_lk = case when frozen_lk is null then null else greatest(0, frozen_lk - 5) end
     where lk_before is not null or lk_after is not null or frozen_lk is not null;
    update public.rating_settings set start_lk = 10, updated_at = now() where true;
  end if;
end;
$$;

alter table public.rating_settings alter column start_lk set default 10.0;
alter table public.profiles alter column start_lk set default 10;
alter table public.profiles alter column lk set default 10;
alter table public.profiles alter column best_lk set default 10;

-- Neue Spieler starten mit dem Start-Rating aus den Einstellungen (Rückfallwert jetzt 10)
create or replace function public.set_start_lk()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare v numeric;
begin
  select start_lk into v from public.rating_settings where id = 'live';
  new.lk := coalesce(v, 10);
  new.best_lk := new.lk;
  new.start_lk := new.lk;
  return new;
end;
$$;
