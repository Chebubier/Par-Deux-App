import { useEffect, useMemo, useState } from 'react'
import { notifyInvites } from '../lib/push'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { DEFAULT_HOLES, MAX_HOLES, MIN_HOLES, loadPlayers, rpc } from '../lib/matches'
import { formatLk, supabase, type Profile } from '../lib/supabase'
import Avatar from '../components/Avatar'
import TopLogo from '../components/TopLogo'
import { PlayerName } from '../components/ProBadge'

export default function NewMatch() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [players, setPlayers] = useState<Profile[]>([])
  const [rated, setRated] = useState(true)
  const [holes, setHoles] = useState(DEFAULT_HOLES)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [guests, setGuests] = useState<string[]>([])
  const [guestInput, setGuestInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState('')
  const [recentIds, setRecentIds] = useState<string[]>([])

  useEffect(() => {
    loadPlayers().then((list) => setPlayers(list.filter((p) => p.id !== profile?.id)))
    if (profile) loadRecentOpponents(profile.id).then(setRecentIds)
  }, [profile?.id])

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players])
  const recent = recentIds.map((id) => byId.get(id)).filter((p): p is Profile => !!p).slice(0, RECENT_COUNT)
  const q = normalize(query.trim())
  const results = q ? players.filter((p) => normalize(p.display_name).includes(q)).slice(0, 30) : []
  // Bei wenigen Spielern einfach alle zeigen, sonst nur Zuletzt + Suche
  const showAll = !q && players.length <= SHOW_ALL_UP_TO

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  const addGuest = () => {
    const name = guestInput.trim()
    if (!name) return
    setGuests([...guests, name])
    setGuestInput('')
  }

  const create = async () => {
    setError(null)
    setBusy(true)
    try {
      const id = await rpc<string>('create_match', {
        p_rated: rated,
        p_player_ids: [...selected],
        p_guest_names: rated ? [] : guests,
        p_hole_count: holes,
      })
      if (selected.size > 0) notifyInvites(id)
      navigate(`/match/${id}`)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  const count = selected.size + (rated ? 0 : guests.length)

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Neues Match</h1>
        <TopLogo />
      </header>

      <section className="card">
        <h2>Wertung</h2>
        <div className="segmented">
          <button className={rated ? 'active' : ''} onClick={() => setRated(true)}>
            Gewertet
          </button>
          <button className={!rated ? 'active' : ''} onClick={() => setRated(false)}>
            Ungewertet
          </button>
        </div>
        <p className="muted small hint">
          {rated
            ? 'Zählt für das Rating. Nur Spieler mit Account.'
            : 'Zählt nicht für das Rating. Gäste ohne Account sind erlaubt.'}
        </p>
      </section>

      <section className="card">
        <h2>Löcher</h2>
        <div className="hole-picker">
          <button className="step" aria-label="weniger Löcher" disabled={holes <= MIN_HOLES} onClick={() => setHoles(holes - 1)}>
            −
          </button>
          <span className="hole-picker-value" aria-live="polite" aria-label={`${holes} Löcher`}>
            {holes}
          </span>
          <button className="step" aria-label="mehr Löcher" disabled={holes >= MAX_HOLES} onClick={() => setHoles(holes + 1)}>
            +
          </button>
        </div>
        <div className="hole-presets">
          {HOLE_PRESETS.map((n) => (
            <button key={n} className={`chip ${holes === n ? 'active' : ''}`} onClick={() => setHoles(n)}>
              {n}
            </button>
          ))}
        </div>
        <p className="muted small hint">Mindestens {MIN_HOLES}. Nach dem Anlegen steht die Zahl fest.</p>
      </section>

      <section className="card">
        <h2>Mitspieler einladen</h2>
        <p className="muted small hint">Eingeladene müssen in der App zustimmen, bevor sie dabei sind.</p>
        {players.length === 0 && <p className="muted">Noch keine anderen Spieler freigegeben.</p>}

        {selected.size > 0 && (
          <div className="chosen">
            {[...selected].map((id) => {
              const p = byId.get(id)
              if (!p) return null
              return (
                <button key={id} className="chosen-chip" onClick={() => toggle(id)} aria-label={`${p.display_name} entfernen`}>
                  <Avatar name={p.display_name} url={p.avatar_url} look={p} size={24} />
                  <span>
                    <PlayerName name={p.display_name} bestLk={p.best_lk} />
                  </span>
                  <span className="x">×</span>
                </button>
              )
            })}
          </div>
        )}

        {players.length > 0 && (
          <input
            className="search"
            type="search"
            placeholder="Spieler suchen"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            enterKeyHint="search"
          />
        )}

        {q && (
          <PickList players={results} selected={selected} onToggle={toggle}>
            {results.length === 0 && <p className="muted small">Niemand mit „{query.trim()}“ gefunden.</p>}
          </PickList>
        )}

        {showAll && <PickList players={players} selected={selected} onToggle={toggle} />}

        {!q && !showAll && (
          <>
            <div className="muted small upper sub-label">Zuletzt gespielt</div>
            <PickList players={recent} selected={selected} onToggle={toggle}>
              {recent.length === 0 && <p className="muted small">Noch keine Matches. Nutze die Suche.</p>}
            </PickList>
          </>
        )}
      </section>

      {!rated && (
        <section className="card">
          <h2>Gäste</h2>
          <div className="row">
            <input
              className="grow"
              placeholder="Name des Gasts"
              value={guestInput}
              onChange={(e) => setGuestInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addGuest()}
            />
            <button className="btn ghost small" onClick={addGuest}>
              Hinzufügen
            </button>
          </div>
          {guests.map((g, i) => (
            <div key={i} className="row guest-row">
              <span className="grow">{g}</span>
              <button className="btn ghost small" onClick={() => setGuests(guests.filter((_, j) => j !== i))}>
                Entfernen
              </button>
            </div>
          ))}
        </section>
      )}

      {error && <p className="error card">{error}</p>}
      <button className="btn primary big" disabled={busy || count === 0} onClick={create}>
        {busy ? 'Wird angelegt …' : count === 0 ? 'Mitspieler auswählen' : `Match anlegen (${count + 1} Spieler, ${holes} Löcher)`}
      </button>
    </div>
  )
}

const HOLE_PRESETS = [6, 9, 12, 18]
const RECENT_COUNT = 6
const SHOW_ALL_UP_TO = 8

/** Kleinschreibung, ohne Akzente, damit „Müller“ auch mit „muller“ gefunden wird. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Mitspieler aus den eigenen Matches, neueste zuerst, ohne Doppelte. */
async function loadRecentOpponents(myId: string): Promise<string[]> {
  const { data } = await supabase
    .from('match_participants')
    .select('player_id, invite_status, match:matches(created_at)')
    .not('player_id', 'is', null)
    .neq('player_id', myId)
    .limit(300)
  const rows = (data ?? []) as unknown as { player_id: string; match: { created_at: string } | null }[]
  rows.sort((a, b) => (b.match?.created_at ?? '').localeCompare(a.match?.created_at ?? ''))
  return [...new Set(rows.map((r) => r.player_id))]
}

function PickList({
  players,
  selected,
  onToggle,
  children,
}: {
  players: Profile[]
  selected: Set<string>
  onToggle: (id: string) => void
  children?: React.ReactNode
}) {
  return (
    <div className="pick-list">
      {children}
      {players.map((p) => (
        <button key={p.id} className={`pick ${selected.has(p.id) ? 'picked' : ''}`} onClick={() => onToggle(p.id)}>
          <Avatar name={p.display_name} url={p.avatar_url} look={p} size={36} />
          <span className="grow left">
            <PlayerName name={p.display_name} bestLk={p.best_lk} />
          </span>
          <span className="muted small">Rating {formatLk(p.lk)}</span>
          <span className="check">{selected.has(p.id) ? '✓' : ''}</span>
        </button>
      ))}
    </div>
  )
}
