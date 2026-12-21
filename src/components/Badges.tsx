import type { BadgeDates, Extras } from '../lib/stats'
import { useNewSince } from '../lib/motion'

type Badge = { key: string; title: string; hint: string; glyph: string; at: string | null }

/** Abzeichen aus den Statistiken ableiten. Neue Abzeichen einfach hier ergänzen. */
function badgesFor(extras: Extras, more: BadgeDates | null): Badge[] {
  const m = (k: keyof BadgeDates) => more?.[k] ?? null
  return [
    { key: 'ace', title: 'Erstes Ass', hint: 'Ein Loch mit einem Schlag', glyph: '1', at: extras.first_ace_at },
    { key: 'ten', title: '10 Matches', hint: '10 gewertete Matches gespielt', glyph: '10', at: extras.tenth_match_at },
    {
      key: 'underdog',
      title: 'Underdog-Sieg',
      hint: 'Sieg gegen jemanden mit mind. 3,0 besserem Rating',
      glyph: 'UD',
      at: extras.first_underdog_at,
    },
    { key: 'hattrick', title: 'Hattrick', hint: '3 Siege in Folge', glyph: 'HT', at: m('hattrick_at') },
    { key: 'aceking', title: 'Ass-König', hint: '3 Asse in einem Match', glyph: 'AK', at: m('ace_king_at') },
    { key: 'marathon', title: 'Marathon', hint: 'Ein Match mit 18 oder mehr Löchern', glyph: '18', at: m('marathon_at') },
    { key: 'regular', title: 'Stammgast', hint: '50 gewertete Matches gespielt', glyph: '50', at: m('regular_at') },
    {
      key: 'architect',
      title: 'Platzarchitekt',
      hint: 'Auf deinem Loch schafft niemand Par',
      glyph: 'PA',
      at: m('architect_at'),
    },
    { key: 'comeback', title: 'Comeback', hint: 'Sieg nach Rückstand zur Halbzeit', glyph: 'CB', at: m('comeback_at') },
  ]
}

const date = (iso: string) => new Date(iso).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' })

export default function Badges({
  extras,
  more,
  ownerId,
}: {
  extras: Extras
  more: BadgeDates | null
  /** Nur im eigenen Profil gesetzt: dann werden neu verdiente Abzeichen einmal groß eingeblendet. */
  ownerId?: string
}) {
  const list = badgesFor(extras, more)
  const earned = list.filter((b) => b.at).length
  const fresh = useNewSince(`badges-${ownerId ?? 'fremd'}`, ownerId && more ? list.filter((b) => b.at).map((b) => b.key) : null)
  return (
    <section className="card">
      <h2>
        Abzeichen <span className="muted small">{earned} von {list.length}</span>
      </h2>
      <div className="badges">
        {list.map((b) => (
          <div
            key={b.key}
            className={`badge-item ${b.at ? 'earned' : ''} ${fresh.has(b.key) ? 'unlocked' : ''}`}
            title={b.hint}
          >
            {fresh.has(b.key) && <span className="badge-new">Neu</span>}
            <span className="badge-shield">
              <svg viewBox="0 0 200 200" aria-hidden="true">
                <g transform="translate(100 105) skewX(-12) translate(-100 -105)">
                  <path
                    d="M30 24 H170 V92 C170 142 136 170 100 186 C64 170 30 142 30 92 Z"
                    strokeWidth="10"
                    strokeLinejoin="round"
                  />
                </g>
              </svg>
              <span className="badge-glyph">{b.glyph}</span>
            </span>
            <span className="badge-title">{b.title}</span>
            <span className="badge-sub">{b.at ? date(b.at) : b.hint}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
