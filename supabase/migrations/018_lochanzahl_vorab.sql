-- Par Deux · Lochanzahl steht vor dem Match fest (mindestens 6), 2 Schläge sind vorausgewählt
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 014 voraus.
-- Kann gefahrlos mehrfach laufen. Zuerst ausführen, danach den Pull Request mergen.

-- Geplante Lochanzahl. Bei alten, beendeten Matches bleibt sie leer (dort zählen die gespielten Löcher).
alter table public.matches add column if not exists hole_count integer;

-- Match anlegen: neu mit Lochanzahl. Die alte Fassung muss weg, sonst wäre der Aufruf mehrdeutig.
-- Der Standardwert gilt nur für Handys, auf denen noch die alte App-Version offen ist.
drop function if exists public.create_match(boolean, uuid[], text[]);

create or replace function public.create_match(
  p_rated boolean, p_player_ids uuid[], p_guest_names text[], p_hole_count integer default 9)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_match uuid;
  v_player uuid;
  v_guest text;
begin
  if not public.is_approved() then
    raise exception 'Nicht freigegeben';
  end if;
  if p_hole_count is null or p_hole_count < 6 or p_hole_count > 36 then
    raise exception 'Ein Match geht über 6 bis 36 Löcher';
  end if;
  if p_rated and coalesce(array_length(p_guest_names, 1), 0) > 0 then
    raise exception 'Gäste sind nur in ungewerteten Matches erlaubt';
  end if;
  if coalesce(array_length(p_player_ids, 1), 0) + coalesce(array_length(p_guest_names, 1), 0) = 0 then
    raise exception 'Bitte mindestens einen Mitspieler auswählen';
  end if;

  insert into public.matches (created_by, rated, hole_count)
  values (auth.uid(), p_rated, p_hole_count) returning id into v_match;

  -- Ersteller ist automatisch dabei
  insert into public.match_participants (match_id, player_id, invite_status)
  values (v_match, auth.uid(), 'accepted');

  foreach v_player in array coalesce(p_player_ids, '{}') loop
    if v_player = auth.uid() then continue; end if;
    if not exists (select 1 from public.profiles where id = v_player and status = 'approved') then
      raise exception 'Unbekannter Spieler';
    end if;
    insert into public.match_participants (match_id, player_id, invite_status)
    values (v_match, v_player, 'invited')
    on conflict do nothing;
  end loop;

  foreach v_guest in array coalesce(p_guest_names, '{}') loop
    v_guest := trim(v_guest);
    if length(v_guest) = 0 then continue; end if;
    -- Gäste haben keinen Account und gelten sofort als dabei
    insert into public.match_participants (match_id, guest_name, invite_status)
    values (v_match, left(v_guest, 40), 'accepted');
  end loop;

  return v_match;
end;
$$;

-- Weiter zum nächsten Loch: bestimmt, wer aussucht, und trägt für alle 2 Schläge vor ---------------

create or replace function public.add_hole(p_match uuid)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_number integer;
  v_players integer;
  v_chooser uuid;
  v_hole uuid;
begin
  perform public.require_scorekeeper(p_match, 'running');
  select coalesce(max(number), 0) + 1 into v_number from public.holes where match_id = p_match;
  if v_number > (select hole_count from public.matches where id = p_match) then
    raise exception 'Das war schon das letzte Loch';
  end if;
  select count(*) into v_players from public.match_participants
   where match_id = p_match and invite_status = 'accepted';
  select id into v_chooser from public.match_participants
   where match_id = p_match and invite_status = 'accepted' and turn_order = (v_number - 1) % v_players;
  insert into public.holes (match_id, number, chosen_by) values (p_match, v_number, v_chooser)
  returning id into v_hole;
  insert into public.scores (match_id, hole_id, participant_id, strokes)
  select p_match, v_hole, id, 2 from public.match_participants
   where match_id = p_match and invite_status = 'accepted';
  return v_hole;
end;
$$;

-- Match starten: wie bisher, Loch 1 ist jetzt sofort da --------------------------------------------

create or replace function public.start_match(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.require_scorekeeper(p_match, 'inviting');
  if (select count(*) from public.match_participants
       where match_id = p_match and invite_status = 'accepted') < 2 then
    raise exception 'Es muss mindestens ein Mitspieler zugestimmt haben';
  end if;

  update public.match_participants set invite_status = 'expired'
   where match_id = p_match and invite_status = 'invited';

  update public.match_participants mp
     set turn_order = r.n
    from (select id, row_number() over (order by random()) - 1 as n
            from public.match_participants
           where match_id = p_match and invite_status = 'accepted') r
   where mp.id = r.id;

  update public.matches set status = 'running', started_at = now() where id = p_match;
  perform public.add_hole(p_match);
end;
$$;

-- Ein Loch zurück (versehentlich weitergetippt). Loch 1 bleibt immer stehen. -----------------------

create or replace function public.remove_last_hole(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.require_scorekeeper(p_match, 'running');
  delete from public.holes
   where match_id = p_match and number > 1
     and number = (select max(number) from public.holes where match_id = p_match);
end;
$$;

-- Match beenden: erst wenn alle geplanten Löcher gespielt sind --------------------------------------

create or replace function public.finish_match(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_rated boolean;
  v_planned integer;
  v_holes integer;
  v_players integer;
  v_scores integer;
begin
  perform public.require_scorekeeper(p_match, 'running');
  select rated, hole_count into v_rated, v_planned from public.matches where id = p_match;
  select count(*) into v_holes from public.holes where match_id = p_match;
  select count(*) into v_players from public.match_participants
   where match_id = p_match and invite_status = 'accepted';
  select count(*) into v_scores from public.scores where match_id = p_match;

  if v_holes < v_planned then
    raise exception 'Erst % von % Löchern gespielt. Du kannst das Match ohne Wertung abbrechen.', v_holes, v_planned;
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

-- Rechte für die neue Fassung von create_match (die anderen behalten ihre) --------------------------

revoke all on function public.create_match(boolean, uuid[], text[], integer) from public, anon;
grant execute on function public.create_match(boolean, uuid[], text[], integer) to authenticated;

-- Matches, die gerade offen sind: 9 Löcher, oder so viele, wie schon gespielt sind -------------------

update public.matches m
   set hole_count = greatest(9, (select count(*) from public.holes h where h.match_id = m.id))
 where m.status in ('inviting', 'running') and m.hole_count is null;

insert into public.scores (match_id, hole_id, participant_id, strokes)
select m.id, h.id, p.id, 2
  from public.matches m
  join public.holes h on h.match_id = m.id
  join public.match_participants p on p.match_id = m.id and p.invite_status = 'accepted'
 where m.status = 'running'
on conflict do nothing;

-- Schnittstelle sofort über die geänderte Funktion informieren
notify pgrst, 'reload schema';

-- Zur Kontrolle: eine Zeile mit "p_hole_count integer DEFAULT 9" am Ende
select pg_get_function_arguments('public.create_match'::regproc) as create_match;
