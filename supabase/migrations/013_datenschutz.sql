-- Par Deux · Zustimmung zur Datenschutzerklärung speichern
-- Im Supabase SQL Editor komplett einfügen und "Run" klicken.
-- VOR dem Neu-Deployen der Edge Function "users" ausführen.

alter table public.profiles
  add column if not exists privacy_accepted_at timestamptz;
