-- Par Deux · Spieler löschen, ohne Matches zu löschen und ohne Ratings zu verändern
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 005 voraus.
--
-- Bisher hat "Löschen" alle Matches des Spielers entfernt und alle Ratings neu berechnet.
-- Jetzt bleiben seine Matches stehen: Er wird darin zu einem Namen ohne Account, mit dem PDR,
-- das er zu dem Zeitpunkt hatte ("eingefroren"). So ändert sich bei den anderen nichts, auch
-- nicht, wenn später einmal alle Ratings neu berechnet werden (z. B. nach dem Löschen eines Matches).

-- Eingefrorenes PDR eines gelöschten Spielers in seinen Matches
alter table public.match_participants add column if not exists frozen_lk numeric(6,3);

-- Matches eines gelöschten Erstellers bleiben ohne Ersteller erhalten
alter table public.matches alter column created_by drop not null;

-- Wertung: Gelöschte Spieler zählen mit ihrem eingefrorenen PDR als Gegner mit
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

  v_new := public.lk_after_match(v_lks, v_places, v_holes, 'live');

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

-- Spieler löschen: nur für die Edge Function "users" (service_role), die danach den Login-Account löscht
create or replace function public.delete_player_data(p_id uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare v_name text; v_lk numeric;
begin
  select display_name, lk into v_name, v_lk from public.profiles where id = p_id;
  if not found then raise exception 'Spieler nicht gefunden'; end if;
  if exists (select 1 from public.profiles where id = p_id and role = 'admin') then
    raise exception 'Admins können nicht gelöscht werden';
  end if;

  -- Von ihm erstellte, noch nicht gestartete Matches (nur Einladungen) entfernen
  update public.holes set chosen_by = null
   where match_id in (select id from public.matches where created_by = p_id and status = 'inviting');
  delete from public.matches where created_by = p_id and status = 'inviting';

  -- Offene oder abgelehnte Einladungen: nur den Eintrag entfernen
  delete from public.match_participants where player_id = p_id and invite_status <> 'accepted';

  -- Gespielte Matches bleiben: Name statt Account, PDR von damals eingefroren
  update public.match_participants mp
     set guest_name = v_name,
         frozen_lk = case when m.rated then coalesce(mp.lk_before, v_lk) end,
         player_id = null
    from public.matches m
   where m.id = mp.match_id and mp.player_id = p_id;

  -- Laufende Matches, die er erstellt hat, werden abgebrochen (niemand sonst kann sie führen)
  update public.matches set status = 'aborted', finished_at = now() where created_by = p_id and status = 'running';
  update public.matches set created_by = null where created_by = p_id;

  delete from public.profiles where id = p_id;
  -- Keine Neuberechnung: Die Ratings aller anderen bleiben, wie sie sind.
end;
$$;

revoke all on function public.apply_match_rating(uuid) from public;
revoke all on function public.delete_player_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_player_data(uuid) to service_role;
