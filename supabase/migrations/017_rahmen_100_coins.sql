-- Par Deux · Rahmen im Shop kosten 100 statt 80 P2 Coins
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken. Setzt Migration 016 voraus.
-- Kann gefahrlos mehrfach laufen. Wer schon einen Rahmen hat, behält ihn zum bezahlten Preis.

update public.shop_items set price = 100 where kind = 'frame';

-- Zur Kontrolle: drei Rahmen mit Preis 100
select id, price from public.shop_items where kind = 'frame' order by id;
