-- Par Deux · Formeländerungen gelten nur ab jetzt
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 007 voraus.
--
-- Jedes gewertete Match merkt sich die Formelwerte, mit denen es gerechnet wurde.
-- Ändert der Admin später die Werte, gelten sie nur für neue Matches. Muss einmal alles
-- neu berechnet werden (z. B. nach dem Löschen eines Matches), rechnet jedes alte Match
-- weiter mit seinen eigenen, damaligen Werten.

alter table public.matches add column if not exists rating_params jsonb;

-- Bisherige gewertete Matches: mit den aktuell gültigen Werten festschreiben
update public.matches m
   set rating_params = to_jsonb(s) - 'id' - 'updated_at'
  from public.rating_settings s
 where s.id = 'live' and m.rated and m.rating_applied and m.rating_params is null;

-- Kernformel mit übergebenen Werten
create or replace function public.lk_after_match_with(
  p_lks numeric[], p_places integer[], p_holes integer, s public.rating_settings)
returns numeric[]
language plpgsql immutable security definer set search_path = public
as $$
declare
  n integer := coalesce(array_length(p_lks, 1), 0);
  d numeric[];
  g numeric;
  e numeric;
  x numeric;
  w integer;
  l integer;
  result numeric[];
begin
  if n < 2 then
    return p_lks;
  end if;
  g := case when p_holes <= 10 then 1
            else least(s.hole_max, 1 + s.hole_step * (p_holes - 10)) end;
  d := array_fill(0::numeric, array[n]);

  for i in 1..n loop
    for j in (i + 1)..n loop
      if p_places[i] = p_places[j] then
        -- Gleichstand = halber Sieg; Erwartung von i gegen j
        e := 1 / (1 + power(10::numeric, (p_lks[i] - p_lks[j]) / s.scale));
        x := s.k * (0.5 - e);
      else
        if p_places[i] < p_places[j] then w := i; l := j; else w := j; l := i; end if;
        e := 1 / (1 + power(10::numeric, (p_lks[w] - p_lks[l]) / s.scale));
        x := greatest(s.k * (1 - e), s.min_gain);
        if w <> i then x := -x; end if;
      end if;
      x := x * g / (n - 1);
      d[i] := d[i] + x;   -- positiv = Verbesserung
      d[j] := d[j] - x;
    end loop;
  end loop;

  for i in 1..n loop
    result[i] := round(least(s.lk_max, greatest(s.lk_min, p_lks[i] - d[i])), 3);
  end loop;
  return result;
end;
$$;

-- Bisherige Variante (für Sandbox und App) nutzt die gespeicherten Einstellungen
create or replace function public.lk_after_match(
  p_lks numeric[], p_places integer[], p_holes integer, p_settings text default 'live')
returns numeric[]
language plpgsql stable security definer set search_path = public
as $$
declare s public.rating_settings;
begin
  select * into s from public.rating_settings where id = p_settings;
  return public.lk_after_match_with(p_lks, p_places, p_holes, s);
end;
$$;

-- Wertung eines Matches: nutzt die Werte des Matches, beim ersten Mal die aktuellen
create or replace function public.apply_match_rating(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_ids uuid[];
  v_players uuid[];
  v_lks numeric[];
  v_places integer[];
  v_new numeric[];
  v_holes integer;
  v_params jsonb;
  s public.rating_settings;
begin
  select rating_params into v_params from public.matches where id = p_match;
  if v_params is null then
    select to_jsonb(r) - 'id' - 'updated_at' into v_params from public.rating_settings r where r.id = 'live';
    update public.matches set rating_params = v_params where id = p_match;
  end if;
  s := jsonb_populate_record(null::public.rating_settings, v_params);

  select array_agg(x.id order by x.id), array_agg(x.player_id order by x.id),
         array_agg(x.lk order by x.id), array_agg(x.place order by x.id)
    into v_ids, v_players, v_lks, v_places
    from (
      select mp.id, mp.player_id, p.lk, mp.place
        from public.match_participants mp
        join public.profiles p on p.id = mp.player_id
       where mp.match_id = p_match and mp.invite_status = 'accepted'
      union all
      select mp.id, null::uuid, mp.frozen_lk, mp.place
        from public.match_participants mp
       where mp.match_id = p_match and mp.invite_status = 'accepted'
         and mp.player_id is null and mp.frozen_lk is not null
    ) x;
  select count(*) into v_holes from public.holes where match_id = p_match;

  v_new := public.lk_after_match_with(v_lks, v_places, v_holes, s);

  for i in 1..coalesce(array_length(v_ids, 1), 0) loop
    update public.match_participants set lk_before = v_lks[i], lk_after = v_new[i] where id = v_ids[i];
    if v_players[i] is not null then
      update public.profiles
         set lk = v_new[i],
             best_lk = least(best_lk, v_new[i]),
             matches_played = matches_played + 1,
             wins = wins + case when v_places[i] = 1 then 1 else 0 end
       where id = v_players[i];
    end if;
  end loop;

  update public.matches set rating_applied = true where id = p_match;
end;
$$;

revoke all on function public.lk_after_match_with(numeric[], integer[], integer, public.rating_settings) from public;
revoke all on function public.apply_match_rating(uuid) from public;
grant execute on function public.lk_after_match(numeric[], integer[], integer, text) to authenticated;
