import { useCallback, useEffect, useState } from 'react'
import PushSetupCard from '../components/PushSetupCard'
import { callUsersFunction, formatLk, supabase, type Profile } from '../lib/supabase'
import Avatar from '../components/Avatar'
import Sandbox from './Sandbox'
import TopLogo from '../components/TopLogo'
import { PlayerName, joinNames } from '../components/ProBadge'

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
  const deactivated = others.filter((p) => p.status === 'deactivated').length

  return (
    <div className="screen">
      <header className="topbar">
        <h1 className="page-title">Admin</h1>
        <TopLogo />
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

      <details className="card fold">
        <summary>
          <h2 className="grow">Spieler</h2>
          <span className="muted small">
            {others.length}
            {deactivated > 0 && ` · ${deactivated} deaktiviert`}
          </span>
          <span className="howto-toggle" aria-hidden="true" />
        </summary>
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
            onDelete={() =>
              run(
                () => callUsersFunction({ action: 'delete_player', user_id: p.id }),
                `${p.display_name} wurde endgültig gelöscht.`,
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
      </details>

      <MatchesCard key={players.length} players={players} />

      <PushSetupCard />
      <Sandbox />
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
  onDelete,
}: {
  player: Profile
  onReset: (password: string) => void
  onToggle: () => void
  onDelete: () => void
}) {
  const [resetOpen, setResetOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [pw, setPw] = useState('')
  return (
    <div className="row-block">
      <div className="row">
        <Avatar name={player.display_name} url={player.avatar_url} look={player} size={36} />
        <div className="grow">
          <div className="name">
            <PlayerName name={player.display_name} bestLk={player.best_lk} />
            {player.role === 'admin' && <span className="badge">Admin</span>}
            {player.status === 'deactivated' && <span className="badge muted-badge">deaktiviert</span>}
          </div>
          <div className="muted small">Rating {formatLk(player.lk)}</div>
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
      ) : confirmDelete ? (
        <>
          <p className="warning small">
            Löscht den Account von {player.display_name} endgültig. Gespielte Matches bleiben erhalten, dort steht
            nur noch der Name. Die Ratings aller anderen ändern sich nicht.
          </p>
          <div className="row actions">
            <button
              className="btn danger small"
              onClick={() => {
                setConfirmDelete(false)
                onDelete()
              }}
            >
              Endgültig löschen
            </button>
            <button className="btn ghost small" onClick={() => setConfirmDelete(false)}>
              Abbrechen
            </button>
          </div>
        </>
      ) : (
        <div className="row actions">
          <button className="btn ghost small" onClick={() => setResetOpen(true)}>
            Passwort zurücksetzen
          </button>
          {player.role !== 'admin' && (
            <>
              <button className="btn ghost small" onClick={onToggle}>
                {player.status === 'approved' ? 'Deaktivieren' : 'Aktivieren'}
              </button>
              <button className="btn ghost small" onClick={() => setConfirmDelete(true)}>
                Löschen
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

type AdminMatch = {
  id: string
  rated: boolean
  status: 'inviting' | 'running' | 'finished' | 'aborted'
  created_at: string
  match_participants: { player_id: string | null; guest_name: string | null; place: number | null; invite_status: string }[]
}

const STATUS_LABEL: Record<AdminMatch['status'], string> = {
  inviting: 'Einladung',
  running: 'läuft',
  finished: 'beendet',
  aborted: 'abgebrochen',
}

function MatchesCard({ players }: { players: Profile[] }) {
  const [matches, setMatches] = useState<AdminMatch[]>([])
  const [confirm, setConfirm] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('matches')
      .select('id, rated, status, created_at, match_participants(player_id, guest_name, place, invite_status)')
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) setError('Matches konnten nicht geladen werden.')
    else setMatches(data as AdminMatch[])
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const nameOf = (p: AdminMatch['match_participants'][number]) => {
    const player = players.find((x) => x.id === p.player_id)
    return <PlayerName name={p.guest_name ?? player?.display_name ?? '?'} bestLk={player?.best_lk} />
  }

  const remove = async (m: AdminMatch) => {
    setError(null)
    setNotice(null)
    setConfirm(null)
    const { error } = await supabase.rpc('admin_delete_match', { p_match: m.id })
    if (error) setError(error.message)
    else {
      setNotice(
        m.rated && m.status === 'finished'
          ? 'Match gelöscht. Alle Ratings wurden neu berechnet.'
          : 'Match gelöscht.',
      )
      await load()
    }
  }

  return (
    <section className="card">
      <h2>Matches</h2>
      <p className="muted small">
        Testmatches oder Fehleingaben löschen. Bei gewerteten Matches werden danach alle Ratings neu
        berechnet, als hätte es das Match nie gegeben.
      </p>
      {error && <p className="error small">{error}</p>}
      {notice && <p className="notice small">{notice}</p>}
      {matches.length === 0 && <p className="muted small">Noch keine Matches.</p>}
      {matches.map((m) => {
        const people = m.match_participants
          .filter((p) => p.invite_status === 'accepted' || m.status === 'inviting')
          .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
        return (
          <div key={m.id} className="row-block">
            <div className="row">
              <div className="grow">
                <div className="name">{joinNames(people.map(nameOf), ', ')}</div>
                <div className="muted small">
                  {new Date(m.created_at).toLocaleDateString('de-DE')} · {STATUS_LABEL[m.status]} ·{' '}
                  {m.rated ? 'gewertet' : 'ungewertet'}
                </div>
              </div>
              {confirm === m.id ? (
                <>
                  <button className="btn danger small" onClick={() => remove(m)}>
                    Löschen
                  </button>
                  <button className="btn ghost small" onClick={() => setConfirm(null)}>
                    Nein
                  </button>
                </>
              ) : (
                <button className="btn ghost small" onClick={() => setConfirm(m.id)}>
                  Löschen
                </button>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
