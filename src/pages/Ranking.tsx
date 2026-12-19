import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { formatLk, type Profile } from '../lib/supabase'
import { loadPlayers } from '../lib/matches'
import Avatar from '../components/Avatar'
import { rankPlayers } from '../lib/stats'

export default function Ranking() {
  const { profile } = useAuth()
  const [players, setPlayers] = useState<Profile[] | null>(null)

  useEffect(() => {
    loadPlayers().then((list) => setPlayers(rankPlayers(list)))
  }, [])

  const rated = (players ?? []).filter((p) => p.matches_played > 0)
  const unrated = (players ?? []).filter((p) => p.matches_played === 0)

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Rangliste</h1>
        <Link className="btn ghost small" to="/">
          Zurück
        </Link>
      </header>

      {players === null && <div className="spinner" aria-label="Lädt" />}

      {players && (
        <section className="card">
          {rated.length === 0 && <p className="muted">Noch keine gewerteten Matches.</p>}
          {rated.map((p, i) => (
            <RankRow key={p.id} player={p} rank={i + 1} me={p.id === profile?.id} />
          ))}
        </section>
      )}

      {unrated.length > 0 && (
        <section className="card">
          <h2>Noch ohne Wertung</h2>
          {unrated.map((p) => (
            <RankRow key={p.id} player={p} me={p.id === profile?.id} />
          ))}
        </section>
      )}
    </div>
  )
}

function RankRow({ player, rank, me }: { player: Profile; rank?: number; me: boolean }) {
  return (
    <Link className={`rank-row ${me ? 'me' : ''} ${rank && rank <= 3 ? `top top-${rank}` : ''}`} to={`/spieler/${player.id}`}>
      <span className="rank">{rank ?? '–'}</span>
      <Avatar name={player.display_name} url={player.avatar_url} size={40} />
      <span className="grow">
        <span className="name block">{player.display_name}</span>
        <span className="muted small">
          {player.matches_played} {player.matches_played === 1 ? 'Match' : 'Matches'} · {player.wins}{' '}
          {player.wins === 1 ? 'Sieg' : 'Siege'}
        </span>
      </span>
      <span className="lk-pill">{formatLk(player.lk)}</span>
    </Link>
  )
}
