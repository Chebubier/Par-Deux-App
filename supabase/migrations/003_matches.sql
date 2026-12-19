-- Par Deux · Meilenstein 2: Matches, Einladungen, Scorekarte
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken.

-- Tabellen ---------------------------------------------------------------------

create table if not exists public.matches (
  id             uuid primary key default gen_random_uuid(),
  created_by     uuid not null references public.profiles (id),
  rated          boolean not null default true,
  status         text not null default 'inviting'
                 check (status in ('inviting', 'running', 'finished', 'aborted')),
  rating_applied boolean not null default false,
  created_at     timestamptz not null default now(),
  started_at     timestamptz,
  finished_at    timestamptz
);

create table if not exists public.match_participants (
  id            uuid primary key default gen_random_uuid(),
  match_id      uuid not null references public.matches (id) on delete cascade,
  player_id     uuid references public.profiles (id),
  guest_name    text,
  invite_status text not null default 'invited'
                check (invite_status in ('invited', 'accepted', 'declined', 'expired')),
  turn_order    integer,
  total_strokes integer,
  place         integer,
  lk_before     numeric(6,3),
  lk_after      numeric(6,3),
  created_at    timestamptz not null default now(),
  check ((player_id is null) <> (guest_name is null)),
  unique (match_id, player_id)
);

create table if not exists public.holes (
  id         uuid primary key default gen_random_uuid(),
  match_id   uuid not null references public.matches (id) on delete cascade,
  number     integer not null,
  chosen_by  uuid references public.match_participants (id),
  created_at timestamptz not null default now(),
  unique (match_id, number)
);

create table if not exists public.scores (
  match_id       uuid not null references public.matches (id) on delete cascade,
  hole_id        uuid not null references public.holes (id) on delete cascade,
  participant_id uuid not null references public.match_participants (id) on delete cascade,
  strokes        integer not null check (strokes between 1 and 99),
  updated_at     timestamptz not null default now(),
  primary key (hole_id, participant_id)
);

create index if not exists match_participants_player on public.match_participants (player_id);
create index if not exists holes_match on public.holes (match_id);
create index if not exists scores_match on public.scores (match_id);

-- Hilfsfunktionen ----------------------------------------------------------------

create or replace function public.is_match_member(p_match uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.match_participants
    where match_id = p_match and player_id = auth.uid()
  ) or public.is_admin();
$$;

create or replace function public.require_scorekeeper(p_match uuid, p_status text)
returns void
language plpgsql stable security definer set search_path = public
as $$
declare
  v_match public.matches;
begin
  select * into v_match from public.matches where id = p_match;
  if v_match.id is null then
    raise exception 'Match nicht gefunden';
  end if;
  if v_match.created_by <> auth.uid() then
    raise exception 'Nur der Scorekeeper darf das';
  end if;
  if p_status is not null and v_match.status <> p_status then
    raise exception 'Das geht in diesem Match-Status nicht';
  end if;
end;
$$;

-- Lesen: nur Teilnehmer (und Admin) -------------------------------------------------

alter table public.matches enable row level security;
alter table public.match_participants enable row level security;
alter table public.holes enable row level security;
alter table public.scores enable row level security;

drop policy if exists "Teilnehmer lesen Match" on public.matches;
create policy "Teilnehmer lesen Match" on public.matches
  for select to authenticated using (public.is_approved() and public.is_match_member(id));

drop policy if exists "Teilnehmer lesen Teilnehmer" on public.match_participants;
create policy "Teilnehmer lesen Teilnehmer" on public.match_participants
  for select to authenticated using (public.is_approved() and public.is_match_member(match_id));

drop policy if exists "Teilnehmer lesen Löcher" on public.holes;
create policy "Teilnehmer lesen Löcher" on public.holes
  for select to authenticated using (public.is_approved() and public.is_match_member(match_id));

drop policy if exists "Teilnehmer lesen Scores" on public.scores;
create policy "Teilnehmer lesen Scores" on public.scores
  for select to authenticated using (public.is_approved() and public.is_match_member(match_id));

-- Schreiben läuft ausschließlich über die Funktionen unten.
revoke insert, update, delete on public.matches, public.match_participants, public.holes, public.scores
  from anon, authenticated;
grant select on public.matches, public.match_participants, public.holes, public.scores to authenticated;
grant select, insert, update, delete
  on public.matches, public.match_participants, public.holes, public.scores to service_role;

-- Match anlegen ------------------------------------------------------------------------

create or replace function public.create_match(p_rated boolean, p_player_ids uuid[], p_guest_names text[])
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
  if p_rated and coalesce(array_length(p_guest_names, 1), 0) > 0 then
    raise exception 'Gäste sind nur in ungewerteten Matches erlaubt';
  end if;
  if coalesce(array_length(p_player_ids, 1), 0) + coalesce(array_length(p_guest_names, 1), 0) = 0 then
    raise exception 'Bitte mindestens einen Mitspieler auswählen';
  end if;

  insert into public.matches (created_by, rated) values (auth.uid(), p_rated) returning id into v_match;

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

-- Einladung beantworten (nur die eigene) ---------------------------------------------------

create or replace function public.respond_invite(p_match uuid, p_accept boolean)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.matches where id = p_match and status = 'inviting') then
    raise exception 'Das Match hat schon begonnen oder ist beendet';
  end if;
  update public.match_participants
     set invite_status = case when p_accept then 'accepted' else 'declined' end
   where match_id = p_match and player_id = auth.uid() and invite_status = 'invited';
  if not found then
    raise exception 'Keine offene Einladung';
  end if;
end;
$$;

-- Match starten: mit allen, die zugestimmt haben; Reihenfolge der Lochwahl zufällig ----------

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
end;
$$;

-- Loch hinzufügen: wählt automatisch, wer an der Reihe ist ------------------------------------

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
  select count(*) into v_players from public.match_participants
   where match_id = p_match and invite_status = 'accepted';
  select id into v_chooser from public.match_participants
   where match_id = p_match and invite_status = 'accepted' and turn_order = (v_number - 1) % v_players;
  insert into public.holes (match_id, number, chosen_by) values (p_match, v_number, v_chooser)
  returning id into v_hole;
  return v_hole;
end;
$$;

-- Letztes Loch wieder entfernen (z. B. versehentlich hinzugefügt) -------------------------------

create or replace function public.remove_last_hole(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.require_scorekeeper(p_match, 'running');
  delete from public.holes
   where match_id = p_match
     and number = (select max(number) from public.holes where match_id = p_match);
end;
$$;

-- Schläge eintragen (null = Eintrag löschen) ---------------------------------------------------

create or replace function public.set_score(p_hole uuid, p_participant uuid, p_strokes integer)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_match uuid;
begin
  select match_id into v_match from public.holes where id = p_hole;
  if v_match is null then
    raise exception 'Loch nicht gefunden';
  end if;
  perform public.require_scorekeeper(v_match, 'running');
  if not exists (select 1 from public.match_participants
                  where id = p_participant and match_id = v_match and invite_status = 'accepted') then
    raise exception 'Spieler gehört nicht zum Match';
  end if;
  if p_strokes is null then
    delete from public.scores where hole_id = p_hole and participant_id = p_participant;
  else
    insert into public.scores (match_id, hole_id, participant_id, strokes)
    values (v_match, p_hole, p_participant, p_strokes)
    on conflict (hole_id, participant_id)
    do update set strokes = excluded.strokes, updated_at = now();
  end if;
end;
$$;

-- Match beenden: Platzierung nach Gesamtschlägen ---------------------------------------------------
-- Die LK-Berechnung kommt mit Meilenstein 3 (rating_applied bleibt bis dahin false).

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
end;
$$;

-- Match abbrechen (immer ohne Wertung) -------------------------------------------------------------

create or replace function public.abort_match(p_match uuid)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  perform public.require_scorekeeper(p_match, null);
  update public.matches set status = 'aborted', finished_at = now()
   where id = p_match and status in ('inviting', 'running');
  if not found then
    raise exception 'Das Match ist schon beendet';
  end if;
end;
$$;

-- Rechte für die Funktionen ----------------------------------------------------------------------

revoke all on function public.is_match_member(uuid) from public;
revoke all on function public.require_scorekeeper(uuid, text) from public;
revoke all on function public.create_match(boolean, uuid[], text[]) from public;
revoke all on function public.respond_invite(uuid, boolean) from public;
revoke all on function public.start_match(uuid) from public;
revoke all on function public.add_hole(uuid) from public;
revoke all on function public.remove_last_hole(uuid) from public;
revoke all on function public.set_score(uuid, uuid, integer) from public;
revoke all on function public.finish_match(uuid) from public;
revoke all on function public.abort_match(uuid) from public;

grant execute on function public.is_match_member(uuid) to authenticated;
grant execute on function public.create_match(boolean, uuid[], text[]) to authenticated;
grant execute on function public.respond_invite(uuid, boolean) to authenticated;
grant execute on function public.start_match(uuid) to authenticated;
grant execute on function public.add_hole(uuid) to authenticated;
grant execute on function public.remove_last_hole(uuid) to authenticated;
grant execute on function public.set_score(uuid, uuid, integer) to authenticated;
grant execute on function public.finish_match(uuid) to authenticated;
grant execute on function public.abort_match(uuid) to authenticated;

-- Live-Aktualisierung für Mitspieler -----------------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table public.matches, public.match_participants, public.holes, public.scores;
  exception when duplicate_object then null;
  end;
end;
$$;
