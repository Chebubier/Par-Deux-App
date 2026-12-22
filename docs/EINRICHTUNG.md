# Einrichtung Meilenstein 1 (einmalig, ca. 10 Minuten)

Alles bleibt im Gratis-Plan. Nirgends eine Zahlungsmethode eintragen.

## 1. Datenbank anlegen (Supabase)
1. Supabase-Dashboard → Projekt **par-deux** → links **SQL Editor** → **New query**.
2. Den kompletten Inhalt von [`supabase/migrations/001_spieler.sql`](../supabase/migrations/001_spieler.sql) einfügen, danach ebenso [`002_rechte_service_role.sql`](../supabase/migrations/002_rechte_service_role.sql).
3. **Run** klicken. Es sollte „Success. No rows returned“ erscheinen.

## 2. Edge Function „users“ anlegen (Supabase)
Die Funktion erledigt die Registrierung ohne E-Mail sowie Passwort-Reset und Ablehnen durch den Admin.
1. Links **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Im Editor den Beispielcode in `index.ts` vollständig löschen (Strg+A, Entf) und den Inhalt von [`supabase/functions/users/index.ts`](../supabase/functions/users/index.ts) einfügen (am einfachsten über die „Raw“-Ansicht auf GitHub: Strg+A, Strg+C).
3. Unten bei **Function name** den vorgeschlagenen Namen durch `users` ersetzen (genau so, klein geschrieben).
4. **Deploy function** klicken.
5. Danach in der Funktion auf **Details** (bzw. Settings) gehen und **„Verify JWT with legacy secret“ / „Enforce JWT verification“ ausschalten** und speichern. Sonst kann sich niemand registrieren. (Die Funktion prüft Admin-Rechte selbst.)

Der geheime Schlüssel wird von Supabase automatisch an die Funktion übergeben. Du musst nichts eintragen.

## 3. Veröffentlichung einschalten (GitHub)
1. Repository **Par-Deux-App** → **Settings** → **Pages**.
2. Bei **Source** „**GitHub Actions**“ auswählen. Mehr ist nicht nötig.
3. Nach dem Merge des Pull Requests baut GitHub die App automatisch. Unter **Actions** siehst du den Fortschritt (1–2 Minuten).
4. Die App ist dann erreichbar unter: **https://chebubier.github.io/Par-Deux-App/**

## 4. Dich selbst als Admin eintragen
1. Die App öffnen, **Registrieren** wählen, deinen Vor- und Nachnamen und ein Passwort eingeben.
2. Im Supabase **SQL Editor** ausführen (deinen Namen so eintragen, wie du ihn bei der Registrierung geschrieben hast):
   ```sql
   update public.profiles
      set status = 'approved', role = 'admin', approved_at = now()
    where requested_name = 'Vorname Nachname';
   ```
3. In der App anmelden.

## 5. Auf dem iPhone installieren
Safari → App-Adresse öffnen → Teilen-Symbol → **Zum Home-Bildschirm**.

## Versteckter Admin-Bereich
Nicht verlinkt. Erreichbar unter **https://chebubier.github.io/Par-Deux-App/#/admin** (nur mit Admin-Account; die Rechte prüft der Server).
Dort: Registrierungen freigeben oder ablehnen (mit Hinweis bei doppeltem Namen), Passwörter zurücksetzen, Spieler deaktivieren.

## Automatisch im Hintergrund
- **App veröffentlichen:** bei jeder Änderung auf `main`.
- **Supabase wach halten:** täglich eine kleine Abfrage, damit das Gratis-Projekt nicht pausiert. Hinweis: GitHub schaltet zeitgesteuerte Abläufe nach 60 Tagen ohne Änderungen im Repository ab. Dann unter **Actions → Supabase wach halten → Enable workflow** wieder einschalten.

## Meilenstein 2: Matches (einmalig)
Im Supabase **SQL Editor** eine neue Query öffnen, den kompletten Inhalt von [`supabase/migrations/003_matches.sql`](../supabase/migrations/003_matches.sql) einfügen und **Run** klicken. Danach funktionieren Matches, Einladungen und die Scorekarte. Die Live-Aktualisierung für Mitspieler wird dabei automatisch eingeschaltet.

## Meilenstein 3: Leistungsklassen und Sandbox (einmalig)
Im Supabase **SQL Editor** eine neue Query öffnen, den kompletten Inhalt von [`supabase/migrations/004_lk_und_sandbox.sql`](../supabase/migrations/004_lk_und_sandbox.sql) einfügen und **Run** klicken. Danach:
- bekommt jedes gewertete Match beim Beenden automatisch neue LKs für alle Spieler,
- werden alle bisher beendeten gewerteten Matches einmalig in zeitlicher Reihenfolge nachberechnet,
- kannst du im Admin-Bereich unter **Matches** jedes Match löschen (z. B. Testmatches). Bei gewerteten Matches werden danach alle LKs komplett neu berechnet, als hätte es das Match nie gegeben,
- gibt es im Admin-Bereich die **Sandbox**: fiktive Spieler anlegen, Matches simulieren und die Formel-Werte ausprobieren. Mit „Für echte Matches übernehmen“ gelten die Sandbox-Werte für alle künftigen echten Matches.

## Spieler löschen (einmalig)
Damit du im Admin-Bereich unter **Spieler** einen Account endgültig löschen kannst (seit Migration 007 bleiben seine Matches erhalten und kein Rating ändert sich, siehe unten):
1. Im **SQL Editor** den Inhalt von [`supabase/migrations/005_spieler_loeschen.sql`](../supabase/migrations/005_spieler_loeschen.sql) ausführen.
2. **Edge Function aktualisieren:** Links **Edge Functions** → **users** → Reiter **Code**. Den kompletten Inhalt durch [`supabase/functions/users/index.ts`](../supabase/functions/users/index.ts) ersetzen (Rohtext-Link: https://raw.githubusercontent.com/Chebubier/Par-Deux-App/main/supabase/functions/users/index.ts) und **Deploy** klicken. „Verify JWT“ bleibt aus.


## Meilenstein 4: Statistiken und Profilbilder (einmalig)
Im **SQL Editor** den Inhalt von [`supabase/migrations/006_statistik_und_profilbild.sql`](../supabase/migrations/006_statistik_und_profilbild.sql) ausführen. Das legt die Funktionen für Rating-Verlauf und Head-to-Head an und den Speicher-Bucket `avatars` für Profilbilder (kostenlos im Free-Plan enthalten, Bilder werden in der App auf 256 × 256 Pixel verkleinert, also nur wenige KB pro Spieler).

## Spieler löschen ohne Neuberechnung (einmalig)
Gelöschte Spieler bleiben in ihren gespielten Matches als Name stehen, mit dem Rating, das sie damals hatten. Die Ratings der anderen ändern sich dadurch nicht.
1. Im **SQL Editor** den Inhalt von [`supabase/migrations/007_spieler_loeschen_ohne_neuberechnung.sql`](../supabase/migrations/007_spieler_loeschen_ohne_neuberechnung.sql) ausführen.
2. **Edge Function aktualisieren:** Links **Edge Functions** → **users** → Reiter **Code**. Den kompletten Inhalt durch [`supabase/functions/users/index.ts`](../supabase/functions/users/index.ts) ersetzen (Rohtext-Link: https://raw.githubusercontent.com/Chebubier/Par-Deux-App/main/supabase/functions/users/index.ts) und **Deploy** klicken. „Verify JWT“ bleibt aus.

## Formeländerungen nur ab jetzt (einmalig)
Im **SQL Editor** den Inhalt von [`supabase/migrations/008_formel_nur_ab_jetzt.sql`](../supabase/migrations/008_formel_nur_ab_jetzt.sql) ausführen. Danach merkt sich jedes gewertete Match die Formelwerte, mit denen es gerechnet wurde. Neue Werte aus der Sandbox gelten nur für spätere Matches, auch wenn nach dem Löschen eines Matches alles neu berechnet wird.

## Start-Rating 10,0 (einmalig)
Im **SQL Editor** den Inhalt von [`supabase/migrations/009_startrating_10.sql`](../supabase/migrations/009_startrating_10.sql) ausführen. Neue Spieler starten dann mit 10,0, alle bestehenden Ratings werden einmalig um 5,0 nach unten verschoben.

## Asse, Serien und Abzeichen (einmalig)
Im **SQL Editor** den Inhalt von [`supabase/migrations/010_asse_serien_abzeichen.sql`](../supabase/migrations/010_asse_serien_abzeichen.sql) ausführen. Legt nur eine Lese-Funktion an, es werden keine Daten verändert.

## Weitere Abzeichen (einmalig)
Im **SQL Editor** den Inhalt von [`supabase/migrations/012_weitere_abzeichen.sql`](../supabase/migrations/012_weitere_abzeichen.sql) ausführen. Legt nur eine Lese-Funktion an (Hattrick, Ass-König, Marathon, Stammgast, Platzarchitekt, Comeback), es werden keine Daten verändert.

## Datenschutzerklärung (einmalig)
1. Im **SQL Editor** den Inhalt von [`supabase/migrations/013_datenschutz.sql`](../supabase/migrations/013_datenschutz.sql) ausführen (speichert, wann jemand zugestimmt hat; bestehende Spieler bestätigen einmalig beim nächsten Öffnen der App).
2. **Danach** die Edge Function `users` mit der neuen `index.ts` neu deployen. Ohne Häkchen ist keine Registrierung mehr möglich.
3. Verantwortlicher, Kontakt und Supabase-Region stehen in `src/lib/privacy.ts`.

## Inaktive Matches automatisch abbrechen (einmalig, kostenlos)
Im **SQL Editor** den Inhalt von [`supabase/migrations/014_inaktive_matches_abbrechen.sql`](../supabase/migrations/014_inaktive_matches_abbrechen.sql) ausführen. Danach prüft die Datenbank jede Minute, ob in einem laufenden Match 20 Minuten lang nichts eingetragen wurde, und bricht es ohne Wertung ab. Offene Einladungen sind nicht betroffen. Genutzt wird die Erweiterung `pg_cron`, die im Free-Plan enthalten ist.

## Datenbank automatisch aufräumen (einmalig, kostenlos)
Im **SQL Editor** den Inhalt von [`supabase/migrations/015_datenbank_aufraeumen.sql`](../supabase/migrations/015_datenbank_aufraeumen.sql) ausführen. Danach räumt die Datenbank täglich um 03:23 UTC auf, das erste Mal sofort beim Ausführen (die Ergebnistabelle zeigt, wie viel gelöscht wurde):
- abgebrochene Matches und nie gestartete Einladungen nach 7 Tagen,
- abgelehnte und verfallene Einladungen in beendeten Matches,
- Sandbox-Matches bis auf die letzten 10,
- Anmelde-Protokoll nach 7 Tagen, Zeitplan-Protokoll nach 2 Tagen.

Beendete Matches, Scorekarten, Ratings, Statistiken und Spieler werden nie automatisch gelöscht. Aktuelle Größe der Datenbank (Free-Plan: 500 MB) im SQL Editor abfragen:
```sql
select pg_size_pretty(pg_database_size(current_database()));
```

## Push-Mitteilungen bei Einladungen (einmalig, kostenlos)
Web-Push über Apple/Browser kostet nichts und braucht keinen Apple-Developer-Account. Gesendet wird über die bestehende Edge Function `users` (Free-Plan: 500.000 Aufrufe pro Monat).
1. Im **SQL Editor** den Inhalt von [`supabase/migrations/011_push_mitteilungen.sql`](../supabase/migrations/011_push_mitteilungen.sql) ausführen.
2. **Edge Function aktualisieren:** Edge Functions → **users** → Code komplett durch [`supabase/functions/users/index.ts`](../supabase/functions/users/index.ts) ersetzen (Rohtext: https://raw.githubusercontent.com/Chebubier/Par-Deux-App/main/supabase/functions/users/index.ts) und **Deploy**.
3. In der App unter `#/admin` bei **Push einrichten** auf **Schlüssel erzeugen** tippen.
4. In Supabase: **Edge Functions → Secrets** (bzw. Project Settings → Edge Functions) zwei Secrets anlegen: `VAPID_PUBLIC_KEY` und `VAPID_PRIVATE_KEY` mit den beiden Werten. Der private Schlüssel gehört nur dorthin, nie ins Repo oder in einen Chat. Schlüssel danach nicht neu erzeugen.
5. Jeder Spieler: Par Deux über das Symbol auf dem Home-Bildschirm öffnen → **Profil** → **Mitteilungen aktivieren** → erlauben. (iPhone ab iOS 16.4, nur als App vom Home-Bildschirm.)
