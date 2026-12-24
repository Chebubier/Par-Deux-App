# Anforderungen

## Rollen
- **Spieler**: Account mit Benutzername (echter Vor- und Nachname) + Passwort, aktuelle LK.
- **Scorekeeper**: der Spieler, der das Match startet, führt die Scorekarte für alle (vorerst nur er).
- **Admin** (Max): versteckter Admin-Bereich, siehe unten.

## Kernabläufe
### 1. Registrierung / Login
- Registrieren mit **Vor- und Nachname als Benutzername** und Passwort. **Keine E-Mail-Adresse.**
- Nach der Registrierung ist der Account **„wartend“**. Er kann nichts sehen oder tun, bis der Admin ihn freigibt. Erst dann wird der Spieler (mit Start-LK) angelegt.
- „Passwort vergessen“ gibt es nicht per Mail. Der Spieler wendet sich an den Admin, der das Passwort zurücksetzt.
- Technischer Hinweis: Supabase und Firebase verlangen intern eine E-Mail. Wir erzeugen daraus unsichtbar eine Platzhalter-Adresse (z. B. `max.mustermann@pardeux.invalid`) und schalten die E-Mail-Bestätigung ab. Der Nutzer sieht davon nichts.

### Profil
- Profilbild hochladen (wird im Browser auf ca. 256×256 px verkleinert und komprimiert). Ohne Bild: Icon-Avatar (z. B. Initialen in Limette auf Dunkelgrün).

### 2. Match anlegen
1. Spieler A tippt „Neues Match“ und wählt Mitspieler aus der Liste der freigegebenen Spieler.
2. Eingeladene sehen die Einladung und tippen **„Beitreten“** oder „Ablehnen“.
3. **Nur wer zugestimmt hat, ist Teilnehmer.** Die Datenbank-Regeln verhindern, dass jemand ohne eigene Zustimmung eingetragen wird (nicht nur die Oberfläche).
4. A kann das Match **mit denen starten, die schon zugestimmt haben**. Offene Einladungen verfallen beim Start.
5. Beim Anlegen wählt A: **gewertet** oder **ungewertet**. Nur ungewertete Matches dürfen **Gäste ohne Account** enthalten (Gast = nur ein Name, kein Login).

### 3. Während des Matches
- Scorekarte als Tabelle: Zeilen = Löcher, Spalten = Spieler.
- Die Lochanzahl (6 bis 36) legt der Ersteller beim Anlegen fest. „Weiter zu Loch X“ öffnet das nächste Loch (Par 2 fix).
- **Wer wählt als Nächstes?** Die App bestimmt beim Start **zufällig**, wer das erste Loch auswählt, danach geht es **reihum**. Die App zeigt deutlich an, wer gerade dran ist, und speichert pro Loch, wer es gewählt hat. Runden müssen nicht vollständig sein.
- Pro Loch und Spieler: Schläge mit großen +/– Buttons eintragen, 2 ist immer vorausgewählt.
- Laufende Summe: Schläge gesamt und **+/– zu Par**.
- Nur der Scorekeeper schreibt. Die anderen können die Scorekarte live ansehen (Lesen).
- **Offline-Puffer:** Eingaben werden sofort lokal auf dem Handy gespeichert und bei Netz synchronisiert. Bei einem einzigen Schreiber ist das einfach und schützt vor Funklöchern.

### 4. Match abschließen
- Scorekeeper tippt „Match beenden“. **Keine Bestätigung** durch die Mitspieler nötig.
- „Beenden“ erst nach dem letzten geplanten Loch. Davor gibt es nur „Abbrechen (ohne Wertung)“.
- „Abbrechen (ohne Wertung)“ ist jederzeit möglich, z. B. wenn jemand spontan ausscheidet.
- LK-Berechnung **nur nach Platzierung** (siehe `03-ranglisten-system.md`), einmalig und atomar auf dem Server.
- Ergebnisübersicht: Platzierung, +/– Par, LK alt → neu.

### 5. Rangliste & Statistiken
- Globale Rangliste nach LK.
- Spielerprofil: **LK-Verlauf** (Diagramm), **Anzahl Siege**, **Anzahl gespielter Matches**, **beste jemals erreichte LK**, letzte Matches.
- **Head-to-Head** mit einem anderen Spieler: Bilanz der direkten Duelle. Der im Vergleich bessere Spieler wird **größer** dargestellt, mit einem **grünen Dreieck (Spitze nach oben)** neben dem Profilbild; der schwächere **kleiner**, mit einem **roten Dreieck (Spitze nach unten)**.
- Es zählen nur gewertete Matches.

### How-to
- Kurze Erklärseite in drei Teilen: **das Spiel**, **die App**, **das LK-System**. So kurz wie möglich, so lang wie nötig.

### 6. Versteckter Admin-Bereich
- Nicht verlinkt; nur für Accounts mit Admin-Rolle erreichbar (serverseitig geprüft, nicht nur versteckt).
- **Registrierungen freigeben oder ablehnen.** Ist der Name schon vergeben, zeigt die App dem Admin einen **Hinweis**; der Admin ergänzt den Namen (z. B. „Max Müller (Berlin)“) und gibt dann frei.
- **Passwort eines Spielers zurücksetzen** (Admin vergibt ein neues Passwort und gibt es dem Spieler persönlich).
- **Sandbox:** fiktive Spieler mit frei wählbarer LK anlegen, Matches simulieren (Platzierungen eingeben oder zufällig erzeugen), LK-Entwicklung und Rangliste ansehen. Die Sandbox ist **vollständig getrennt** von echten Daten und benutzt **dieselbe** Berechnungsfunktion wie echte Matches. Sandbox jederzeit zurücksetzbar.

## Datenmodell (Skizze)
- `players` (id, display_name, avatar_url, best_lk, role: `player` | `admin`, status: `pending` | `approved` | `rejected`, rating, matches_played, lk)
- `matches` (id, created_by, scorekeeper_id, rated: ja/nein, status: `inviting` | `running` | `finished` | `aborted`, first_chooser, is_sandbox, started_at, finished_at)
- `guests` (id, match_id, name) – nur in ungewerteten Matches
- `match_players` (match_id, player_id, invite_status: `invited` | `accepted` | `declined`, place, rating_before, rating_after)
- `holes` (id, match_id, number, chosen_by, par = 2)
- `scores` (hole_id, player_id, strokes)
- `rating_history` (player_id, match_id, rating, lk, at)
- Sandbox: eigene Tabellen oder dieselben Tabellen mit `is_sandbox = true` und fiktiven Spielern, die nie in der echten Rangliste erscheinen.

## Technische Leitplanken
- **Web-App (PWA)** für iPhone: in Safari öffnen, „Zum Home-Bildschirm“. Kein App Store.
- Kostenloses Backend, siehe `02-hosting-analyse.md`.
- Sprache: Deutsch.

## Design: „Clubhouse Night“ (gewählt am 19.12.2026)
- Hintergrund Teal-Schwarz `#0B1414`, Flächen `#132120` mit Rand `#1F3331` (seit 20.12., vorher grüner)
- Teal `#1DB9B8` (positiv, unter Par), tiefes Teal `#0F5B5C` → `#0B393A`
- Neon-Limette `#C8F53C` (Haupt-Buttons, Akzente; ersetzt Gold), Weiß `#F4F7F5`
- Schrift: **Barlow Condensed** (Überschriften, Zahlen, Buttons; groß, kursiv, Großbuchstaben wie auf einer Anzeigetafel) + **Inter** (Fließtext)
- Modern und sportlich: flache Karten, große Zahlen, große Touch-Flächen
