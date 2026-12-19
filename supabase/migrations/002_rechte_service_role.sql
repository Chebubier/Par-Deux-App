-- Par Deux · Fix zu Meilenstein 1
-- Neue Supabase-Projekte vergeben Tabellenrechte nicht mehr automatisch.
-- Die Edge Function "users" arbeitet als service_role und braucht diese Rechte.

grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles to service_role;

-- Aufräumen: Accounts aus fehlgeschlagenen Registrierungen ohne Profil entfernen
delete from auth.users u
 where not exists (select 1 from public.profiles p where p.id = u.id);
