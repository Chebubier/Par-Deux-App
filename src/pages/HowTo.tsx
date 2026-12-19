import { Link } from 'react-router-dom'

export default function HowTo() {
  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">So geht’s</h1>
        <Link className="btn ghost small" to="/">
          Zurück
        </Link>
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
        <h2>Die Leistungsklasse (LK)</h2>
        <ul>
          <li>Wie im Tennis: Die LK geht von 0 bis 20, kleiner ist besser. Alle starten mit LK 15.</li>
          <li>Nur die Platzierung zählt, nicht wie viele Schläge Vorsprung du hattest.</li>
          <li>
            Jedes Match wird als Duelle gegen jeden Mitspieler gerechnet. Schlägst du einen Stärkeren, gewinnst du
            viel. Schlägst du einen Schwächeren, gewinnst du wenig, aber immer etwas.
          </li>
          <li>Verlierst du gegen einen Schwächeren, verlierst du viel. Gleichauf zählt als halber Sieg.</li>
          <li>Bis 10 Löcher zählt jedes Match gleich, längere Matches etwas mehr.</li>
          <li>Nur gewertete Matches zählen für LK, Rangliste und Statistik.</li>
        </ul>
      </section>
    </div>
  )
}
