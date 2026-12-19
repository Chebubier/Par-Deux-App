-- Par Deux · Meilenstein 1: Spieler, Freigabe, Admin
-- Im Supabase-Dashboard unter "SQL Editor" komplett einfügen und "Run" klicken.

create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text not null,
  requested_name text not null,
  name_conflict  boolean not null default false,
  status         text not null default 'pending'
                 check (status in ('pending', 'approved', 'deactivated')),
  role           text not null default 'player'
                 check (role in ('player', 'admin')),
  lk             numeric(6,3) not null default 15.000,
  best_lk        numeric(6,3) not null default 15.000,
  matches_played integer not null default 0,
  wins           integer not null default 0,
  avatar_url     text,
  created_at     timestamptz not null default now(),
  approved_at    timestamptz
);

-- Ein Name darf unter freigegebenen Spielern nur einmal vorkommen (Groß-/Kleinschreibung egal)
create unique index if not exists profiles_unique_approved_name
  on public.profiles (lower(display_name))
  where status = 'approved';

-- Hilfsfunktionen -------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'approved'
  );
$$;

create or replace function public.is_approved()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and status = 'approved'
  );
$$;

-- Zugriffsregeln (Row Level Security) ----------------------------------------

alter table public.profiles enable row level security;

drop policy if exists "eigenes Profil lesen" on public.profiles;
create policy "eigenes Profil lesen" on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists "freigegebene Spieler lesen" on public.profiles;
create policy "freigegebene Spieler lesen" on public.profiles
  for select to authenticated
  using (status = 'approved' and public.is_approved());

drop policy if exists "Admin liest alle" on public.profiles;
create policy "Admin liest alle" on public.profiles
  for select to authenticated
  using (public.is_admin());

drop policy if exists "eigenes Profil ändern" on public.profiles;
create policy "eigenes Profil ändern" on public.profiles
  for update to authenticated
  using (id = auth.uid() and status = 'approved')
  with check (id = auth.uid());

-- Spieler dürfen an ihrem Profil nur das Profilbild ändern.
-- Alles andere (Name, Status, Rolle, LK) ändern nur Admin-Funktionen.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (avatar_url) on public.profiles to authenticated;

-- Login per Name ----------------------------------------------------------------
-- Die App kennt nur Namen. Intern hat jeder Account eine unsichtbare Platzhalter-
-- E-Mail. Diese Funktion liefert sie für den Login, aber nur für freigegebene Spieler.

create or replace function public.login_lookup(p_name text)
returns table (status text, login_email text)
language plpgsql stable security definer set search_path = public, auth
as $$
declare
  v_name text := lower(regexp_replace(trim(p_name), '\s+', ' ', 'g'));
begin
  return query
    select p.status,
           case when p.status = 'approved' then u.email::text else null end
    from public.profiles p
    join auth.users u on u.id = p.id
    where lower(p.display_name) = v_name
       or (p.status = 'pending' and lower(p.requested_name) = v_name)
    order by (p.status = 'approved') desc
    limit 1;
end;
$$;

revoke all on function public.login_lookup(text) from public;
grant execute on function public.login_lookup(text) to anon, authenticated;

-- Admin: Registrierung freigeben (optional mit geändertem Namen) ---------------

create or replace function public.admin_approve(p_id uuid, p_name text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_name text := regexp_replace(trim(p_name), '\s+', ' ', 'g');
begin
  if not public.is_admin() then
    raise exception 'Nur für Admins';
  end if;
  if length(v_name) < 3 then
    raise exception 'Name zu kurz';
  end if;
  if exists (select 1 from public.profiles
             where status = 'approved' and lower(display_name) = lower(v_name) and id <> p_id) then
    raise exception 'Der Name "%" ist schon vergeben. Bitte ergänzen.', v_name;
  end if;
  update public.profiles
     set status = 'approved', display_name = v_name, name_conflict = false, approved_at = now()
   where id = p_id;
end;
$$;

revoke all on function public.admin_approve(uuid, text) from public;
grant execute on function public.admin_approve(uuid, text) to authenticated;

-- Admin: Spieler deaktivieren / wieder aktivieren --------------------------------

create or replace function public.admin_set_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Nur für Admins';
  end if;
  if p_status not in ('approved', 'deactivated') then
    raise exception 'Ungültiger Status';
  end if;
  if p_id = auth.uid() then
    raise exception 'Du kannst dich nicht selbst deaktivieren';
  end if;
  update public.profiles set status = p_status where id = p_id;
end;
$$;

revoke all on function public.admin_set_status(uuid, text) from public;
grant execute on function public.admin_set_status(uuid, text) to authenticated;
