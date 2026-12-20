-- Par Deux · Asse, längste Siegesserie und Abzeichen
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 009 voraus.
-- Nur neue Lese-Funktion, es werden keine Daten verändert.
--
-- Gezählt werden wie bei allen Statistiken nur gewertete, beendete Matches.
-- Sieg = Platz 1 (auch geteilter Platz 1), wie bei "Siege".
-- Underdog-Sieg = Sieg in einem Match, in dem mindestens ein Gegner vorher ein um
-- mindestens 3,0 besseres (kleineres) Rating hatte.

create or replace function public.player_extras(p_id uuid)
returns table (
  aces              integer,
  longest_streak    integer,
  current_streak    integer,
  underdog_wins     integer,
  first_ace_at      timestamptz,
  tenth_match_at    timestamptz,
  first_underdog_at timestamptz
)
language sql stable security definer set search_path = public
as $$
  with mine as (
    select mp.id as pid, m.id as mid, m.finished_at, m.created_at, mp.place, mp.lk_before,
           row_number() over (order by m.finished_at, m.created_at) as n
      from public.match_participants mp
      join public.matches m on m.id = mp.match_id
     where public.is_approved()
       and mp.player_id = p_id and mp.invite_status = 'accepted'
       and m.status = 'finished' and m.rated and m.rating_applied
  ),
  -- Siegesserien: aufeinanderfolgende Siege bilden eine Gruppe
  flagged as (
    select *, (place = 1) as won,
           n - row_number() over (partition by (place = 1) order by n) as grp
      from mine
  ),
  streaks as (
    select grp, count(*)::int as len, max(n) as last_n
      from flagged where won group by grp
  ),
  aces as (
    select s.strokes, mi.finished_at
      from public.scores s join mine mi on mi.pid = s.participant_id
     where s.strokes = 1
  ),
  underdog as (
    select mi.finished_at
      from mine mi
     where mi.place = 1 and mi.lk_before is not null
       and exists (select 1 from public.match_participants o
                    where o.match_id = mi.mid and o.id <> mi.pid and o.invite_status = 'accepted'
                      and o.lk_before is not null and o.lk_before <= mi.lk_before - 3)
  )
  select (select count(*)::int from aces),
         coalesce((select max(len) from streaks), 0),
         coalesce((select len from streaks where last_n = (select max(n) from mine)), 0),
         (select count(*)::int from underdog),
         (select min(finished_at) from aces),
         (select finished_at from mine where n = 10),
         (select min(finished_at) from underdog);
$$;

revoke all on function public.player_extras(uuid) from public;
grant execute on function public.player_extras(uuid) to authenticated;
