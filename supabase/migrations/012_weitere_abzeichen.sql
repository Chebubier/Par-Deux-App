-- Par Deux · Weitere Abzeichen: Hattrick, Ass-König, Marathon, Stammgast, Platzarchitekt, Comeback
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 010 voraus.
-- Nur neue Lese-Funktion, es werden keine Daten verändert.
--
-- Liefert pro Abzeichen den Zeitpunkt, an dem es zum ersten Mal verdient wurde (sonst null).
-- Gezählt werden wie bei allen Statistiken nur gewertete, beendete Matches.
--   Hattrick       : 3 Siege (Platz 1) in Folge
--   Ass-König      : 3 Asse in einem Match
--   Marathon       : ein Match mit 18 oder mehr Löchern
--   Stammgast      : 50 Matches
--   Platzarchitekt : auf einem selbst bestimmten Loch schafft niemand Par (alle mehr als 2 Schläge)
--   Comeback       : Sieg, obwohl man zur Halbzeit (nach der Hälfte der Löcher, abgerundet)
--                    nicht vorne lag (jemand hatte weniger Schläge)

create or replace function public.player_badges(p_id uuid)
returns table (
  hattrick_at   timestamptz,
  ace_king_at   timestamptz,
  marathon_at   timestamptz,
  regular_at    timestamptz,
  architect_at  timestamptz,
  comeback_at   timestamptz
)
language sql stable security definer set search_path = public
as $$
  with mine as (
    select mp.id as pid, m.id as mid, m.finished_at, mp.place,
           row_number() over (order by m.finished_at, m.created_at) as n
      from public.match_participants mp
      join public.matches m on m.id = mp.match_id
     where public.is_approved()
       and mp.player_id = p_id and mp.invite_status = 'accepted'
       and m.status = 'finished' and m.rated and m.rating_applied
  ),
  flagged as (
    select *, n - row_number() over (partition by (place = 1) order by n) as grp
      from mine where place = 1
  ),
  hattrick as (
    select finished_at
      from (select finished_at, row_number() over (partition by grp order by n) as k from flagged) x
     where k = 3
  ),
  ace_king as (
    select mi.finished_at
      from mine mi join public.scores s on s.participant_id = mi.pid and s.strokes = 1
     group by mi.pid, mi.finished_at having count(*) >= 3
  ),
  hole_counts as (
    select mi.*, (select count(*) from public.holes h where h.match_id = mi.mid) as holes
      from mine mi
  ),
  architect as (
    select mi.finished_at
      from mine mi join public.holes h on h.match_id = mi.mid and h.chosen_by = mi.pid
     where exists (select 1 from public.scores s where s.hole_id = h.id)
       and not exists (select 1 from public.scores s where s.hole_id = h.id and s.strokes <= 2)
  ),
  halftime as (
    select hc.pid, hc.finished_at, mp.id as other, sum(s.strokes) as strokes
      from hole_counts hc
      join public.holes h on h.match_id = hc.mid and h.number <= hc.holes / 2
      join public.scores s on s.hole_id = h.id
      join public.match_participants mp on mp.id = s.participant_id
     where hc.place = 1
     group by hc.pid, hc.finished_at, mp.id
  ),
  comeback as (
    select me.finished_at
      from halftime me
     where me.other = me.pid
       and exists (select 1 from halftime o
                    where o.pid = me.pid and o.other <> me.pid and o.strokes < me.strokes)
  )
  select (select min(finished_at) from hattrick),
         (select min(finished_at) from ace_king),
         (select min(finished_at) from hole_counts where holes >= 18),
         (select finished_at from mine where n = 50),
         (select min(finished_at) from architect),
         (select min(finished_at) from comeback);
$$;

revoke all on function public.player_badges(uuid) from public;
grant execute on function public.player_badges(uuid) to authenticated;
