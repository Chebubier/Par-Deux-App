-- Par Deux · Spieler endgültig löschen (Admin)
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 004 voraus.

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

