# Par Deux – Projektkontext

> Einstiegspunkt für jede neue Session. Erst diese Datei lesen, dann die anderen.
> Stand: 19.12.2026 · Phase: **Strategie fast fertig, noch kein Code** · Backend: **Supabase Free**
> Arbeitsordner von Max: Max' lokaler Projektordner (Kopie der Markdowns unter `strategie/`)

## Was ist Par Deux?
Eine neue Golf-Variante für einen kleinen Freundeskreis:
- Beliebig viele Spieler, meist 2–5.
- Reihum denkt sich jeder Spieler ein Loch aus: **Abschlagspunkt und Zielloch** frei gewählt.
- Jedes Loch ist ein **Par 2**, egal wie schwer. 30 Schläge auf einem Loch sind möglich.
- **Zählspiel**: Am Ende zählt, wer wie viele Schläge über Par gebraucht hat.
- Die Zahl der Löcher steht vorher nicht fest (mal 10, mal 25) und wird während des Matches erweitert.

## Was soll die App können?
1. **Login** mit Benutzername (echter Vor- und Nachname) und Passwort, **ohne E-Mail**. Registrierung muss vom Admin freigegeben werden.
2. **Match starten**, Mitspieler einladen; diese **müssen mit einem Klick zustimmen**. Niemand wird ohne Zustimmung in ein Match aufgenommen.
3. **Scorekarte** (zunächst führt **ein Spieler** sie für alle; App zeigt, wer als Nächstes ein Loch wählt): Schläge pro Spieler und Loch, Anzeige über/unter Par, Löcher on the fly hinzufügen.
4. **Match abschließen**: App berechnet die neue **Leistungsklasse (LK)** aller Teilnehmer und speichert sie.
5. **Globale Rangliste**, Statistiken (LK-Verlauf, Siege, Head-to-Head), Profilbilder, How-to-Seite.
6. **Versteckter Admin-Bereich** (nur Max): Registrierungen freigeben, Passwörter zurücksetzen, **Sandbox** zum Simulieren von Matches mit fiktiven Spielern.

## Harte Rahmenbedingungen
- **Null Kosten**, bei Entwicklung und Betrieb. Keine Kreditkarte hinterlegen, die belastet werden könnte.
- **Kein Kauf von Claude-Tokens.** Ist das Kontingent leer, pausiert die Entwicklung. → Arbeit in kleinen, abgeschlossenen Schritten; Kontext immer in diesen Markdowns festhalten.
- Nicht kommerziell, kleiner Freundeskreis.
- Design: **schlicht und stilvoll**, Farben **Dunkles Teal, Neon-Limette, Weiß** (ursprünglich Dunkelgrün und Gold). Logo: P² im schrägen Wappen.

## Dateien in diesem Ordner
| Datei | Inhalt |
|---|---|
| `00-projekt-kontext.md` | Diese Übersicht |
| `01-anforderungen.md` | Funktionen, Abläufe, Datenmodell-Entwurf, Design |
| `02-hosting-analyse.md` | Hosting-Vergleich, Entscheidung Supabase, GitHub |
| `03-ranglisten-system.md` | Vorschlag für das LK-System |
| `04-offene-fragen.md` | Was Max noch entscheiden muss |
| `05-entscheidungen.md` | Log getroffener Entscheidungen |
