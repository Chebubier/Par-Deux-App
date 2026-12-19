# Par Deux

Web-App (PWA) für **Par Deux**, eine Golf-Variante für Freunde: Reihum denkt sich jeder ein Loch aus, jedes Loch ist ein Par 2, gespielt wird Zählspiel. Die App hält Matches fest und pflegt eine Rangliste mit Leistungsklassen (LK) wie im Tennis.

- App: https://chebubier.github.io/Par-Deux-App/
- Technik: React + Vite, Supabase (Free) als Backend, GitHub Pages als Hosting. Null Kosten.
- Einrichtung: [docs/EINRICHTUNG.md](docs/EINRICHTUNG.md)
- Strategie und Entscheidungen: [docs/strategie/](docs/strategie/)

## Entwicklung
```bash
npm install
npm run dev
```
Datenbank-Änderungen liegen als SQL unter `supabase/migrations/` und werden im Supabase SQL Editor ausgeführt.
Geheime Schlüssel (service_role / secret key) gehören **nie** in dieses Repository.
