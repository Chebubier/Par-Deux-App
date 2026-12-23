import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { formatLk, supabase, type Profile } from '../lib/supabase'
import {
  PAR,
  formatOverPar,
  loadMatch,
  loadPlayers,
  participantName,
  rpc,
  type Match,
  type MatchData,
  type Participant,
} from '../lib/matches'
import { LkDelta } from '../components/LkChange'
import TopLogo from '../components/TopLogo'
import { ParticipantName, PlayerName, joinNames } from '../components/ProBadge'
import Avatar from '../components/Avatar'
import ShopNews from '../components/ShopNews'

type MyEntry = {
  invite_status: string
  place: number | null
  lk_before: number | null
  lk_after: number | null
  match: Match
}

export default function Home() {
  const { profile, refreshProfile } = useAuth()
  const [entries, setEntries] = useState<MyEntry[]>([])
  const [players, setPlayers] = useState<Map<string, Profile>>(new Map())
  const [error, setError] = useState<string | null>(null)
  // Details für die große Karte (laufende Matches) und die Liste der letzten Matches
  const [live, setLive] = useState<Map<string, MatchData>>(new Map())
  const [mates, setMates] = useState<Map<string, Participant[]>>(new Map())
  const [holeCounts, setHoleCounts] = useState<Map<string, number>>(new Map())

  const load = useCallback(async () => {
    if (!profile) return
    const { data } = await supabase
      .from('match_participants')
      .select('invite_status, place, lk_before, lk_after, match:matches(*)')
      .eq('player_id', profile.id)
    const list = ((data ?? []) as unknown as MyEntry[]).filter((e) => e.match)
    setEntries(list)

    const accepted = list.filter((e) => e.invite_status === 'accepted')
    const running = accepted.filter((e) => e.match.status === 'running').map((e) => e.match.id)
    const finished = accepted
      .filter((e) => e.match.status === 'finished')
      .sort((a, b) => (b.match.finished_at ?? '').localeCompare(a.match.finished_at ?? ''))
      .slice(0, 5)
      .map((e) => e.match.id)

    const details = await Promise.all(running.map((id) => loadMatch(id).catch(() => null)))
    setLive(new Map(details.filter((d): d is MatchData => d !== null).map((d) => [d.match.id, d])))

    if (finished.length) {
      const [parts, holes] = await Promise.all([
        supabase.from('match_participants').select('*').in('match_id', finished).eq('invite_status', 'accepted'),
        supabase.from('holes').select('match_id').in('match_id', finished),
      ])
      const byMatch = new Map<string, Participant[]>()
      for (const p of (parts.data ?? []) as Participant[]) {
        if (p.player_id === profile.id) continue
        byMatch.set(p.match_id, [...(byMatch.get(p.match_id) ?? []), p])
      }
      setMates(byMatch)
      const counts = new Map<string, number>()
      for (const h of (holes.data ?? []) as { match_id: string }[]) {
        counts.set(h.match_id, (counts.get(h.match_id) ?? 0) + 1)
      }
      setHoleCounts(counts)
    }
  }, [profile])

  // Beim Öffnen die eigene LK frisch laden (kann sich nach einem Match geändert haben)
  useEffect(() => {
    void refreshProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    void load()
    loadPlayers().then((list) => setPlayers(new Map(list.map((p) => [p.id, p]))))
    const timer = setInterval(() => void load(), 20000)
    return () => clearInterval(timer)
  }, [load])

  if (!profile) return null

  const invites = entries.filter((e) => e.invite_status === 'invited' && e.match.status === 'inviting')
  const active = entries
    .filter((e) => e.invite_status === 'accepted' && ['inviting', 'running'].includes(e.match.status))
    .sort((a, b) => b.match.created_at.localeCompare(a.match.created_at))
  const liveCards = active.filter((e) => live.has(e.match.id))
  const waiting = active.filter((e) => !live.has(e.match.id))
  const recent = entries
    .filter((e) => e.invite_status === 'accepted' && e.match.status === 'finished')
    .sort((a, b) => (b.match.finished_at ?? '').localeCompare(a.match.finished_at ?? ''))
    .slice(0, 5)
  const nameOf = (id: string | null) => {
    const p = id ? players.get(id) : undefined
    return <PlayerName name={p?.display_name || 'Jemand'} bestLk={p?.best_lk} />
  }

  const respond = async (matchId: string, accept: boolean) => {
    setError(null)
    try {
      await rpc('respond_invite', { p_match: matchId, p_accept: accept })
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Match</h1>
        <TopLogo />
      </header>

      {invites.map((e) => (
        <section key={e.match.id} className="card highlight">
          <div className="muted small upper">
            Einladung · {e.match.rated ? 'gewertet' : 'ungewertet'}
            {e.match.hole_count ? ` · ${e.match.hole_count} Löcher` : ''}
          </div>
          <h2>{nameOf(e.match.created_by)} fordert dich heraus</h2>
          <div className="row actions">
            <button className="btn primary grow" onClick={() => respond(e.match.id, true)}>
              Beitreten
            </button>
            <button className="btn ghost" onClick={() => respond(e.match.id, false)}>
              Ablehnen
            </button>
          </div>
        </section>
      ))}
      {error && <p className="error card">{error}</p>}

      {/* Erst zeigen, wenn Migration 016 ausgeführt ist */}
      {profile.worn_hat !== undefined && <ShopNews />}

      <Link className="rating-row" to="/profil">
        <span className="muted small upper">Dein Rating</span>
        <span className="lk-pill">{formatLk(profile.lk)}</span>
      </Link>

      {liveCards.map((e) => (
        <LiveCard key={e.match.id} data={live.get(e.match.id)!} meId={profile.id} players={players} />
      ))}

      <Link className={`btn big ${liveCards.length ? 'ghost' : 'primary'}`} to="/match/neu">
        Neues Match
      </Link>

      {waiting.length > 0 && (
        <section className="card">
          <h2>Offene Matches</h2>
          {waiting.map((e) => (
            <Link key={e.match.id} className="list-link" to={`/match/${e.match.id}`}>
              <span className="grow">
                {e.match.status === 'running' ? 'Läuft' : 'Wartet auf Mitspieler'} · von {nameOf(e.match.created_by)}
              </span>
              <span className="muted small">{e.match.rated ? 'gewertet' : 'ungewertet'} ›</span>
            </Link>
          ))}
        </section>
      )}

      {active.length === 0 && recent.length === 0 && invites.length === 0 && (
        <p className="muted small center-text">
          Noch keine Matches. Starte eins und lade deine Mitspieler ein.
        </p>
      )}

      {recent.length > 0 && (
        <section className="card">
          <h2>Letzte Matches</h2>
          {recent.map((e) => {
            const others = mates.get(e.match.id) ?? []
            const holes = holeCounts.get(e.match.id)
            return (
              <Link key={e.match.id} className="recent-row" to={`/match/${e.match.id}`}>
                <PlaceBadge place={e.place} />
                <span className="grow recent-main">
                  <span className="recent-names">
                    {others.length ? (
                      <>
                        mit {joinNames(others.map((p) => <ParticipantName p={p} players={players} short />), ', ')}
                      </>
                    ) : (
                      'Match'
                    )}
                  </span>
                  <span className="recent-meta">
                    {new Date(e.match.finished_at ?? e.match.created_at).toLocaleDateString('de-DE', {
                      day: 'numeric',
                      month: 'numeric',
                    })}
                    {holes ? ` · ${holes} Löcher` : ''} · {e.match.rated ? 'gewertet' : 'frei'}
                  </span>
                </span>
                {e.lk_before != null && e.lk_after != null ? (
                  <span className="delta-chip">
                    <LkDelta before={e.lk_before} after={e.lk_after} />
                  </span>
                ) : (
                  <span className="chev">›</span>
                )}
              </Link>
            )
          })}
        </section>
      )}
    </div>
  )
}

function PlaceBadge({ place }: { place: number | null }) {
  return <span className={`place-badge p${place ?? 0}`}>{place ? `${place}.` : '–'}</span>
}

/** Große Karte für ein laufendes Match: Loch, eigener Stand, wer gerade aussucht. */
function LiveCard({ data, meId, players }: { data: MatchData; meId: string; players: Map<string, Profile> }) {
  const team = data.participants
    .filter((p) => p.invite_status === 'accepted')
    .sort((a, b) => (a.turn_order ?? 0) - (b.turn_order ?? 0))
  const holes = data.holes
  const standings = team.map((p) => {
    const mine = data.scores.filter((s) => s.participant_id === p.id)
    const total = mine.reduce((sum, s) => sum + s.strokes, 0)
    return { p, over: total - PAR * mine.length }
  })
  const me = standings.find((x) => x.p.player_id === meId)
  const place = me ? standings.filter((x) => x.over < me.over).length + 1 : null
  const current = holes.at(-1)
  const chooser = team.find((p) => p.id === current?.chosen_by)

  return (
    <Link className="card live-card" to={`/match/${data.match.id}`}>
      <div className="live-top">
        <span className="live-dot" aria-hidden="true" />
        <span className="upper">Läuft · {data.match.rated ? 'gewertet' : 'frei'}</span>
        <span className="grow" />
        <span className="avatar-stack" aria-hidden="true">
          {team.slice(0, 5).map((p) => (
            <Avatar
              key={p.id}
              name={participantName(p, players)}
              url={players.get(p.player_id ?? '')?.avatar_url}
              look={players.get(p.player_id ?? '')}
              size={26}
            />
          ))}
        </span>
      </div>
      <div className="live-main">
        <div className="grow">
          <div className="live-hole">
            {current ? `Loch ${current.number}` : 'Gleich geht’s los'}
            {current && data.match.hole_count && <span className="live-of"> von {data.match.hole_count}</span>}
          </div>
          {me && current && (
            <div className="live-me">
              Du <strong className={me.over < 0 ? 'under' : ''}>{formatOverPar(me.over)}</strong> · Platz {place} von{' '}
              {team.length}
            </div>
          )}
        </div>
        <span className="live-go" aria-hidden="true">
          ›
        </span>
      </div>
      {chooser && (
        <div className="live-next">
          {chooser.player_id === meId ? (
            <strong>Du suchst jetzt aus</strong>
          ) : (
            <>
              Jetzt sucht aus:{' '}
              <strong>
                <ParticipantName p={chooser} players={players} />
              </strong>
            </>
          )}
        </div>
      )}
    </Link>
  )
}
