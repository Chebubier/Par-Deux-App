-- Par Deux · Zustimmung zur Datenschutzerklärung speichern
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken.
-- VOR dem Neu-Deployen der Edge Function "users" ausführen.

alter table public.profiles
  add column if not exists privacy_accepted_at timestamptz;

-- Bestehende Spieler bestätigen einmalig in der App
create or replace function public.accept_privacy()
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_approved() then raise exception 'Nicht freigegeben'; end if;
  update public.profiles set privacy_accepted_at = now()
   where id = auth.uid() and privacy_accepted_at is null;
end;
$$;

revoke all on function public.accept_privacy() from public;
grant execute on function public.accept_privacy() to authenticated;
