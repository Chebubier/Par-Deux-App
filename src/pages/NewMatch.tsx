import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { loadPlayers, rpc } from '../lib/matches'
import { formatLk, type Profile } from '../lib/supabase'
import Avatar from '../components/Avatar'

export default function NewMatch() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const [players, setPlayers] = useState<Profile[]>([])
  const [rated, setRated] = useState(true)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [guests, setGuests] = useState<string[]>([])
  const [guestInput, setGuestInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    loadPlayers().then((list) => setPlayers(list.filter((p) => p.id !== profile?.id)))
  }, [profile?.id])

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
      })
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
        <Link className="btn ghost small" to="/">
          Zurück
        </Link>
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
            ? 'Zählt für die Leistungsklasse. Mindestens 5 Löcher, nur Spieler mit Account.'
            : 'Zählt nicht für die Leistungsklasse. Gäste ohne Account sind erlaubt.'}
        </p>
      </section>

      <section className="card">
        <h2>Mitspieler einladen</h2>
        <p className="muted small hint">Eingeladene müssen in der App zustimmen, bevor sie dabei sind.</p>
        {players.length === 0 && <p className="muted">Noch keine anderen Spieler freigegeben.</p>}
        <div className="pick-list">
          {players.map((p) => (
            <button
              key={p.id}
              className={`pick ${selected.has(p.id) ? 'picked' : ''}`}
              onClick={() => toggle(p.id)}
            >
              <Avatar name={p.display_name} url={p.avatar_url} size={36} />
              <span className="grow left">{p.display_name}</span>
              <span className="muted small">LK {formatLk(p.lk)}</span>
              <span className="check">{selected.has(p.id) ? '✓' : ''}</span>
            </button>
          ))}
        </div>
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
        {busy ? 'Wird angelegt …' : count === 0 ? 'Mitspieler auswählen' : `Match anlegen (${count + 1} Spieler)`}
      </button>
    </div>
  )
}
