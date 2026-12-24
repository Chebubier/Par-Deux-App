-- Par Deux · Neue Rahmen (Holz, Golfball, Fairway) und doppelte Preise im Shop
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 016 voraus.
-- Kann gefahrlos mehrfach laufen. Migration 016 und 017 danach nicht noch einmal ausführen.
--
-- Kopfbedeckungen kosten jetzt 100, Rahmen 200 P2 Coins. Bisherige Käufe werden nicht teurer:
-- Der Kontostand rechnet mit dem damals bezahlten Preis (shop_purchases.price).
-- Wer einen alten Rahmen hat, bekommt dafür ohne Aufpreis einen neuen:
--   Diamant -> Holz, Feuer -> Golfball, Stern -> Fairway

insert into public.shop_items (id, kind, price) values
  ('holz', 'frame', 200), ('golfball', 'frame', 200), ('fairway', 'frame', 200)
on conflict (id) do nothing;

update public.shop_items set price = case kind when 'hat' then 100 else 200 end;

-- Gekaufte alte Rahmen umtauschen (bezahlter Preis und Kaufdatum bleiben)
insert into public.shop_purchases (player_id, item, price, bought_at)
select player_id, case item when 'diamant' then 'holz' when 'feuer' then 'golfball' else 'fairway' end, price, bought_at
  from public.shop_purchases
 where item in ('diamant', 'feuer', 'stern')
on conflict (player_id, item) do nothing;

update public.profiles
   set worn_frame = case worn_frame when 'diamant' then 'holz' when 'feuer' then 'golfball' else 'fairway' end
 where worn_frame in ('diamant', 'feuer', 'stern');

delete from public.shop_purchases where item in ('diamant', 'feuer', 'stern');
delete from public.shop_items where id in ('diamant', 'feuer', 'stern');

-- Zur Kontrolle: 9 Kopfbedeckungen zu 100 und 3 Rahmen zu 200
select kind as art, price as preis, count(*) as anzahl from public.shop_items group by kind, price order by kind desc;
