import type { ReactNode } from 'react'
import { participantName, type Participant } from '../lib/matches'
import { isPro, type Profile } from '../lib/supabase'

/** Kleines blaues Pro-Badge, dauerhaft, sobald das beste Rating einmal mit „0,“ begann. */
export function ProBadge({ bestLk }: { bestLk?: number | null }) {
  return isPro(bestLk) ? <span className="pro-badge">Pro</span> : null
}

/**
 * Spielername mit Pro-Badge. Überall verwenden, wo ein Name steht.
 * Bei Umbruch bleibt das Badge am letzten Wort hängen. Nur wenn beides zusammen nicht in die Zeile
 * passt, rutscht es darunter; der Name wird dafür nicht gekürzt.
 */
export function PlayerName({ name, bestLk }: { name: string; bestLk?: number | null }) {
  if (!isPro(bestLk)) return <>{name}</>
  const cut = Math.max(name.lastIndexOf(' '), name.lastIndexOf('-')) + 1
  return (
    <>
      {name.slice(0, cut)}
      <span className="pro-tail">
        <span className="pro-word">{name.slice(cut)}</span>
        <ProBadge bestLk={bestLk} />
      </span>
    </>
  )
}

/** Name eines Match-Teilnehmers mit Pro-Badge (Gäste und gelöschte Spieler haben keins). */
export function ParticipantName({ p, players, short }: { p: Participant; players: Map<string, Profile>; short?: boolean }) {
  const name = participantName(p, players)
  return <PlayerName name={short ? name.split(' ')[0] : name} bestLk={players.get(p.player_id ?? '')?.best_lk} />
}

/** Mehrere Namen mit Trenner aneinanderreihen, z. B. „Max, Anna“. */
export function joinNames(names: ReactNode[], separator: string): ReactNode {
  return names.map((n, i) => (
    <span key={i}>
      {i > 0 && separator}
      {n}
    </span>
  ))
}
