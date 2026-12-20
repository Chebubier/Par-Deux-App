import { Link } from 'react-router-dom'
import TopLogo from '../components/TopLogo'

export default function HowTo() {
  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">So geht’s</h1>
        <TopLogo />
      </header>

      <section className="card howto">
        <h2>Das Spiel</h2>
        <ul>
          <li>2 bis 5 Spieler, gespielt wird Zählspiel: Wer am Ende die wenigsten Schläge hat, gewinnt.</li>
          <li>
            Reihum legt ein Spieler das nächste Loch fest: Abschlag und Ziel. Wer anfängt, lost die App aus, danach
            geht es der Reihe nach.
          </li>
          <li>Jedes Loch ist ein Par 2, egal wie lang. Ein Loch darf auch 30 Schläge dauern.</li>
          <li>Die Zahl der Löcher ist offen. Ihr spielt, solange ihr Lust habt, und hängt einfach Löcher an.</li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Die App</h2>
        <ul>
          <li>
            <strong>Neues Match:</strong> Mitspieler auswählen, gewertet oder frei (frei geht auch mit Gästen ohne
            Account).
          </li>
          <li>
            <strong>Einladung:</strong> Mitspieler müssen beitreten. Wer das Match erstellt, startet es, sobald alle
            da sind.
          </li>
          <li>
            <strong>Scorekarte:</strong> Nur wer das Match erstellt hat, trägt die Schläge ein. Alle anderen sehen den
            Stand live. Tippen auf ein leeres Feld trägt Par (2) ein, mit − und + korrigierst du.
          </li>
          <li>
            <strong>Beenden:</strong> Gewertet ab 5 Löchern, alle Schläge müssen eingetragen sein. Abbrechen geht
            jederzeit, dann ohne Wertung.
          </li>
          <li>
            <strong>Als App:</strong> In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.
          </li>
        </ul>
      </section>

      <section className="card howto">
        <h2>Das Rating</h2>
        <ul>
          <li>Das Rating geht von 0 bis 20, kleiner ist besser. Alle starten mit 10.</li>
          <li>Nur die Platzierung zählt, nicht wie viele Schläge Vorsprung du hattest.</li>
          <li>
            Jedes Match wird als Duelle gegen jeden Mitspieler gerechnet. Schlägst du einen Stärkeren, gewinnst du
            viel. Schlägst du einen Schwächeren, gewinnst du wenig, aber immer etwas.
          </li>
          <li>Verlierst du gegen einen Schwächeren, verlierst du viel. Gleichauf zählt als halber Sieg.</li>
          <li>Bis 10 Löcher zählt jedes Match gleich, längere Matches etwas mehr.</li>
          <li>Nur gewertete Matches zählen für Rating, Rangliste und Statistik.</li>
        </ul>

        <h3>Rechenbeispiel</h3>
        <p>Drei Spieler spielen ein gewertetes Match über 15 Löcher.</p>
        <table className="howto-table">
          <thead>
            <tr>
              <th>Spieler</th>
              <th>Rating</th>
              <th>Schläge</th>
              <th>Platz</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Bibi Birdie</td>
              <td>9,8</td>
              <td>34</td>
              <td>1</td>
            </tr>
            <tr>
              <td>Elon Eagle</td>
              <td>4,7</td>
              <td>37</td>
              <td>2</td>
            </tr>
            <tr>
              <td>Bob Bogey</td>
              <td>17,2</td>
              <td>42</td>
              <td>3</td>
            </tr>
          </tbody>
        </table>
        <p>Daraus werden drei Duelle. Wegen der 15 Löcher zählt jedes Duell 1,1-fach, geteilt durch 2 Gegner. Minus heißt besser:</p>
        <ul>
          <li>
            <strong>Bibi schlägt Elon:</strong> eine Überraschung, Bibi hatte nur 19 % Siegchance. Großer Sprung:
            Bibi −0,89, Elon +0,89.
          </li>
          <li>
            <strong>Elon schlägt Bob:</strong> erwartet (97 %). Es gibt nur den Mindestgewinn: Elon −0,11, Bob +0,11.
          </li>
          <li>
            <strong>Bibi schlägt Bob:</strong> auch erwartet (89 %). Bibi −0,12, Bob +0,12.
          </li>
        </ul>
        <table className="howto-table">
          <thead>
            <tr>
              <th>Spieler</th>
              <th>Vorher</th>
              <th>Nachher</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Bibi Birdie</td>
              <td>9,8</td>
              <td className="better">8,8</td>
            </tr>
            <tr>
              <td>Elon Eagle</td>
              <td>4,7</td>
              <td className="worse">5,5</td>
            </tr>
            <tr>
              <td>Bob Bogey</td>
              <td>17,2</td>
              <td className="worse">17,4</td>
            </tr>
          </tbody>
        </table>
        <p className="muted small">
          Kleiner ist besser: Bibi verbessert sich um 1,0, Elon verliert 0,8, Bob 0,2. Was die einen gewinnen,
          verlieren die anderen.
        </p>
      </section>

      <p className="muted small center-text">
        <Link to="/datenschutz">Datenschutzerklärung</Link>
      </p>
    </div>
  )
}
