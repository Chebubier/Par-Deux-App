import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { formatLk, supabase, type Profile } from '../lib/supabase'
import { loadPlayers, rpc, type Match } from '../lib/matches'
import Avatar from '../components/Avatar'
import { LkDelta } from '../components/LkChange'
import { rankPlayers } from '../lib/stats'

type MyEntry = {
  invite_status: string
  place: number | null
  lk_before: number | null
  lk_after: number | null
  match: Match
}

export default function Home() {
  const { profile, signOut, refreshProfile } = useAuth()
  const [entries, setEntries] = useState<MyEntry[]>([])
  const [players, setPlayers] = useState<Map<string, Profile>>(new Map())
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!profile) return
    const { data } = await supabase
      .from('match_participants')
      .select('invite_status, place, lk_before, lk_after, match:matches(*)')
      .eq('player_id', profile.id)
    setEntries(((data ?? []) as unknown as MyEntry[]).filter((e) => e.match))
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
  const recent = entries
    .filter((e) => e.invite_status === 'accepted' && e.match.status === 'finished')
    .sort((a, b) => (b.match.finished_at ?? '').localeCompare(a.match.finished_at ?? ''))
    .slice(0, 5)
  const top = rankPlayers([...players.values()].filter((p) => p.matches_played > 0)).slice(0, 5)
  const nameOf = (id: string) => players.get(id)?.display_name ?? 'Jemand'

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
        <Link className="who" to={`/spieler/${profile.id}`}>
          <Avatar name={profile.display_name} url={profile.avatar_url} />
          <div>
            <div className="muted small">Willkommen zurück</div>
            <div className="name">{profile.display_name}</div>
          </div>
        </Link>
        <button className="btn ghost small" onClick={signOut}>
          Abmelden
        </button>
      </header>

      <section className="card lk-card">
        <div className="muted small">Deine Leistungsklasse</div>
        <div className="lk-value">LK {formatLk(profile.lk)}</div>
        <div className="stats">
          <div>
            <span>{profile.matches_played}</span>Matches
          </div>
          <div>
            <span>{profile.wins}</span>Siege
          </div>
          <div>
            <span>{formatLk(profile.best_lk)}</span>Beste LK
          </div>
        </div>
      </section>

      {invites.map((e) => (
        <section key={e.match.id} className="card highlight">
          <div className="muted small upper">Einladung · {e.match.rated ? 'gewertet' : 'ungewertet'}</div>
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

      <Link className="btn primary big" to="/match/neu">
        Neues Match
      </Link>

      {active.length > 0 && (
        <section className="card">
          <h2>Laufende Matches</h2>
          {active.map((e) => (
            <Link key={e.match.id} className="list-link" to={`/match/${e.match.id}`}>
              <span className="grow">
                {e.match.status === 'running' ? 'Läuft' : 'Wartet auf Mitspieler'} · von {nameOf(e.match.created_by)}
              </span>
              <span className="muted small">{e.match.rated ? 'gewertet' : 'ungewertet'} ›</span>
            </Link>
          ))}
        </section>
      )}

      {recent.length > 0 && (
        <section className="card">
          <h2>Letzte Matches</h2>
          {recent.map((e) => (
            <Link key={e.match.id} className="list-link" to={`/match/${e.match.id}`}>
              <span className="grow">
                {new Date(e.match.finished_at ?? e.match.created_at).toLocaleDateString('de-DE')} · von{' '}
                {nameOf(e.match.created_by)}
              </span>
              <span className="muted small">
                {e.place ? `${e.place}. Platz` : 'Ergebnis'}
                {e.lk_before != null && e.lk_after != null && <LkDelta before={e.lk_before} after={e.lk_after} />} ›
              </span>
            </Link>
          ))}
        </section>
      )}

      <section className="card">
        <h2>Rangliste</h2>
        {top.length === 0 && <p className="muted small">Noch keine gewerteten Matches.</p>}
        {top.map((p, i) => (
          <Link key={p.id} className={`rank-row ${p.id === profile.id ? 'me' : ''} ${i < 3 ? `top top-${i + 1}` : ''}`} to={`/spieler/${p.id}`}>
            <span className="rank">{i + 1}</span>
            <Avatar name={p.display_name} url={p.avatar_url} size={32} />
            <span className="grow name">{p.display_name}</span>
            <span className="lk-pill">{formatLk(p.lk)}</span>
          </Link>
        ))}
        <Link className="btn ghost small full" to="/rangliste">
          Ganze Rangliste
        </Link>
      </section>

      <Link className="howto-link muted small" to="/anleitung">
        Wie funktioniert Par Deux? Spiel, App und LK erklärt ›
      </Link>
    </div>
  )
}
