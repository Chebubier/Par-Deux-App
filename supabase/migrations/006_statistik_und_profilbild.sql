-- Par Deux · Meilenstein 4: Statistiken und Profilbilder
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 004 voraus.

-- LK-Verlauf eines Spielers (alle gewerteten, beendeten Matches) --------------------------------

create or replace function public.player_history(p_id uuid)
returns table (
  match_id    uuid,
  finished_at timestamptz,
  place       integer,
  players     integer,
  holes       integer,
  lk_before   numeric,
  lk_after    numeric
)
language sql stable security definer set search_path = public
as $$
  select m.id, m.finished_at, mp.place,
         (select count(*)::int from public.match_participants x
           where x.match_id = m.id and x.invite_status = 'accepted'),
         (select count(*)::int from public.holes h where h.match_id = m.id),
         mp.lk_before, mp.lk_after
    from public.match_participants mp
    join public.matches m on m.id = mp.match_id
   where public.is_approved()
     and mp.player_id = p_id
     and mp.invite_status = 'accepted'
     and m.status = 'finished' and m.rated and m.rating_applied
   order by m.finished_at, m.created_at;
$$;

-- Head-to-Head: Bilanz eines Spielers gegen jeden Gegner -------------------------------------------
-- "wins" = Matches, in denen p_id besser platziert war als der Gegner.

create or replace function public.head_to_head(p_id uuid)
returns table (opponent uuid, matches integer, wins integer, losses integer, ties integer)
language sql stable security definer set search_path = public
as $$
  select o.player_id,
         count(*)::int,
         count(*) filter (where me.place < o.place)::int,
         count(*) filter (where me.place > o.place)::int,
         count(*) filter (where me.place = o.place)::int
    from public.match_participants me
    join public.matches m on m.id = me.match_id
    join public.match_participants o
      on o.match_id = me.match_id and o.player_id is not null and o.player_id <> me.player_id
     and o.invite_status = 'accepted'
   where public.is_approved()
     and me.player_id = p_id
     and me.invite_status = 'accepted'
     and m.status = 'finished' and m.rated
   group by o.player_id;
$$;

revoke all on function public.player_history(uuid) from public;
revoke all on function public.head_to_head(uuid) from public;
grant execute on function public.player_history(uuid) to authenticated;
grant execute on function public.head_to_head(uuid) to authenticated;

-- Profilbilder: öffentlicher Speicher-Bucket "avatars" ---------------------------------------------
-- Jeder Spieler darf nur seine eigene Datei <id>.jpg schreiben (max. 300 KB, nur JPEG).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 307200, array['image/jpeg'])
on conflict (id) do update
  set public = true, file_size_limit = 307200, allowed_mime_types = array['image/jpeg'];

drop policy if exists "Avatar lesen" on storage.objects;
create policy "Avatar lesen" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars');

drop policy if exists "eigenen Avatar hochladen" on storage.objects;
create policy "eigenen Avatar hochladen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and name = auth.uid()::text || '.jpg' and public.is_approved());

drop policy if exists "eigenen Avatar ersetzen" on storage.objects;
create policy "eigenen Avatar ersetzen" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and name = auth.uid()::text || '.jpg')
  with check (bucket_id = 'avatars' and name = auth.uid()::text || '.jpg' and public.is_approved());

drop policy if exists "eigenen Avatar löschen" on storage.objects;
create policy "eigenen Avatar löschen" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and name = auth.uid()::text || '.jpg');

-- Profilbild-Adresse nur über diese Funktion setzen (nur eigene Datei aus dem Bucket erlaubt)
create or replace function public.set_my_avatar(p_url text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_approved() then raise exception 'Nicht freigegeben'; end if;
  if p_url is not null
     and p_url not like 'https://razgylyeqnksaldeqzfe.supabase.co/storage/v1/object/public/avatars/' || auth.uid()::text || '.jpg%' then
    raise exception 'Ungültiges Profilbild';
  end if;
  update public.profiles set avatar_url = p_url where id = auth.uid();
end;
$$;

revoke update (avatar_url) on public.profiles from authenticated;
revoke all on function public.set_my_avatar(text) from public;
grant execute on function public.set_my_avatar(text) to authenticated;
