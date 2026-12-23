import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import TopLogo from '../components/TopLogo'
import { ProBadge } from '../components/ProBadge'

/** Aufklappbarer Abschnitt: Icon, Titel und ein kurzer Satz, Details erst beim Antippen. */
function Section({ icon, title, lead, children, open }: { icon: ReactNode; title: string; lead: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="card howto-section" open={open}>
      <summary>
        <span className="howto-icon" aria-hidden="true">
          {icon}
        </span>
        <span className="grow">
          <span className="howto-title">{title}</span>
          <span className="howto-lead">{lead}</span>
        </span>
        <span className="howto-toggle" aria-hidden="true" />
      </summary>
      <div className="howto">{children}</div>
    </details>
  )
}

const FlagIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M6 21V4" />
    <path d="M6 4l11 4.5L6 13" />
    <path d="M3 21h8" />
  </svg>
)

const PhoneIcon = (
  <svg viewBox="0 0 24 24">
    <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
    <path d="M10.5 18.5h3" />
  </svg>
)

const ChartIcon = (
  <svg viewBox="0 0 24 24">
    <path d="M3 20h18" />
    <path d="M5 16l5-5 4 3 6-7" />
  </svg>
)

const CoinIcon = (
  <svg viewBox="0 0 24 24">
    <circle cx="12" cy="12" r="9" />
    <path d="M10 16.5v-9h2.6a2.7 2.7 0 0 1 0 5.4H10" />
  </svg>
)

export default function HowTo() {
  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">So geht’s</h1>
        <TopLogo />
      </header>

      <Section icon={FlagIcon} title="Das Spiel" lead="Reihum ein Loch festlegen, jedes ist Par 2, wenigste Schläge gewinnen.">
        <ul>
          <li>2 bis 5 Spieler, Zählspiel: Wer am Ende die wenigsten Schläge hat, gewinnt.</li>
          <li>Reihum legt ein Spieler das nächste Loch fest, Abschlag und Ziel. Wer anfängt, lost die App aus.</li>
          <li>Jedes Loch ist ein Par 2, egal wie lang. Ein Loch darf auch 30 Schläge dauern.</li>
          <li>Wie viele Löcher ihr spielt, legt der Ersteller vor dem Match fest, mindestens 6.</li>
        </ul>
      </Section>

      <Section icon={PhoneIcon} title="Die App" lead="Einer erstellt das Match und führt die Scorekarte, alle sehen live mit.">
        <ul>
          <li>
            <strong>Neues Match:</strong> Lochanzahl und Mitspieler wählen, gewertet oder frei. Frei geht auch mit Gästen ohne
            Account.
          </li>
          <li>
            <strong>Einladung:</strong> Mitspieler treten bei, dann startet der Ersteller das Match.
          </li>
          <li>
            <strong>Scorekarte:</strong> 2 Schläge sind immer vorausgewählt, mit − und + änderst du sie. Ganz oben steht, wer
            gerade das Loch aussucht.
          </li>
          <li>
            <strong>Beenden:</strong> Geht nach dem letzten Loch. Abbrechen geht jederzeit,
            dann ohne Wertung. Wird 20 Minuten nichts eingetragen, bricht das Match automatisch ohne Wertung ab.
          </li>
          <li>
            <strong>Als App:</strong> In Safari auf Teilen tippen, dann „Zum Home-Bildschirm“.
          </li>
        </ul>
      </Section>

      <Section icon={ChartIcon} title="Das Rating" lead="Von 0 bis 20, kleiner ist besser. Nur die Platzierung zählt.">
        <ul>
          <li>Alle starten mit 10. Nur gewertete Matches zählen für Rating, Rangliste und Statistik.</li>
          <li>Jedes Match wird als Duelle gegen jeden Mitspieler gerechnet. Gleichauf zählt als halber Sieg.</li>
          <li>Schlägst du einen Stärkeren, gewinnst du viel. Gegen einen Schwächeren gibt es wenig, aber immer etwas.</li>
          <li>Bis 10 Löcher zählt jedes Match gleich, längere Matches etwas mehr.</li>
          <li>
            Wer einmal ein Rating unter 1,0 erreicht, trägt für immer das <ProBadge bestLk={0} /> Badge neben dem Namen.
          </li>
        </ul>
        <RatingExample />
      </Section>

      <Section icon={CoinIcon} title="P2 Coins und Shop" lead="Gewertete Matches bringen Coins für Kopfbedeckungen und Rahmen.">
        <ul>
          <li>
            <strong>Pro gewertetem Match:</strong> Platz 1 bringt 10 Coins, Platz 2 bringt 5, Platz 3 bringt 3, alle
            danach 2. Jedes Ass bringt 2 extra.
          </li>
          <li>
            <strong>Tageslimit:</strong> Pro Tag zählen die ersten 5 gewerteten Matches.
          </li>
          <li>
            <strong>Shop:</strong> Du findest ihn in der <Link to="/shop">Leiste unten</Link>. Was du trägst, sehen alle an
            deinem Profilbild.
          </li>
          <li>
            <strong>Gelöschte Matches:</strong> Löscht der Admin ein Match, sind auch dessen Coins weg. Dein Konto kann
            dadurch ins Minus rutschen, gekaufte Artikel behältst du.
          </li>
          <li>P2 Coins gibt es nie für echtes Geld und sie lassen sich nicht auszahlen.</li>
        </ul>
      </Section>

      <p className="muted small center-text">
        <Link to="/datenschutz">Datenschutzerklärung</Link>
      </p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Rechenbeispiel als Grafik: Ausgangslage, drei Duelle, Ergebnis auf der Skala
// ---------------------------------------------------------------------------

const EXAMPLE = [
  { name: 'Bibi Birdie', before: 9.8, after: 8.8, strokes: 34, place: 1 },
  { name: 'Elon Eagle', before: 4.7, after: 5.5, strokes: 37, place: 2 },
  { name: 'Bob Bogey', before: 17.2, after: 17.4, strokes: 42, place: 3 },
]

const DUELS = [
  { winner: 'Bibi', loser: 'Elon', chance: 19, delta: '0,89', note: 'Überraschung' },
  { winner: 'Elon', loser: 'Bob', chance: 97, delta: '0,11', note: 'erwartet' },
  { winner: 'Bibi', loser: 'Bob', chance: 89, delta: '0,12', note: 'erwartet' },
]

const de = (n: number) => n.toFixed(1).replace('.', ',')
const pos = (lk: number) => `${(lk / 20) * 100}%`

function RatingExample() {
  return (
    <div className="example">
      <h3>Rechenbeispiel</h3>
      <p className="muted small">Drei Spieler, gewertetes Match über 15 Löcher.</p>

      <div className="ex-start">
        {EXAMPLE.map((p) => (
          <div key={p.name} className={`ex-player p${p.place}`}>
            <span className="ex-place">{p.place}.</span>
            <span className="ex-name">{p.name}</span>
            <span className="ex-sub">
              Rating {de(p.before)} · {p.strokes} Schläge
            </span>
          </div>
        ))}
      </div>

      <div className="ex-label">Drei Duelle</div>
      <div className="ex-duels">
        {DUELS.map((d) => (
          <div key={d.winner + d.loser} className="ex-duel">
            <div className="ex-duel-head">
              <span>
                <strong>{d.winner}</strong> schlägt {d.loser}
              </span>
              <span className={`ex-delta ${d.chance < 50 ? 'big' : ''}`}>±{d.delta}</span>
            </div>
            <div className="ex-bar" aria-label={`Siegchance ${d.chance} Prozent`}>
              <span style={{ width: `${d.chance}%` }} />
            </div>
            <div className="ex-duel-note">
              Siegchance {d.chance} % · {d.note}
            </div>
          </div>
        ))}
      </div>
      <p className="muted small">
        Jedes Duell zählt wegen der 15 Löcher 1,1-fach und wird durch 2 Gegner geteilt.
      </p>

      <div className="ex-label">Ergebnis</div>
      <div className="ex-scale">
        {EXAMPLE.map((p) => {
          const better = p.after < p.before
          const left = Math.min(p.before, p.after)
          const right = Math.max(p.before, p.after)
          return (
            <div key={p.name} className={`ex-track ${better ? 'better' : 'worse'}`}>
              <span className="ex-track-name">{p.name.split(' ')[0]}</span>
              <span className="ex-line">
                <span className="ex-move" style={{ left: pos(left), width: `calc(${pos(right)} - ${pos(left)})` }} />
                <span className="ex-dot before" style={{ left: pos(p.before) }} />
                <span className="ex-dot after" style={{ left: pos(p.after) }} />
              </span>
              <span className="ex-values">
                {de(p.before)} → <strong>{de(p.after)}</strong>
              </span>
            </div>
          )
        })}
        <div className="ex-axis">
          <span>0 · besser</span>
          <span>10</span>
          <span>schlechter · 20</span>
        </div>
      </div>
      <p className="muted small">Was die einen gewinnen, verlieren die anderen.</p>
    </div>
  )
}
