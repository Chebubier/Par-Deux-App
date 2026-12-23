import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { formatLk, type Profile } from '../lib/supabase'
import { loadPlayers } from '../lib/matches'
import Avatar from '../components/Avatar'
import { loadHistory, rankPlayers } from '../lib/stats'
import TopLogo from '../components/TopLogo'
import { PlayerName } from '../components/ProBadge'

/** Rating-Änderung im letzten gewerteten Match (negativ = besser). */
type Trends = Map<string, number>

export default function Ranking() {
  const { profile } = useAuth()
  const [players, setPlayers] = useState<Profile[] | null>(null)
  const [trends, setTrends] = useState<Trends>(new Map())

  useEffect(() => {
    let alive = true
    loadPlayers().then(async (list) => {
      const ranked = rankPlayers(list)
      if (!alive) return
      setPlayers(ranked)
      // Trend: letzte Veränderung je Spieler (kleiner Freundeskreis, daher je eine Abfrage)
      const rated = ranked.filter((p) => p.matches_played > 0)
      const results = await Promise.all(
        rated.map(async (p) => {
          const history = await loadHistory(p.id).catch(() => [])
          const last = history[history.length - 1]
          return [p.id, last ? Number(last.lk_after) - Number(last.lk_before) : 0] as const
        }),
      )
      if (alive) setTrends(new Map(results))
    })
    return () => {
      alive = false
    }
  }, [])

  const rated = (players ?? []).filter((p) => p.matches_played > 0)
  const unrated = (players ?? []).filter((p) => p.matches_played === 0)
  const podium = rated.slice(0, 3)
  const rest = rated.slice(3)

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Rangliste</h1>
        <TopLogo />
      </header>

      {players === null && <div className="spinner" aria-label="Lädt" />}

      {players && rated.length === 0 && (
        <section className="card">
          <p className="muted">Noch keine gewerteten Matches.</p>
        </section>
      )}

      {podium.length > 0 && (
        <section className="podium" aria-label="Die besten drei">
          {/* Reihenfolge auf dem Podium: 2 – 1 – 3 */}
          {[podium[1], podium[0], podium[2]].map((p, i) =>
            p ? (
              <PodiumSpot
                key={p.id}
                player={p}
                rank={[2, 1, 3][i]}
                me={p.id === profile?.id}
                trend={trends.get(p.id)}
              />
            ) : (
              <span key={`leer-${i}`} />
            ),
          )}
        </section>
      )}

      {rest.length > 0 && (
        <section className="card rank-list">
          {rest.map((p, i) => (
            <RankRow key={p.id} player={p} rank={i + 4} me={p.id === profile?.id} trend={trends.get(p.id)} />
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

function Trend({ value }: { value?: number }) {
  if (value === undefined) return null
  if (Math.abs(value) < 0.05) return <span className="trend same" aria-label="unverändert">–</span>
  const better = value < 0
  return (
    <span className={`trend ${better ? 'better' : 'worse'}`} aria-label={better ? 'verbessert' : 'verschlechtert'}>
      {better ? '▲' : '▼'}
    </span>
  )
}

function PodiumSpot({ player, rank, me, trend }: { player: Profile; rank: number; me: boolean; trend?: number }) {
  return (
    <Link className={`podium-spot place-${rank} ${me ? 'me' : ''}`} to={me ? '/profil' : `/spieler/${player.id}`}>
      <span className="podium-avatar">
        <Avatar name={player.display_name} url={player.avatar_url} look={player} size={rank === 1 ? 76 : 60} />
      </span>
      <span className="podium-name">
        <PlayerName name={player.display_name.split(' ')[0]} bestLk={player.best_lk} />
      </span>
      <span className="podium-rating">
        {formatLk(player.lk)} <Trend value={trend} />
      </span>
      <span className="podium-step">{rank}</span>
    </Link>
  )
}

function RankRow({ player, rank, me, trend }: { player: Profile; rank?: number; me: boolean; trend?: number }) {
  return (
    <Link className={`rank-row ${me ? 'me' : ''}`} to={me ? '/profil' : `/spieler/${player.id}`}>
      <span className="rank">{rank ?? '–'}</span>
      <Avatar name={player.display_name} url={player.avatar_url} look={player} size={40} />
      <span className="grow">
        <span className="name block">
          <PlayerName name={player.display_name} bestLk={player.best_lk} />
        </span>
        <span className="muted small">
          {player.matches_played} {player.matches_played === 1 ? 'Match' : 'Matches'} · {player.wins}{' '}
          {player.wins === 1 ? 'Sieg' : 'Siege'}
        </span>
      </span>
      <Trend value={trend} />
      <span className="lk-pill">{formatLk(player.lk)}</span>
    </Link>
  )
}
