import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { callUsersFunction, formatLk, supabase, type Profile } from '../lib/supabase'
import Avatar from '../components/Avatar'

export default function Admin() {
  const [players, setPlayers] = useState<Profile[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) setError('Spieler konnten nicht geladen werden.')
    else setPlayers(data as Profile[])
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const run = async (action: () => Promise<unknown>, success: string) => {
    setError(null)
    setNotice(null)
    try {
      await action()
      setNotice(success)
      await load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const pending = players.filter((p) => p.status === 'pending')
  const others = players.filter((p) => p.status !== 'pending')

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Admin</h1>
        <Link className="btn ghost small" to="/">
          Zurück
        </Link>
      </header>

      {error && <p className="error card">{error}</p>}
      {notice && <p className="notice card">{notice}</p>}

      <section className="card">
        <h2>Wartende Registrierungen</h2>
        {pending.length === 0 && <p className="muted">Keine offenen Registrierungen.</p>}
        {pending.map((p) => (
          <PendingRow
            key={p.id}
            player={p}
            nameTaken={others.some(
              (o) => o.status === 'approved' && o.display_name.toLowerCase() === p.display_name.toLowerCase(),
            )}
            onApprove={(name) =>
              run(async () => {
                const { error } = await supabase.rpc('admin_approve', { p_id: p.id, p_name: name })
                if (error) throw new Error(error.message)
              }, `${name} wurde freigegeben.`)
            }
            onReject={() =>
              run(
                () => callUsersFunction({ action: 'reject', user_id: p.id }),
                `Registrierung von ${p.display_name} wurde abgelehnt.`,
              )
            }
          />
        ))}
      </section>

      <section className="card">
        <h2>Spieler</h2>
        {others.map((p) => (
          <PlayerRow
            key={p.id}
            player={p}
            onReset={(pw) =>
              run(
                () => callUsersFunction({ action: 'reset_password', user_id: p.id, password: pw }),
                `Neues Passwort für ${p.display_name} gesetzt.`,
              )
            }
            onToggle={() =>
              run(async () => {
                const next = p.status === 'approved' ? 'deactivated' : 'approved'
                const { error } = await supabase.rpc('admin_set_status', { p_id: p.id, p_status: next })
                if (error) throw new Error(error.message)
              }, p.status === 'approved' ? `${p.display_name} deaktiviert.` : `${p.display_name} aktiviert.`)
            }
          />
        ))}
      </section>

      <section className="card soon">
        <h2>Sandbox</h2>
        <p className="muted">Kommt mit Meilenstein 3: fiktive Spieler und Matches simulieren.</p>
      </section>
    </div>
  )
}

function PendingRow({
  player,
  nameTaken,
  onApprove,
  onReject,
}: {
  player: Profile
  nameTaken: boolean
  onApprove: (name: string) => void
  onReject: () => void
}) {
  const [name, setName] = useState(player.display_name)
  const [confirmReject, setConfirmReject] = useState(false)
  const conflict = nameTaken || player.name_conflict
  return (
    <div className="row-block">
      <div className="row">
        <Avatar name={player.display_name} size={36} />
        <div className="grow">
          <div className="name">{player.requested_name}</div>
          <div className="muted small">
            registriert am {new Date(player.created_at).toLocaleDateString('de-DE')}
          </div>
        </div>
      </div>
      {conflict && (
        <p className="warning small">
          Dieser Name ist schon vergeben oder wurde doppelt angefragt. Bitte ergänze den Namen, z. B.
          „{player.requested_name} (Ort)“.
        </p>
      )}
      <div className="row">
        <input className="grow" value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" />
      </div>
      <div className="row actions">
        <button className="btn primary small" onClick={() => onApprove(name)}>
          Freigeben
        </button>
        {confirmReject ? (
          <>
            <button className="btn danger small" onClick={onReject}>
              Wirklich ablehnen
            </button>
            <button className="btn ghost small" onClick={() => setConfirmReject(false)}>
              Abbrechen
            </button>
          </>
        ) : (
          <button className="btn ghost small" onClick={() => setConfirmReject(true)}>
            Ablehnen
          </button>
        )}
      </div>
    </div>
  )
}

function PlayerRow({
  player,
  onReset,
  onToggle,
}: {
  player: Profile
  onReset: (password: string) => void
  onToggle: () => void
}) {
  const [resetOpen, setResetOpen] = useState(false)
  const [pw, setPw] = useState('')
  return (
    <div className="row-block">
      <div className="row">
        <Avatar name={player.display_name} url={player.avatar_url} size={36} />
        <div className="grow">
          <div className="name">
            {player.display_name}
            {player.role === 'admin' && <span className="badge">Admin</span>}
            {player.status === 'deactivated' && <span className="badge muted-badge">deaktiviert</span>}
          </div>
          <div className="muted small">LK {formatLk(player.lk)}</div>
        </div>
      </div>
      {resetOpen ? (
        <div className="row actions">
          <input
            className="grow"
            type="text"
            placeholder="Neues Passwort (mind. 8 Zeichen)"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
          />
          <button
            className="btn primary small"
            onClick={() => {
              onReset(pw)
              setPw('')
              setResetOpen(false)
            }}
          >
            Setzen
          </button>
          <button className="btn ghost small" onClick={() => setResetOpen(false)}>
            Abbrechen
          </button>
        </div>
      ) : (
        <div className="row actions">
          <button className="btn ghost small" onClick={() => setResetOpen(true)}>
            Passwort zurücksetzen
          </button>
          {player.role !== 'admin' && (
            <button className="btn ghost small" onClick={onToggle}>
              {player.status === 'approved' ? 'Deaktivieren' : 'Aktivieren'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
