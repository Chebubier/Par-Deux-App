# Entscheidungslog

| Datum | Entscheidung | Begründung |
|---|---|---|
| 19.12.2026 | Erst Strategie, dann Code. Kein Code/Repo ohne Max' Freigabe. | Wunsch von Max |
| 19.12.2026 | Null Kosten, keine Kreditkarte, keine Paid-Upgrades, keine zugekauften Tokens. | Harte Vorgabe |
| 19.12.2026 | Web-App (PWA) für iPhone, kein App Store. | App-Store-Gebühr vermeiden |
| 19.12.2026 | Online-first mit lokalem Offline-Puffer. | Netz meist gut, Funklöcher abfangen |
| 19.12.2026 | Ein Scorekeeper pro Match; Teilnahme nur nach Zustimmung; Start mit den bereits Zugestimmten. | Max |
| 19.12.2026 | LK nur nach Platzierung, Bereich 0–20, Start 15, Mindestgewinn bei Sieg, Gleichstand = halber Sieg. | Max |
| 19.12.2026 | Gewertet ab 5 Löchern; Abbruch ohne Wertung jederzeit; ungewertete Matches auch mit Gästen. | Max |
| 19.12.2026 | Lochgewichtung: bis 10 Löcher gleich, darüber leicht steigend. | Max |
| 19.12.2026 | Erster Lochwähler zufällig, dann reihum. | Max |
| 19.12.2026 | Login: Vor-/Nachname + Passwort, ohne E-Mail. | Max |
| 19.12.2026 | Versteckter Admin-Bereich: Freigabe (mit Hinweis bei doppeltem Namen), Passwort-Reset, Sandbox. | Max |
| 19.12.2026 | Profilbild oder Icon-Avatar; How-to-Seite; Design schlicht und sehr modern. | Max |
| 19.12.2026 | Design „Clubhouse Night“ (Grün-Schwarz, Smaragd, Gold, Barlow Condensed + Inter). | Erstes Design wirkte zu altbacken |
| 19.12.2026 | Akzentfarbe Gold durch Neon-Limette `#C8F53C` ersetzt (auch im Logo). | Gold wirkte nicht sportlich genug |
| 20.12.2026 | Grundfarbe Teal statt Smaragd (Hue +24°), Logo P² im 12° geneigten Wappen statt Gladiatorhelm, 2 überlappt das P leicht. Dezente Limetten-Akzente (Profil-LK, Titelstrich, eigene Zeile in der Rangliste). | Helm passte nicht zu Par Deux, Grün sollte blauer werden |
| 20.12.2026 | Wertung heißt **Par Deux Rating (PDR)** statt Leistungsklasse (LK). Nur Texte, Datenbank-Felder bleiben `lk`. | Max |
| 20.12.2026 | Formel bleibt wie sie ist. Spätere Formeländerungen gelten nur ab dann, alte Matches werden nie mit neuen Werten nachgerechnet (jedes Match speichert seine Werte). Gelöschte Spieler: Matches bleiben, Ratings der anderen unverändert. | Max |
| 20.12.2026 | Statt „Par Deux Rating/PDR“ nur **Rating**, ohne Abkürzung. Im Profil das Wort deutlich kleiner als die Zahl. | Max |
| 20.12.2026 | Start-Rating 10,0 statt 15,0. Bestehende Ratings einmalig um 5,0 verschoben (Abstände bleiben, keine Neuberechnung). | Max |
| 22.12.2026 | Teal-Hintergrund spiegelt ganz leicht (Entwurf 8 „subtil“), so dunkel wie bisher, sonst spiegelt nichts. Die Spiegelung wandert nur beim Scrollen mit, keine Dauerschleife, keine Reaktion auf Neigung. | Max |
| 19.12.2026 | **Backend: Supabase Free.** | Alles im Gratis-Plan möglich |
| 19.12.2026 | **Frontend-Hosting: GitHub Pages** (kein Cloudflare). Accounts: nur GitHub + Supabase. | Ein Account weniger |
| 19.12.2026 | **Ein öffentliches Repository** (für GitHub Pages im Gratis-Plan). Keine Geheimnisse (service_role key) im Repo. | Einfachste Einrichtung |
| 19.12.2026 | Meilensteine: 1. Login + Admin-Freigabe, 2. Match + Scorekarte, 3. LK + Sandbox, 4. Rangliste, Statistiken, How-to, Design. | Max |
| 19.12.2026 | Arbeitsordner Max' lokaler Projektordner. | Max |
| 22.12.2026 | Gestartete Matches werden nach 20 Minuten ohne Eintrag automatisch ohne Wertung abgebrochen (Prüfung minütlich in der Datenbank per `pg_cron`). | Max |
| 22.12.2026 | Datenbank bleibt so schlank wie möglich und räumt täglich auf. Abgebrochene Matches und nie gestartete Einladungen werden nach 7 Tagen gelöscht, beendete Matches nie. | Max |
| 23.12.2026 | Alle Profilbilder tragen über die Feiertage eine Weihnachtsmütze, die ab 7. Januar 2027 von selbst verschwindet. | Max |
| 23.12.2026 | In-Game-Währung **P2 Coins** (Limette): pro gewertetem Match Platz 1 = 10, Platz 2 = 5, Platz 3 = 3, danach 2, jedes Ass +2, Tageslimit 5 gewertete Matches. Alte Matches zählen rückwirkend. Nie mit Echtgeld kaufbar, nur in der App nutzbar. | Max |
| 23.12.2026 | Shop: 9 Kopfbedeckungen zu 50 und 3 Rahmen zu 80 Coins, sichtbar an allen Profilbildern. Eine eigene Kopfbedeckung ersetzt die Weihnachtsmütze. | Max |
| 23.12.2026 | Löscht der Admin ein Match, werden dessen Coins zurückgenommen. Das Konto darf ins Minus, gekaufte Artikel bleiben. Der Kontostand wird deshalb aus den Matches berechnet und nicht gespeichert. | Max |
| 23.12.2026 | Pro-Badge in Signalblau neben dem Namen, überall in der App, sobald ein Rating einmal unter 1,0 lag (angezeigter Wert beginnt mit „0,“). Einmal verdient bleibt es, auch wenn das Rating wieder steigt. Wird aus dem gespeicherten besten Rating (`best_lk`) abgeleitet, nichts Neues in der Datenbank. | Max |
| 23.12.2026 | Rahmen kosten **100 statt 80 Coins** (Migration 017). Der Shop ist ein eigener Bereich in der Navigationsleiste. | Max |
| 23.12.2026 | Kopfbedeckungen im Shop im Comic-Look (dunkle Konturen, klare und matte Farbflächen, grobe Rippen, Nähte nur angedeutet) und ohne Schatten auf dem Profilbild. Formen, Farben und Sitz bleiben. | Wirkte mit Schatten wie schlecht hineinmontiert |
| 23.12.2026 | Die Lochanzahl legt der Ersteller **vor dem Match** fest, mindestens 6 (vorher offen, gewertet ab 5). Kein „Loch hinzufügen“ mehr, 2 Schläge sind bei jedem Loch vorausgewählt. Im laufenden Match steht nur noch groß, wer **gerade** aussucht (Migration 018). | Max |
| 24.12.2026 | Neue, dezentere Rahmen im Comic-Look: **Holz** (mit Efeu), **Golfball**, **Fairway**. Sie ersetzen Diamant, Feuer und Stern, gekaufte alte Rahmen werden ohne Aufpreis umgetauscht (Migration 019). | Max |
| 24.12.2026 | Preise verdoppelt: Kopfbedeckungen **100**, Rahmen **200** Coins. Frühere Käufe behalten ihren bezahlten Preis. | Max |
