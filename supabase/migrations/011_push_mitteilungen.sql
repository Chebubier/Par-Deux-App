-- Par Deux · Push-Mitteilungen bei Einladungen
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 010 voraus.
--
-- Speichert pro Gerät die Push-Adresse (vom Browser bzw. von Apple vergeben, kostenlos).
-- Gesendet wird von der Edge Function "users". Jedes Match benachrichtigt höchstens einmal.

create table if not exists public.push_subscriptions (
  endpoint   text primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;
-- Keine Policies: Lesen und Schreiben nur über die Funktionen unten bzw. die Edge Function.
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

alter table public.matches add column if not exists invites_notified_at timestamptz;

-- Gerät für Mitteilungen anmelden (oder auf den aktuellen Spieler umschreiben)
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_approved() then raise exception 'Nicht freigegeben'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000
     or length(p_p256dh) > 200 or length(p_auth) > 100 then
    raise exception 'Ungültige Push-Daten';
  end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
end;
$$;

-- Gerät abmelden
create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language sql security definer set search_path = public
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- Ist dieses Gerät angemeldet?
create or replace function public.has_push_subscription(p_endpoint text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid());
$$;

revoke all on function public.save_push_subscription(text, text, text) from public;
revoke all on function public.delete_push_subscription(text) from public;
revoke all on function public.has_push_subscription(text) from public;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.delete_push_subscription(text) to authenticated;
grant execute on function public.has_push_subscription(text) to authenticated;
