# Hosting- und Backend-Analyse (Stand 19.12.2026)

Ziel: **dauerhaft 0 €**, ohne Kreditkarte, für ca. 5–20 Nutzer.
Die Last der App ist winzig (ein paar Matches pro Woche, je wenige hundert Schreibvorgänge). **Alle** unten genannten Free-Tiers reichen mengenmäßig locker. Entscheidend sind daher nicht die Limits, sondern: Kostenrisiko, Pausieren, Server-Logik und Datenmodell.

## Vorab: App-Form
**PWA statt nativer App.** Apple verlangt für den App Store / TestFlight-Verteilung das Developer Program (99 $/Jahr), Google Play kostet 25 $ einmalig. Eine PWA ist kostenlos, läuft auf iOS und Android und lässt sich wie eine App auf den Home-Bildschirm legen.

## Kandidaten

### 1. Google Firebase – Spark-Plan (kostenlos)
**Was drin ist:** Authentication (E-Mail/Passwort, Google u.a.; Telefon-SMS nicht frei), Cloud Firestore mit Gratiskontingent (Größenordnung 50.000 Lesevorgänge und 20.000 Schreibvorgänge pro Tag), Firebase Hosting mit Gratiskontingent.
**Was fehlt bzw. Haken:**
- **Keine Cloud Functions im Spark-Plan.** Die LK-Berechnung muss also im Browser eines Spielers laufen. Das ist machbar (Firestore-Transaktion + Security Rules), aber weniger robust: Ein Spieler mit altem App-Stand oder abgebrochener Verbindung kann inkonsistente Werte schreiben.
- **Cloud Storage (z. B. Profilbilder) erfordert seit der Umstellung (angekündigt Sept. 2024) den Blaze-Plan.** Im Spark-Plan sind keine Buckets mehr nutzbar.
- Blaze (Pay-as-you-go) braucht eine Kreditkarte. Budget-Alarme **deckeln keine Kosten**, sie warnen nur. → Für Max' Null-Kosten-Regel **ausgeschlossen**.
- Firestore ist eine Dokumenten-DB. Ranglisten, Historie und Auswertungen (z. B. Head-to-Head) sind dort umständlicher als in SQL.
**Pluspunkte:** Kein Pausieren bei Inaktivität. Beim Überschreiten eines Kontingents wird das Produkt nur bis Monatsende abgeschaltet, es entstehen **keine** Kosten. Sehr ausgereift, gute Offline-Unterstützung im Firestore-SDK.
**Urteil:** Funktioniert, aber die fehlenden Functions sind für unseren Kern (faire, atomare LK-Berechnung) der größte Nachteil.

### 2. Supabase – Free-Plan
**Was drin ist:** Postgres-Datenbank (500 MB), Auth (50.000 MAU), 1 GB Datei-Speicher, 5 GB Egress, Edge Functions (500.000 Aufrufe), Realtime (200 gleichzeitige Verbindungen), 2 aktive Projekte. Keine Kreditkarte nötig.
**Haken:**
- **Pausiert nach 7 Tagen geringer Aktivität.** Wiederherstellen per Klick im Dashboard ist bis zu 1 Jahr möglich, Daten bleiben erhalten. In der Golf-Winterpause würde das passieren. Gegenmittel: ein kostenloser, automatischer „Ping“ (z. B. GitHub-Actions-Zeitplan, 1× täglich) oder einfach bei Bedarf manuell fortsetzen.
- Der eingebaute E-Mail-Versand von Supabase Auth ist stark gedrosselt (für Tests gedacht). Für einen Freundeskreis reicht Login per E-Mail + Passwort oder per Google; Magic-Links/Massen-Mails eher nicht.
**Pluspunkte:**
- **Relationale SQL-Datenbank** passt perfekt zu Spielern, Matches, Löchern, Scores und Rangliste.
- **LK-Berechnung serverseitig** als Postgres-Funktion (RPC): „Match beenden“ berechnet und speichert alles in einer einzigen Transaktion. Fair, konsistent, nicht manipulierbar.
- Row Level Security für Rechte (nur Teilnehmer dürfen Scores eintragen).
- Realtime für die Live-Scorekarte auf mehreren Handys.
**Urteil:** Fachlich die beste Passung. Einziger echter Nachteil ist das Pausieren, und das ist beherrschbar.

### 3. PocketBase (selbst gehostet oder PocketBase Cloud)
**Was es ist:** Open-Source-Backend in einer einzigen Datei (SQLite, Auth, Realtime, Admin-UI).
**Haken:** Braucht einen Server, der dauerhaft läuft. Kostenlose Optionen sind wackelig: Fly.io gibt ohne Karte nur ein Startguthaben, mit Karte 5 $/Monat Guthaben (danach Kosten), Render-Gratisdienste schlafen nach 15 Minuten ein und haben keinen dauerhaften Speicher. Oracle Cloud „Always Free“ verlangt eine Kreditkarte. PocketBase Cloud hat laut einem (vom Anbieter verfassten) Vergleich einen Gratis-Plan mit 50 MB; PocketHost bietet nur eine Testphase. Eigener Rechner/Raspberry Pi zu Hause ginge, ist aber Wartungsaufwand und Stromkosten.
**Urteil:** Technisch schön, aber für „garantiert 0 € ohne Wartung“ das unsicherste Modell. Nicht empfohlen.

### 4. Weitere kurz geprüft
- **Cloudflare (Pages + Workers + D1):** Großzügig, keine Karte, kein Schlafen. Aber Auth muss man selbst bauen → mehr Code = mehr Tokens. Gut als reines Frontend-Hosting.
- **Appwrite Cloud, Neon, Turso u.a.:** möglich, bieten aber gegenüber Supabase keinen Vorteil für diesen Fall.

## Frontend-Hosting (für die PWA)
Kostenlos und ohne Karte: **Cloudflare Pages**, Netlify, Vercel (Hobby, nicht kommerziell, passt) oder Firebase Hosting. Adresse wäre eine Gratis-Subdomain (z. B. `par-deux.pages.dev`); eine eigene Domain würde Geld kosten. Hinweis: **GitHub Pages ist im Gratis-Plan nur für öffentliche Repositories** verfügbar.

## Entscheidungshilfe: Supabase vs. Firebase (oberste Priorität: 0 €)

### Kosten-Sicherheit
| | Supabase Free | Firebase Spark |
|---|---|---|
| Kreditkarte nötig | Nein | Nein |
| Was passiert bei Überschreiten der Limits? | Keine Kosten; Supabase schränkt das Projekt ein bzw. bittet um ein Upgrade | Keine Kosten; das Produkt wird bis Monatsende abgeschaltet |
| Gefahr, versehentlich in einen Bezahlplan zu rutschen | Gering: Upgrade auf Pro ist ein bewusster Schritt mit Karte; Pro hat außerdem eine Ausgabenbremse | Mittel: Für Functions und Datei-Speicher verlangt Firebase Blaze. Blaze hat **keine harte Kostengrenze**, nur Warnungen |
| Brauchen wir für unsere Funktionen einen Bezahlplan? | **Nein**, alles geht im Free-Plan | **Teilweise ja**, siehe unten |

→ Beim Kriterium Kosten sind beide sicher, **solange niemand eine Karte hinterlegt**. Firebase „lockt“ aber an mehreren Stellen in Richtung Blaze, Supabase nicht.

### Passt es zu Max' Anforderungen?
| Anforderung | Supabase Free | Firebase Spark |
|---|---|---|
| Login mit Name + Passwort, ohne E-Mail | Ja, über unsichtbare Platzhalter-Adresse | Ja, gleicher Trick |
| Registrierung erst nach Admin-Freigabe | Ja (Status `pending` + Datenbank-Regeln) | Ja (Status-Feld + Security Rules) |
| **Admin setzt Passwort zurück** | **Ja**, über eine kostenlose Edge Function mit Admin-Rechten | **Nein, nicht im Browser.** Braucht das Admin-SDK, also Cloud Functions (nur Blaze) oder ein Skript, das Max lokal auf seinem PC startet |
| Zustimmung zum Match erzwingen | Ja (Row Level Security in SQL) | Ja (Security Rules) |
| LK-Berechnung fair und atomar | **Ja, auf dem Server** (Postgres-Funktion) | Nur im Browser des Scorekeepers; absicherbar, aber aufwendiger |
| Admin-Sandbox mit derselben Formel | Ja, dieselbe SQL-Funktion mit Sandbox-Daten | Ja, Formel im Browser |
| Offline-Puffer | Selbst gebaut (einfach, da nur ein Schreiber) | **Eingebaut** im Firestore-SDK |
| Live-Ansicht für Mitspieler | Ja (Realtime) | Ja (Snapshots) |
| Rangliste/Statistiken | SQL, sehr bequem | Dokumenten-DB, umständlicher |

### Weitere Vor- und Nachteile
**Supabase**
- + Weniger Code für Rangliste, Statistiken und Rechte → spart Claude-Tokens.
- + Daten lassen sich jederzeit als normale Postgres-Datenbank exportieren (kein Lock-in).
- – **Pausiert nach 7 Tagen ohne Aktivität** (z. B. Winterpause). Daten bleiben, Fortsetzen per Klick im Dashboard. Kann mit einem kostenlosen täglichen Ping (GitHub Actions) vermieden werden.
- – Nur 2 Gratis-Projekte pro Konto (reicht: 1 für die App; Sandbox liegt im selben Projekt).

**Firebase**
- + Pausiert nie, sehr ausgereift, Offline eingebaut.
- – Passwort-Reset durch Admin und serverseitige LK-Berechnung gehen im Gratis-Plan nicht sauber.
- – Profilbilder o. Ä. bräuchten Blaze (seit 2024).

### Fazit
Mit Max' neuen Anforderungen (Admin-Passwort-Reset, Freigabe, Sandbox) spricht noch mehr für **Supabase**: Alles läuft im Gratis-Plan, ohne Workarounds und ohne Anreiz zum Upgrade. Das einzige Minus, das Pausieren, kostet kein Geld, sondern höchstens einen Klick.

## Entscheidung (19.12.2026): Supabase Free + GitHub Pages

### Ist Supabase wirklich 100 % kostenlos?
**Ja, solange keine Kreditkarte hinterlegt und nie auf „Pro“ upgegradet wird.**
- Der Free-Plan wird ohne Zahlungsmittel genutzt. Ohne Karte kann nichts abgebucht werden.
- Überschreitet man ein Kontingent, **zahlt man nichts**. Supabase warnt zuerst und schränkt dann den Dienst ein (z. B. Projekt pausieren, Datenbank nur lesbar, API-Fehler 402), bis sich das Kontingent im nächsten Zyklus erneuert.
- Für unseren Umfang ist das praktisch ausgeschlossen (siehe Rechnung unten).
- Restrisiko: Anbieter können Gratis-Pläne in Zukunft ändern. Dann würde Supabase vorher informieren, und wir könnten die Daten (normales Postgres) exportieren und umziehen. Kosten entstehen auch dann nicht automatisch.

### Profilbilder
- Supabase Free enthält **1 GB Datei-Speicher** und 5 GB Datenverkehr pro Monat.
- Die App verkleinert jedes Bild schon im Handy auf ca. 256×256 px (rund 30–50 KB). 20 Spieler belegen damit **unter 1 MB**, also weniger als 0,1 % des Kontingents.
- Die Bilder werden vom Browser zwischengespeichert, der Datenverkehr bleibt minimal.
- → **Profilbilder bleiben kostenlos.**

### Pausieren
Nach 7 Tagen ohne Aktivität pausiert das Projekt (kostenlos, Daten bleiben). Lösung: ein automatischer täglicher Ping über GitHub Actions (bei öffentlichen Repos unbegrenzt, bei privaten 2.000 Minuten/Monat; der Ping braucht unter 1 Minute pro Tag). Alternativ fortsetzen per Klick.

### Frontend-Hosting: GitHub Pages
Max hat sich für **GitHub Pages** entschieden (ein Account weniger als mit Cloudflare). Kostenlos, keine Karte, schläft nie. Adresse z. B. `<github-name>.github.io/par-deux`.
- **Wichtig:** Im Gratis-Plan funktioniert GitHub Pages **nur mit öffentlichen Repositories**. Der Quellcode ist dann für jeden im Internet lesbar.
- Das ist **kein Sicherheitsproblem**, wenn wir es richtig machen: Der Supabase-„anon key“ ist ohnehin für den Browser gedacht und öffentlich. Geschützt werden die Daten durch die Datenbank-Regeln (Row Level Security). Der geheime **service_role key** (für Passwort-Reset durch den Admin) liegt **nur** als Geheimnis in der Supabase Edge Function und **niemals** im Repository.
- Variante, falls der Code privat bleiben soll: Quellcode in einem **privaten** Repository, eine GitHub Action kopiert nur die fertige App in ein zweites, **öffentliches** Repository mit Pages. Gleicher Account, etwas mehr Einrichtung.
- Keep-alive-Ping für Supabase über GitHub Actions (bei öffentlichen Repos unbegrenzt kostenlos).

## GitHub: brauchen wir es?
**Empfehlung: Ja, einen kostenlosen GitHub-Account anlegen.** Es geht theoretisch ohne (Code nur in deinem Ordner), aber:
- **Sicherung und Versionsgeschichte:** Jede Änderung ist nachvollziehbar und rückgängig machbar. Geht der PC kaputt, ist der Code nicht weg.
- **Ich kann direkt im Repository arbeiten** und Änderungen als nachvollziehbare Schritte einreichen. Ohne GitHub müsste jede Datei einzeln auf deinen PC kopiert werden, was mehr Tokens kostet.
- **Hosting:** GitHub Pages veröffentlicht die App bei jeder Änderung automatisch.
- **Keep-alive-Ping** für Supabase läuft über GitHub Actions.
- Kosten: **GitHub Free** reicht vollständig. Keine Karte nötig.

Benötigte Gratis-Accounts insgesamt: **GitHub und Supabase.** Bei allen gilt: keine Zahlungsdaten eingeben, kein Upgrade.

## Quellen
- Supabase Billing-FAQ (Verhalten bei Überschreitung): https://supabase.com/docs/guides/platform/billing-faq
- GitHub-Pläne (Pages nur öffentlich im Free-Plan, 2.000 Actions-Minuten): https://docs.github.com/en/get-started/learning-about-github/githubs-plans
- Firebase-Preispläne: https://firebase.google.com/docs/projects/billing/firebase-pricing-plans
- Firebase Preise: https://firebase.google.com/pricing
- Cloud Storage for Firebase, Änderungen (Sept. 2024): https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024
- Supabase Preise: https://supabase.com/pricing
- Supabase Pausieren: https://supabase.com/docs/guides/platform/free-project-pausing
- Free-Tier-Vergleich (Sept. 2026): https://flaviocopes.com/hosting-free-tiers/
- PocketBase Cloud vs. PocketHost: https://dev.to/tienbuilds/pocketbase-cloud-vs-pockethost-an-honest-pricing-breakdown-5da5
