# Hinweise für Claude

- Projekt von Max, Sprache Deutsch. Strategie und Entscheidungen: `docs/strategie/` (zuerst `00-projekt-kontext.md` und `05-entscheidungen.md` lesen).
- Harte Regel: **null Kosten**. Keine kostenpflichtigen Dienste, Upgrades oder Abhängigkeiten.
- Stack: React + Vite + TypeScript, HashRouter, Supabase Free (Postgres, Auth, Edge Function `users`), GitHub Pages.
- Login per Name: Jeder Account hat eine zufällige Platzhalter-E-Mail; `login_lookup()` liefert sie für freigegebene Spieler.
- Datenbank-Änderungen als neue, nummerierte Datei in `supabase/migrations/`; Max führt sie im SQL Editor aus. Edge Functions deployt Max per Dashboard-Editor.
- Keine Geheimnisse (service_role / secret key) ins Repo, das Repo ist öffentlich.
- Arbeitsweise: ein Pull Request pro Meilenstein, Max merged.
- Datenbank schlank halten: Wächst eine neue Tabelle oder ein Protokoll laufend, das Aufräumen in `cleanup_database()` ergänzen (täglich per `pg_cron`). Beendete Matches, Ratings und Statistiken nie automatisch löschen.
