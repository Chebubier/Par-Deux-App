import { Link } from 'react-router-dom'
import { PRIVACY } from '../lib/privacy'
import TopLogo from '../components/TopLogo'

/** Datenschutzerklärung. Erreichbar mit und ohne Anmeldung unter #/datenschutz. */
export default function Privacy({ loggedIn = false }: { loggedIn?: boolean }) {

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Datenschutz</h1>
        <TopLogo />
      </header>

      <section className="card howto">
        <h2>Kurz gesagt</h2>
        <ul>
          <li>Par Deux ist eine private, kostenlose App für einen Freundeskreis. Es gibt keine Werbung, kein Tracking und keine Analyse-Dienste.</li>
          <li>Gespeichert wird nur, was das Spiel braucht: dein Name, dein Passwort (verschlüsselt), deine Matches und dein Rating.</li>
          <li>Deine Daten werden nicht verkauft und nur an die unten genannten technischen Dienstleister weitergegeben.</li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Verantwortlich</h2>
        <p>
          {PRIVACY.controller}
          <br />
          {PRIVACY.contact}
        </p>
      </section>

      <section className="card howto">
        <h2>Welche Daten</h2>
        <ul>
          <li>
            <strong>Account:</strong> Vor- und Nachname, Passwort (nur als verschlüsselter Hash, niemand kann es lesen),
            Freigabe-Status und Zeitpunkt der Registrierung. Eine E-Mail-Adresse wird nicht abgefragt; intern bekommt
            jeder Account eine zufällige Platzhalter-Adresse.
          </li>
          <li>
            <strong>Spieldaten:</strong> Matches, Einladungen, Schläge pro Loch, Platzierungen, Rating, Statistiken und
            Abzeichen. Diese sind für alle freigegebenen Spieler sichtbar (Rangliste, Profile, Scorekarten).
          </li>
          <li>
            <strong>P2 Coins und Shop (auch Spieldaten):</strong> Dein Kontostand wird aus deinen gewerteten Matches
            berechnet. Gespeichert wird, welche Artikel du wann für wie viele Coins gekauft hast und was du gerade
            trägst. Was du an deinem Profilbild trägst, sehen alle freigegebenen Spieler. Kontostand und Käufe zeigt die
            App nur dir. P2 Coins haben keinen Geldwert, es werden keine Zahlungsdaten erhoben.
          </li>
          <li>
            <strong>Profilbild (freiwillig):</strong> Wird als Bild-Datei gespeichert und ist über seine Adresse
            öffentlich abrufbar. Du kannst es jederzeit im Profil entfernen.
          </li>
          <li>
            <strong>Mitteilungen (freiwillig):</strong> Wenn du sie einschaltest, speichern wir die Push-Adresse deines
            Geräts. Einladungen werden verschlüsselt über den Push-Dienst von Apple (bzw. deines Browsers) zugestellt.
            Ausschalten im Profil oder beim Abmelden löscht die Adresse.
          </li>
          <li>
            <strong>Technische Daten:</strong> Beim Aufruf der App verarbeiten die Server deine IP-Adresse und
            Browser-Angaben, um die Seite auszuliefern, und speichern sie kurzzeitig in Server-Protokollen.
          </li>
          <li>
            <strong>Auf deinem Gerät:</strong> Die Anmeldung wird im Speicher deines Browsers gehalten, damit du
            angemeldet bleibst. Es gibt keine Werbe- oder Tracking-Cookies.
          </li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Wozu und auf welcher Grundlage</h2>
        <ul>
          <li>
            Account, Spieldaten und technische Daten: um dir die App bereitzustellen
            (Art. 6 Abs. 1 lit. b DSGVO, Nutzungsverhältnis).
          </li>
          <li>Profilbild und Mitteilungen: nur mit deiner Einwilligung (Art. 6 Abs. 1 lit. a DSGVO), jederzeit widerrufbar.</li>
          <li>
            Ergebnisse vergangener Matches bleiben nach einer Löschung bestehen, damit Ranglisten und Ratings der
            anderen Spieler stimmen (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO).
          </li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Dienstleister</h2>
        <ul>
          <li>
            <strong>GitHub Pages</strong> (GitHub Inc., USA) liefert die App aus. GitHub ist nach dem EU-US Data
            Privacy Framework zertifiziert.
          </li>
          <li>
            <strong>Supabase</strong> (Supabase Inc., USA) speichert Datenbank, Logins, Profilbilder und verschickt
            Mitteilungen. Serverstandort: {PRIVACY.supabaseRegion}. Grundlage für mögliche Zugriffe aus den USA sind
            die EU-Standardvertragsklauseln.
          </li>
          <li>
            <strong>Apple Push-Dienst</strong> (nur bei eingeschalteten Mitteilungen) stellt Einladungen auf dein Gerät
            zu.
          </li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Wie lange</h2>
        <ul>
          <li>Account, Profilbild und Push-Adresse: bis du die Löschung verlangst oder der Account gelöscht wird.</li>
          <li>
            Bei einer Löschung wird dein Account entfernt. In bereits gespielten Matches bleibt dein Name mit
            Ergebnis als Gast-Eintrag stehen, ohne Verbindung zu einem Account.
          </li>
          <li>Käufe im Shop und getragene Artikel: bis dein Account gelöscht wird, dann werden sie mit gelöscht.</li>
          <li>Abgelehnte Registrierungen werden sofort gelöscht.</li>
          <li>Abgebrochene Matches und nie gestartete Einladungen werden nach 7 Tagen automatisch gelöscht.</li>
          <li>Das Anmelde-Protokoll in der Datenbank wird nach 7 Tagen automatisch gelöscht.</li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Deine Rechte</h2>
        <p>
          Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
          Datenübertragbarkeit und Widerspruch sowie das Recht, eine Einwilligung jederzeit zu widerrufen. Melde dich
          dafür einfach beim Verantwortlichen. Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde
          beschweren.
        </p>
        <p className="muted small">Stand: {PRIVACY.updated}</p>
      </section>

      {!loggedIn && (
        <p className="muted small center-text">
          <Link to="/">Zur Anmeldung</Link>
        </p>
      )}
    </div>
  )
}
