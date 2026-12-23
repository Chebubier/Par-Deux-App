-- Par Deux · P2 Coins und Shop
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 012 voraus.
-- Kann gefahrlos mehrfach laufen. Bestehende Matches und Ratings werden nicht verändert.
--
-- Der Kontostand wird NICHT gespeichert, sondern aus den gewerteten Matches berechnet:
--   Kontostand = verdiente Coins aus allen gewerteten Matches - Preise der gekauften Artikel
-- Dadurch zählen alte Matches automatisch mit. Löscht der Admin ein Match, sind dessen Coins
-- ebenfalls weg. Das Konto darf dabei ins Minus rutschen, gekaufte Artikel bleiben.
-- Gespeichert werden nur Käufe (höchstens 12 Zeilen pro Spieler) und was jemand trägt.
--
-- Pro gewertetem Match: Platz 1 = 10, Platz 2 = 5, Platz 3 = 3, danach 2. Jedes Ass +2.
-- Pro Tag (deutsche Zeit) zählen nur die ersten 5 gewerteten Matches.

-- Artikel und Preise ------------------------------------------------------------------------------

create table if not exists public.shop_items (
  id    text primary key,
  kind  text not null check (kind in ('hat', 'frame')),
  price integer not null check (price > 0)
);

insert into public.shop_items (id, kind, price) values
  ('cap1',    'hat',   50), ('cap2',    'hat',   50), ('cap3',    'hat',   50),
  ('beanie1', 'hat',   50), ('beanie2', 'hat',   50), ('beanie3', 'hat',   50),
  ('visor1',  'hat',   50), ('visor2',  'hat',   50), ('visor3',  'hat',   50),
  ('diamant', 'frame', 80), ('feuer',   'frame', 80), ('stern',   'frame', 80)
on conflict (id) do nothing;

-- Käufe: price hält den bezahlten Preis fest, falls Preise später geändert werden
create table if not exists public.shop_purchases (
  player_id uuid not null references public.profiles (id) on delete cascade,
  item      text not null references public.shop_items (id),
  price     integer not null,
  bought_at timestamptz not null default now(),
  primary key (player_id, item)
);

-- Was jemand trägt: für alle freigegebenen Spieler sichtbar, wie das Profilbild
alter table public.profiles add column if not exists worn_hat   text references public.shop_items (id);
alter table public.profiles add column if not exists worn_frame text references public.shop_items (id);

alter table public.shop_items enable row level security;
alter table public.shop_purchases enable row level security;

drop policy if exists "Freigegebene lesen Artikel" on public.shop_items;
create policy "Freigegebene lesen Artikel" on public.shop_items
  for select to authenticated using (public.is_approved());

drop policy if exists "eigene Käufe lesen" on public.shop_purchases;
create policy "eigene Käufe lesen" on public.shop_purchases
  for select to authenticated using (player_id = auth.uid());

-- Schreiben läuft ausschließlich über die Funktionen unten.
revoke all on public.shop_items, public.shop_purchases from anon, authenticated;
grant select on public.shop_items, public.shop_purchases to authenticated;
grant select, insert, update, delete on public.shop_items, public.shop_purchases to service_role;

-- Coins pro Match -----------------------------------------------------------------------------------
-- Intern: alle gewerteten Matches eines Spielers mit ihren Coins (0, wenn das Tageslimit erreicht war)

create or replace function public.coins_by_match(p_id uuid)
returns table (match_id uuid, finished_at timestamptz, counted boolean, coins integer)
language sql stable security definer set search_path = public
as $$
  with mine as (
    select mp.id as pid, m.id as mid, m.finished_at, mp.place,
           row_number() over (
             partition by (m.finished_at at time zone 'Europe/Berlin')::date
             order by m.finished_at, m.created_at, m.id) as day_no
      from public.match_participants mp
      join public.matches m on m.id = mp.match_id
     where mp.player_id = p_id and mp.invite_status = 'accepted'
       and m.status = 'finished' and m.rated and m.rating_applied
  )
  select mi.mid, mi.finished_at, mi.day_no <= 5,
         case when mi.day_no > 5 then 0
              else case mi.place when 1 then 10 when 2 then 5 when 3 then 3 else 2 end
                 + 2 * (select count(*)::int from public.scores s
                         where s.participant_id = mi.pid and s.strokes = 1)
         end
    from mine mi;
$$;

-- Eigener Kontostand ----------------------------------------------------------------------------------

create or replace function public.my_wallet()
returns table (balance integer, earned integer, spent integer, matches_today integer, owned text[])
language sql stable security definer set search_path = public
as $$
  with e as (
    select coalesce(sum(c.coins), 0)::int as earned,
           count(*) filter (where (c.finished_at at time zone 'Europe/Berlin')::date
                                = (now() at time zone 'Europe/Berlin')::date)::int as today
      from public.coins_by_match(auth.uid()) c
  ), s as (
    select coalesce(sum(price), 0)::int as spent,
           coalesce(array_agg(item order by bought_at), '{}') as owned
      from public.shop_purchases where player_id = auth.uid()
  )
  select e.earned - s.spent, e.earned, s.spent, e.today, s.owned
    from e, s
   where public.is_approved();
$$;

-- Eigene Coins aus einem Match (für die Ergebnisseite)
create or replace function public.my_match_coins(p_match uuid)
returns table (counted boolean, coins integer)
language sql stable security definer set search_path = public
as $$
  select c.counted, c.coins from public.coins_by_match(auth.uid()) c
   where c.match_id = p_match and public.is_approved();
$$;

-- Tragen und ablegen: nur gekaufte Artikel. p_item = null legt ab. ----------------------------------------

create or replace function public.wear_item(p_kind text, p_item text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_approved() then raise exception 'Nicht freigegeben'; end if;
  if p_kind is null or p_kind not in ('hat', 'frame') then raise exception 'Unbekannter Artikel'; end if;
  if p_item is not null and not exists (
       select 1 from public.shop_purchases sp join public.shop_items i on i.id = sp.item
        where sp.player_id = auth.uid() and sp.item = p_item and i.kind = p_kind) then
    raise exception 'Dieser Artikel gehört dir noch nicht';
  end if;
  if p_kind = 'hat' then
    update public.profiles set worn_hat = p_item where id = auth.uid();
  else
    update public.profiles set worn_frame = p_item where id = auth.uid();
  end if;
end;
$$;

-- Kaufen: prüft Preis und Kontostand auf dem Server und zieht den Artikel gleich an --------------------------

create or replace function public.buy_item(p_item text)
returns void
language plpgsql security definer set search_path = public
as $$
declare
  v_item public.shop_items;
  v_balance integer;
begin
  if not public.is_approved() then raise exception 'Nicht freigegeben'; end if;
  select * into v_item from public.shop_items where id = p_item;
  if not found then raise exception 'Unbekannter Artikel'; end if;

  -- Eigenes Profil sperren: Zwei Käufe gleichzeitig können das Konto nicht doppelt belasten
  perform 1 from public.profiles where id = auth.uid() for update;
  if exists (select 1 from public.shop_purchases where player_id = auth.uid() and item = p_item) then
    raise exception 'Diesen Artikel hast du schon';
  end if;
  select w.balance into v_balance from public.my_wallet() w;
  if v_balance < v_item.price then
    raise exception 'Dafür reichen deine P2 Coins noch nicht';
  end if;

  insert into public.shop_purchases (player_id, item, price) values (auth.uid(), p_item, v_item.price);
  perform public.wear_item(v_item.kind, p_item);
end;
$$;

-- Rechte ------------------------------------------------------------------------------------------------------

revoke all on function public.coins_by_match(uuid) from public, anon, authenticated;
revoke all on function public.my_wallet() from public, anon;
revoke all on function public.my_match_coins(uuid) from public, anon;
revoke all on function public.wear_item(text, text) from public, anon;
revoke all on function public.buy_item(text) from public, anon;
grant execute on function public.my_wallet() to authenticated;
grant execute on function public.my_match_coins(uuid) to authenticated;
grant execute on function public.wear_item(text, text) to authenticated;
grant execute on function public.buy_item(text) to authenticated;
