# Ranglisten-System: „Rating“

> Name seit 20.12.2026: **Rating**, ohne Abkürzung (vorher „Leistungsklasse/LK“, kurz auch „Par Deux Rating/PDR“). In Code und Datenbank heißen die Felder weiter `lk`; nur die Texte in der App sagen Rating.

## Vorgaben von Max (19.12.2026)
- **Nur die Platzierung zählt** (Gesamtschläge des Matches), nicht der Abstand. Grund: Glückslöcher.
- **LK-Bereich 0,0 bis 20,0**, kleiner = besser. **Start-Rating 10,0** (bis 20.12.2026: 15,0; bestehende Ratings wurden einmalig um 5,0 verschoben).
- Veränderungen sollen **spürbar** sein: nicht nur 0,1, aber auch nie 5,0.
- **Ein Sieg bringt immer etwas**, auch gegen einen viel schwächeren Gegner (z. B. LK 1,0 schlägt LK 19,0 → etwa +0,2). Der Verlierer verliert dann ebenso leicht.
- **Gleichstand = halber Sieg.**
- **Lochgewichtung:** Bis 10 Löcher zählt jedes Match gleich, darüber steigt das Gewicht leicht.
- **Mindestens 6 Löcher** für jedes Match, die Zahl steht vor dem Start fest. Ungewertete Matches sind jederzeit möglich.

## Berechnung (direkt auf der LK-Skala)
Ein Match mit n Spielern wird als **alle paarweisen Duelle** gewertet (bei 4 Spielern 6 Duelle).

**1. Gewinnerwartung** von Spieler a gegen b:
`E(a, b) = 1 / (1 + 10^((LK_a − LK_b) / 8))`
4 LK Unterschied ≈ 76 % Siegchance für den Besseren, 8 LK ≈ 91 %, 18 LK ≈ 99,4 %.

**2. Punkte pro Duell** (Gewinner w, Verlierer l):
`x = max( K · (1 − E(w, l)) ; 0,2 )`
Bei Gleichstand: `x = K · (0,5 − E(a, b))` für Spieler a (kann positiv oder negativ sein, kein Mindestwert).
Der Gewinner verbessert sich um x, der Verlierer verschlechtert sich um x. Das ist **nullsummig**, die Rangliste bläht sich nicht auf.

**3. Gewichtung und Normierung:**
`x_final = x · g(H) / (n − 1)`
- `g(H) = 1,0` für H ≤ 10 Löcher, darüber `1 + 0,02 · (H − 10)`, höchstens 1,3 (ab 25 Löchern).
- Teilen durch `n − 1`: Ein Match mit 5 Spielern bewegt die LK nicht stärker als eins mit 2.

**4. Neue LK** = alte LK − Summe aller x_final (Sieg macht die LK kleiner), begrenzt auf 0,0 bis 20,0. Anzeige mit einer Nachkommastelle, intern genauer gespeichert.

**Startparameter:** K = 2,0 · Skala 8 · Mindestgewinn 0,2 · Gewichtszuwachs 0,02 pro Loch über 10, max. 1,3. Alles in der Admin-Sandbox einstellbar und testbar.

**Maximale Veränderung** pro Match: etwa 2,0 LK (bei 25+ Löchern etwa 2,6). Also nie 5,0.

## Simulierte Beispiele (mit den Startparametern)
| Situation | LK vorher | LK nachher |
|---|---|---|
| 2 gleich starke Spieler, 10 Löcher | 10,0 / 10,0 | **9,0** / 11,0 |
| Favorit (1,0) schlägt Außenseiter (19,0) | 1,0 / 19,0 | **0,8** / 19,2 |
| Außenseiter (19,0) schlägt Favorit (1,0) | 19,0 / 1,0 | **17,0** / 3,0 |
| 12,0 schlägt 16,0 | 12,0 / 16,0 | **11,5** / 16,5 |
| 16,0 schlägt 12,0 | 16,0 / 12,0 | **14,5** / 13,5 |
| 4 gleich starke, 10 Löcher (Platz 1–4) | je 10,0 | 9,0 / 9,7 / 10,3 / 11,0 |
| 4 gleich starke, 25 Löcher (Platz 1–4) | je 10,0 | 8,7 / 9,6 / 10,4 / 11,3 |
| Gleichstand 10,0 gegen 14,0 | 10,0 / 14,0 | 10,5 / 13,5 |

Im letzten Fall verliert der Favorit etwas, weil von ihm ein Sieg erwartet wurde.

## Regeln rund um die Wertung
- **Gewertet** wird ein Match nur, wenn alle geplanten Löcher (mindestens 6) gespielt sind und nur Spieler mit Account teilnehmen.
- Vor dem letzten geplanten Loch kann ein Match nur **ungewertet abgebrochen** werden.
- **Abbruch** ist jederzeit möglich (z. B. wenn jemand spontan ausscheidet); dann keine Wertung.
- **Ungewertete Matches** (auch mit Gästen ohne Account) zählen nicht für LK und Statistiken.
- Runden müssen nicht vollständig sein.
- **Korrekturen** an abgeschlossenen Matches: offen (siehe 04). Technisch möglich, alle späteren Matches werden dann neu berechnet.

## Umsetzung (Meilenstein 3)
- Die Formel läuft in der Datenbank (`lk_after_match`), damit niemand sie im Browser manipulieren kann. Echte Matches und Sandbox nutzen dieselbe Funktion.
- Die Parameter (K, Skala, Mindestgewinn, Lochbonus, Maximalgewicht, Start-LK) stehen in der Tabelle `rating_settings`, je einmal für echte Matches (`live`) und für die Sandbox.
- Der Admin ändert in der Sandbox nur die Sandbox-Werte. Erst „Für echte Matches übernehmen“ ändert die Werte für echte Matches, und zwar nur für künftige Matches.
- Jeder Teilnehmer eines gewerteten Matches speichert LK vorher und nachher. Daraus entsteht in Meilenstein 4 der LK-Verlauf.
- Der Admin kann Matches löschen. Danach startet jeder Spieler wieder bei seiner eigenen Start-LK und alle verbleibenden gewerteten Matches werden in zeitlicher Reihenfolge neu gewertet (mit den aktuellen Formel-Werten).
