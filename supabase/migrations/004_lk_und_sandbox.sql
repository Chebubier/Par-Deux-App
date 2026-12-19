-- Par Deux · Meilenstein 3: LK-Berechnung und Admin-Sandbox
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken.
-- Berechnet am Ende automatisch alle bisher beendeten gewerteten Matches nach.

-- Einstellungen: 'live' gilt für echte Matches, 'sandbox' zum Ausprobieren -----------

create table if not exists public.rating_settings (
  id             text primary key check (id in ('live', 'sandbox')),
  k              numeric not null default 2.0,   -- maximale Bewegung pro Duell
  scale          numeric not null default 8.0,   -- LK-Abstand für 10:1-Erwartung (größer = flacher)
  min_gain       numeric not null default 0.2,   -- Mindestgewinn bei einem Sieg
  hole_step      numeric not null default 0.02,  -- Gewichtszuwachs pro Loch über 10
  hole_max       numeric not null default 1.3,   -- maximales Gewicht
  lk_min         numeric not null default 0.0,
  lk_max         numeric not null default 20.0,
  start_lk       numeric not null default 15.0,
  updated_at     timestamptz not null default now()
);

insert into public.rating_settings (id) values ('live'), ('sandbox') on conflict do nothing;

alter table public.rating_settings enable row level security;
drop policy if exists "Einstellungen lesen" on public.rating_settings;
create policy "Einstellungen lesen" on public.rating_settings for select to authenticated using (true);
revoke insert, update, delete on public.rating_settings from anon, authenticated;
grant select on public.rating_settings to authenticated;
grant select, insert, update, delete on public.rating_settings to service_role;

-- Kernformel (für echte Matches UND Sandbox) -----------------------------------------
-- p_lks: LK vor dem Match, p_places: Platzierung (1 = bester, gleiche Zahl = Gleichstand)
-- Ergebnis: neue LK in derselben Reihenfolge.

create or replace function public.lk_after_match(
  p_lks numeric[], p_places integer[], p_holes integer, p_settings text default 'live')
returns numeric[]
language plpgsql stable security definer set search_path = public
as $$
declare
  s public.rating_settings;
  n integer := coalesce(array_length(p_lks, 1), 0);
  d numeric[];
  g numeric;
  e numeric;
  x numeric;
  w integer;
  l integer;
  result numeric[];
begin
  select * into s from public.rating_settings where id = p_settings;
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

-- Ein beendetes gewertetes Match anwenden ------------------------------------------------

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
begin
  select array_agg(mp.id order by mp.id), array_agg(mp.player_id order by mp.id),
         array_agg(p.lk order by mp.id), array_agg(mp.place order by mp.id)
    into v_ids, v_players, v_lks, v_places
    from public.match_participants mp
    join public.profiles p on p.id = mp.player_id
   where mp.match_id = p_match and mp.invite_status = 'accepted';
  select count(*) into v_holes from public.holes where match_id = p_match;

  v_new := public.lk_after_match(v_lks, v_places, v_holes, 'live');

  for i in 1..coalesce(array_length(v_ids, 1), 0) loop
    update public.match_participants set lk_before = v_lks[i], lk_after = v_new[i] where id = v_ids[i];
    update public.profiles
       set lk = v_new[i],
           best_lk = least(best_lk, v_new[i]),
           matches_played = matches_played + 1,
           wins = wins + case when v_places[i] = 1 then 1 else 0 end
     where id = v_players[i];
  end loop;

  update public.matches set rating_applied = true where id = p_match;
end;
$$;

-- Alle noch offenen Wertungen in zeitlicher Reihenfolge anwenden -------------------------------

create or replace function public.apply_pending_ratings()
returns integer
language plpgsql security definer set search_path = public
as $$
declare
  m record;
  c integer := 0;
begin
  for m in select id from public.matches
            where status = 'finished' and rated and not rating_applied
            order by finished_at, created_at
            for update loop
    perform public.apply_match_rating(m.id);
    c := c + 1;
  end loop;
  return c;
end;
$$;

-- finish_match: wie bisher, rechnet jetzt aber sofort die LK -----------------------------------

create or replace function public.finish_match(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_rated boolean;
  v_holes integer;
  v_players integer;
  v_scores integer;
begin
  perform public.require_scorekeeper(p_match, 'running');
  select rated into v_rated from public.matches where id = p_match;
  select count(*) into v_holes from public.holes where match_id = p_match;
  select count(*) into v_players from public.match_participants
   where match_id = p_match and invite_status = 'accepted';
  select count(*) into v_scores from public.scores where match_id = p_match;

  if v_holes = 0 then
    raise exception 'Es wurde noch kein Loch gespielt';
  end if;
  if v_rated and v_holes < 5 then
    raise exception 'Ein gewertetes Match braucht mindestens 5 Löcher. Du kannst es ohne Wertung abbrechen.';
  end if;
  if v_scores < v_holes * v_players then
    raise exception 'Es fehlen noch Schläge auf der Scorekarte';
  end if;

  update public.match_participants mp
     set total_strokes = t.total, place = t.place
    from (select participant_id, sum(strokes) as total,
                 rank() over (order by sum(strokes)) as place
            from public.scores where match_id = p_match
           group by participant_id) t
   where mp.id = t.participant_id;

  update public.matches set status = 'finished', finished_at = now() where id = p_match;

  if v_rated then
    perform public.apply_pending_ratings();
  end if;
end;
$$;

-- Admin: Einstellungen ändern ------------------------------------------------------------------

create or replace function public.admin_update_settings(
  p_id text, p_k numeric, p_scale numeric, p_min_gain numeric,
  p_hole_step numeric, p_hole_max numeric, p_start_lk numeric)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  if p_k <= 0 or p_scale <= 0 or p_min_gain < 0 or p_hole_step < 0 or p_hole_max < 1
     or p_start_lk < 0 or p_start_lk > 20 then
    raise exception 'Ungültige Werte';
  end if;
  update public.rating_settings
     set k = p_k, scale = p_scale, min_gain = p_min_gain, hole_step = p_hole_step,
         hole_max = p_hole_max, start_lk = p_start_lk, updated_at = now()
   where id = p_id;
end;
$$;

-- Sandbox-Einstellungen für echte Matches übernehmen
create or replace function public.admin_adopt_sandbox_settings()
returns void
language plpgsql security definer set search_path = public
as $$
declare s public.rating_settings;
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  select * into s from public.rating_settings where id = 'sandbox';
  update public.rating_settings
     set k = s.k, scale = s.scale, min_gain = s.min_gain, hole_step = s.hole_step,
         hole_max = s.hole_max, start_lk = s.start_lk, updated_at = now()
   where id = 'live';
end;
$$;

-- Start-LK je Spieler merken (für komplette Neuberechnung nach dem Löschen eines Matches)
alter table public.profiles add column if not exists start_lk numeric(6,3);
update public.profiles set start_lk = 15 where start_lk is null;
alter table public.profiles alter column start_lk set default 15;
alter table public.profiles alter column start_lk set not null;

-- Neue Spieler starten mit der Start-LK aus den Einstellungen
create or replace function public.set_start_lk()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare v numeric;
begin
  select start_lk into v from public.rating_settings where id = 'live';
  new.lk := coalesce(v, 15);
  new.best_lk := new.lk;
  new.start_lk := new.lk;
  return new;
end;
$$;

drop trigger if exists profiles_start_lk on public.profiles;
create trigger profiles_start_lk before insert on public.profiles
  for each row execute function public.set_start_lk();

-- Sandbox: fiktive Spieler und Matches (komplett getrennt von echten Daten) ----------------------

create table if not exists public.sandbox_players (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  start_lk       numeric(6,3) not null,
  lk             numeric(6,3) not null,
  best_lk        numeric(6,3) not null,
  matches_played integer not null default 0,
  wins           integer not null default 0,
  created_at     timestamptz not null default now()
);

create table if not exists public.sandbox_matches (
  id         uuid primary key default gen_random_uuid(),
  holes      integer not null,
  results    jsonb not null,  -- [{player_id, name, place, lk_before, lk_after}]
  created_at timestamptz not null default now()
);

alter table public.sandbox_players enable row level security;
alter table public.sandbox_matches enable row level security;
drop policy if exists "Admin liest Sandbox-Spieler" on public.sandbox_players;
create policy "Admin liest Sandbox-Spieler" on public.sandbox_players for select to authenticated using (public.is_admin());
drop policy if exists "Admin liest Sandbox-Matches" on public.sandbox_matches;
create policy "Admin liest Sandbox-Matches" on public.sandbox_matches for select to authenticated using (public.is_admin());
revoke insert, update, delete on public.sandbox_players, public.sandbox_matches from anon, authenticated;
grant select on public.sandbox_players, public.sandbox_matches to authenticated;
grant select, insert, update, delete on public.sandbox_players, public.sandbox_matches to service_role;

create or replace function public.sandbox_add_player(p_name text, p_lk numeric)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  if p_lk < 0 or p_lk > 20 then raise exception 'LK muss zwischen 0 und 20 liegen'; end if;
  insert into public.sandbox_players (name, start_lk, lk, best_lk)
  values (coalesce(nullif(trim(p_name), ''), 'Spieler'), p_lk, p_lk, p_lk);
end;
$$;

create or replace function public.sandbox_play(p_players uuid[], p_places integer[], p_holes integer)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_lks numeric[];
  v_names text[];
  v_new numeric[];
  v_results jsonb := '[]'::jsonb;
  v_lk numeric;
  v_name text;
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  if coalesce(array_length(p_players, 1), 0) < 2 then raise exception 'Mindestens 2 Spieler'; end if;
  if array_length(p_players, 1) <> array_length(p_places, 1) then raise exception 'Platzierungen fehlen'; end if;
  if p_holes < 1 then raise exception 'Lochanzahl ungültig'; end if;

  for i in 1..array_length(p_players, 1) loop
    select lk, name into v_lk, v_name from public.sandbox_players where id = p_players[i];
    if v_lk is null then raise exception 'Unbekannter Sandbox-Spieler'; end if;
    v_lks[i] := v_lk;
    v_names[i] := v_name;
  end loop;

  v_new := public.lk_after_match(v_lks, p_places, p_holes, 'sandbox');

  for i in 1..array_length(p_players, 1) loop
    update public.sandbox_players
       set lk = v_new[i], best_lk = least(best_lk, v_new[i]),
           matches_played = matches_played + 1,
           wins = wins + case when p_places[i] = 1 then 1 else 0 end
     where id = p_players[i];
    v_results := v_results || jsonb_build_object(
      'player_id', p_players[i], 'name', v_names[i], 'place', p_places[i],
      'lk_before', v_lks[i], 'lk_after', v_new[i]);
  end loop;

  insert into public.sandbox_matches (holes, results) values (p_holes, v_results);
end;
$$;

create or replace function public.sandbox_reset(p_delete_players boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  delete from public.sandbox_matches where true;
  if p_delete_players then
    delete from public.sandbox_players where true;
  else
    -- Spieler behalten und auf ihre Start-LK zurücksetzen
    update public.sandbox_players
       set lk = start_lk, best_lk = start_lk, matches_played = 0, wins = 0 where true;
  end if;
end;
$$;

-- Rechte ------------------------------------------------------------------------------------

revoke all on function public.lk_after_match(numeric[], integer[], integer, text) from public;
revoke all on function public.apply_match_rating(uuid) from public;
revoke all on function public.apply_pending_ratings() from public;
revoke all on function public.admin_update_settings(text, numeric, numeric, numeric, numeric, numeric, numeric) from public;
revoke all on function public.admin_adopt_sandbox_settings() from public;
revoke all on function public.sandbox_add_player(text, numeric) from public;
revoke all on function public.sandbox_play(uuid[], integer[], integer) from public;
revoke all on function public.sandbox_reset(boolean) from public;

grant execute on function public.lk_after_match(numeric[], integer[], integer, text) to authenticated;
grant execute on function public.admin_update_settings(text, numeric, numeric, numeric, numeric, numeric, numeric) to authenticated;
grant execute on function public.admin_adopt_sandbox_settings() to authenticated;
grant execute on function public.sandbox_add_player(text, numeric) to authenticated;
grant execute on function public.sandbox_play(uuid[], integer[], integer) to authenticated;
grant execute on function public.sandbox_reset(boolean) to authenticated;

-- Admin: Match löschen und alle LKs neu berechnen --------------------------------------------------

-- Setzt alle Spieler auf ihre Start-LK zurück und wertet alle gewerteten Matches neu in zeitlicher Reihenfolge
create or replace function public.recalculate_all_ratings()
returns integer
language plpgsql security definer set search_path = public
as $$
begin
  update public.profiles set lk = start_lk, best_lk = start_lk, matches_played = 0, wins = 0 where true;
  update public.match_participants set lk_before = null, lk_after = null where true;
  update public.matches set rating_applied = false where status = 'finished' and rated;
  return public.apply_pending_ratings();
end;
$$;

create or replace function public.admin_delete_match(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_rated boolean;
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  select rated and rating_applied into v_rated from public.matches where id = p_match;
  if not found then raise exception 'Match nicht gefunden'; end if;
  update public.holes set chosen_by = null where match_id = p_match;
  delete from public.matches where id = p_match;
  if v_rated then perform public.recalculate_all_ratings(); end if;
end;
$$;

-- Spieler endgültig löschen: entfernt alle seine Matches und rechnet die LKs neu.
-- Nur für die Edge Function "users" (service_role), die danach den Login-Account löscht.
create or replace function public.delete_player_data(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_rated boolean;
begin
  if exists (select 1 from public.profiles where id = p_id and role = 'admin') then
    raise exception 'Admins können nicht gelöscht werden';
  end if;
  -- Offene oder abgelehnte Einladungen: nur den Eintrag entfernen
  delete from public.match_participants
   where player_id = p_id and invite_status <> 'accepted'
     and match_id not in (select id from public.matches where created_by = p_id);
  -- Matches, die er erstellt oder gespielt hat, komplett löschen
  select exists (
    select 1 from public.matches m
     where m.rated and m.rating_applied
       and (m.created_by = p_id or exists (
         select 1 from public.match_participants mp where mp.match_id = m.id and mp.player_id = p_id))
  ) into v_rated;
  update public.holes set chosen_by = null
   where match_id in (select match_id from public.match_participants where player_id = p_id
                      union select id from public.matches where created_by = p_id);
  delete from public.matches
   where created_by = p_id
      or id in (select match_id from public.match_participants where player_id = p_id);
  delete from public.profiles where id = p_id;
  if v_rated then perform public.recalculate_all_ratings(); end if;
end;
$$;

revoke all on function public.delete_player_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_player_data(uuid) to service_role;

revoke all on function public.recalculate_all_ratings() from public;
revoke all on function public.admin_delete_match(uuid) from public;
grant execute on function public.admin_delete_match(uuid) to authenticated;

-- Bisher beendete gewertete Matches nachträglich werten -------------------------------------------
select public.apply_pending_ratings();
