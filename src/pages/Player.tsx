import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { formatLk, type Profile } from '../lib/supabase'
import { loadPlayers } from '../lib/matches'
import {
  loadHeadToHead,
  loadHistory,
  rankPlayers,
  removeAvatar,
  uploadAvatar,
  type HeadToHead,
  type HistoryEntry,
  loadBadgeDates,
  loadExtras,
  type BadgeDates,
  type Extras,
} from '../lib/stats'
import RatingShield from '../components/RatingShield'
import PushCard from '../components/PushCard'
import { disablePush } from '../lib/push'
import Badges from '../components/Badges'
import Avatar from '../components/Avatar'
import CoinAmount from '../components/CoinAmount'
import { loadWallet, type Wallet } from '../lib/shop'
import LkChart from '../components/LkChart'
import TopLogo from '../components/TopLogo'
import { PlayerName } from '../components/ProBadge'

export default function Player() {
  const { profile: me, refreshProfile, signOut } = useAuth()
  const params = useParams()
  const id = params.id ?? me?.id ?? ''
  const [players, setPlayers] = useState<Profile[]>([])
  const [history, setHistory] = useState<HistoryEntry[] | null>(null)
  const [h2h, setH2h] = useState<HeadToHead[]>([])
  const [extras, setExtras] = useState<Extras | null>(null)
  const [badgeDates, setBadgeDates] = useState<BadgeDates | null>(null)
  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setHistory(null)
    loadPlayers().then(setPlayers)
    loadHistory(id).then(setHistory, (e: Error) => setError(e.message))
    loadHeadToHead(id).then(setH2h, () => setH2h([]))
    setExtras(null)
    setBadgeDates(null)
    loadExtras(id).then(setExtras)
    loadBadgeDates(id).then(setBadgeDates)
  }, [id])

  useEffect(() => {
    void loadWallet().then(setWallet)
  }, [])

  if (!me) return null
  const own = id === me.id
  const player = own ? me : players.find((p) => p.id === id)
  const ranked = rankPlayers(players.filter((p) => p.matches_played > 0))
  const rank = ranked.findIndex((p) => p.id === id) + 1

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">{own ? 'Profil' : 'Spieler'}</h1>
        <TopLogo />
      </header>

      {error && <p className="error card">{error}</p>}
      {!player && !error && <div className="spinner" aria-label="Lädt" />}

      {player && (
        <>
          <section className="card profile-head">
            <Avatar name={player.display_name} url={player.avatar_url} look={player} size={88} />
            <div className="grow">
              <div className="name big-name">
                <PlayerName name={player.display_name} bestLk={player.best_lk} />
              </div>
              <div className="lk-value">
                <span className="lk-label">Rating</span>
                <RatingShield lk={player.lk} />
              </div>
              <div className="muted small">{rank > 0 ? `Platz ${rank} der Rangliste` : 'Noch ohne Wertung'}</div>
            </div>
          </section>

          {own && wallet && (
            <Link className="card coin-row" to="/shop">
              <CoinAmount value={wallet.balance} />
              <span className="grow">P2 Coins</span>
              <span className="coin-shop">Zum Shop ›</span>
            </Link>
          )}
          {own && <AvatarEditor me={me} onChanged={refreshProfile} />}
          {own && <PushCard />}

          <section className="card">
            <div className="stats four">
              <div>
                <span>{player.matches_played}</span>Matches
              </div>
              <div>
                <span>{player.wins}</span>Siege
              </div>
              <div>
                <span>
                  {player.matches_played ? Math.round((player.wins / player.matches_played) * 100) : 0}%
                </span>
                Siegquote
              </div>
              <div>
                <span>{formatLk(player.best_lk)}</span>Bestes Rating
              </div>
            </div>
            {extras && (
              <div className="stats four second-row">
                <div>
                  <span>{extras.aces}</span>Asse
                </div>
                <div>
                  <span>{extras.longest_streak}</span>Rekordserie
                </div>
                <div>
                  <span>{extras.current_streak}</span>Serie jetzt
                </div>
                <div>
                  <span>{extras.underdog_wins}</span>Underdogs
                </div>
              </div>
            )}
          </section>

          {extras && <Badges extras={extras} more={badgeDates} ownerId={own ? me.id : undefined} />}

          <section className="card">
            <h2>Rating-Verlauf</h2>
            {history === null && <div className="spinner" aria-label="Lädt" />}
            {history && history.length === 0 && <p className="muted small">Noch keine gewerteten Matches.</p>}
            {history && history.length > 0 && <LkChart history={history} />}
          </section>

          {!own && (
            <HeadToHeadCard
              me={me}
              other={player}
              record={h2h.find((r) => r.opponent === me.id)}
            />
          )}

          {own && <OpponentList records={h2h} players={players} />}

          {own && (
            <button className="btn ghost" onClick={() => disablePush().catch(() => {}).finally(signOut)}>
              Abmelden
            </button>
          )}
        </>
      )}
    </div>
  )
}

/** Direkter Vergleich: der bessere Spieler groß mit grünem ▲, der schlechtere klein mit rotem ▼. */
function HeadToHeadCard({ me, other, record }: { me: Profile; other: Profile; record?: HeadToHead }) {
  // record ist aus Sicht von "other": wins = other war besser
  const otherWins = record?.wins ?? 0
  const myWins = record?.losses ?? 0
  const ties = record?.ties ?? 0
  const state = myWins === otherWins ? 'even' : myWins > otherWins ? 'me' : 'other'

  return (
    <section className="card">
      <h2>Head-to-Head</h2>
      {!record ? (
        <p className="muted small">Ihr habt noch kein gewertetes Match gegeneinander gespielt.</p>
      ) : (
        <>
          <div className="h2h">
            <H2hSide player={me} wins={myWins} state={state === 'even' ? 'even' : state === 'me' ? 'up' : 'down'} label="Du" />
            <div className="h2h-vs">vs</div>
            <H2hSide
              player={other}
              wins={otherWins}
              state={state === 'even' ? 'even' : state === 'other' ? 'up' : 'down'}
              label={other.display_name.split(' ')[0]}
            />
          </div>
          <p className="muted small center-text">
            {record.matches} {record.matches === 1 ? 'gemeinsames Match' : 'gemeinsame Matches'}
            {ties > 0 && ` · ${ties}× gleichauf`}
          </p>
        </>
      )}
    </section>
  )
}

function H2hSide({
  player,
  wins,
  state,
  label,
}: {
  player: Profile
  wins: number
  state: 'up' | 'down' | 'even'
  label: string
}) {
  const size = state === 'up' ? 84 : state === 'down' ? 56 : 68
  return (
    <div className={`h2h-side ${state}`}>
      <div className="h2h-avatar">
        <Avatar name={player.display_name} url={player.avatar_url} look={player} size={size} />
        {state !== 'even' && <span className="h2h-arrow">{state === 'up' ? '▲' : '▼'}</span>}
      </div>
      <div className="h2h-wins">{wins}</div>
      <div className="muted small">
        <PlayerName name={label} bestLk={player.best_lk} />
      </div>
    </div>
  )
}

function OpponentList({ records, players }: { records: HeadToHead[]; players: Profile[] }) {
  const rows = records
    .map((r) => ({ ...r, player: players.find((p) => p.id === r.opponent) }))
    .filter((r) => r.player)
    .sort((a, b) => b.matches - a.matches)
  return (
    <section className="card">
      <h2>Bilanz gegen</h2>
      {rows.length === 0 && <p className="muted small">Noch keine gewerteten Matches gegen andere.</p>}
      {rows.map((r) => {
        const state = r.wins === r.losses ? 'even' : r.wins > r.losses ? 'up' : 'down'
        return (
          <Link key={r.opponent} className="list-link" to={`/spieler/${r.opponent}`}>
            <Avatar name={r.player!.display_name} url={r.player!.avatar_url} look={r.player} size={32} />
            <span className="grow">
              <PlayerName name={r.player!.display_name} bestLk={r.player!.best_lk} />
            </span>
            <span className={`h2h-score ${state}`}>
              {state === 'up' ? '▲ ' : state === 'down' ? '▼ ' : ''}
              {r.wins}:{r.losses}
              {r.ties > 0 && <span className="muted small"> ({r.ties} gl.)</span>}
            </span>
          </Link>
        )
      })}
    </section>
  )
}

function AvatarEditor({ me, onChanged }: { me: Profile; onChanged: () => Promise<void> }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
      await onChanged()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <div className="row actions">
        <button className="btn ghost small" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Lädt hoch …' : me.avatar_url ? 'Profilbild ändern' : 'Profilbild hochladen'}
        </button>
        {me.avatar_url && (
          <button className="btn ghost small" disabled={busy} onClick={() => run(() => removeAvatar(me.id))}>
            Entfernen
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void run(() => uploadAvatar(me.id, file))
        }}
      />
      {error && <p className="error small">{error}</p>}
    </section>
  )
}
