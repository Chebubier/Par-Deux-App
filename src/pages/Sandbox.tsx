import { useCallback, useEffect, useState } from 'react'
import { formatLk, supabase } from '../lib/supabase'
import LkChange from '../components/LkChange'
import { PlayerName } from '../components/ProBadge'

type Settings = {
  id: 'live' | 'sandbox'
  k: number
  scale: number
  min_gain: number
  hole_step: number
  hole_max: number
  start_lk: number
}

type SandboxPlayer = {
  id: string
  name: string
  start_lk: number
  lk: number
  best_lk: number
  matches_played: number
  wins: number
}

type SandboxResult = { player_id: string; name: string; place: number; lk_before: number; lk_after: number }
type SandboxMatch = { id: string; holes: number; results: SandboxResult[]; created_at: string }

const FIELDS: { key: keyof Omit<Settings, 'id'>; label: string; hint: string; step: string }[] = [
  { key: 'k', label: 'Stärke (K)', hint: 'Wie stark sich das Rating pro Duell bewegt', step: '0.1' },
  { key: 'scale', label: 'Skala', hint: 'Rating-Abstand, ab dem ein Sieg klar erwartet wird', step: '0.5' },
  { key: 'min_gain', label: 'Mindestgewinn', hint: 'So viel bringt jeder Sieg mindestens', step: '0.05' },
  { key: 'hole_step', label: 'Bonus pro Loch über 10', hint: 'Mehr Gewicht für lange Matches', step: '0.01' },
  { key: 'hole_max', label: 'Maximales Gewicht', hint: 'Obergrenze für lange Matches', step: '0.05' },
  { key: 'start_lk', label: 'Start-Rating', hint: 'Rating für neue Spieler', step: '0.5' },
]

async function call(fn: string, args: Record<string, unknown>) {
  const { error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
}

export default function Sandbox() {
  const [settings, setSettings] = useState<Record<string, Settings>>({})
  const [players, setPlayers] = useState<SandboxPlayer[]>([])
  const [history, setHistory] = useState<SandboxMatch[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [s, p, m] = await Promise.all([
      supabase.from('rating_settings').select('*'),
      supabase.from('sandbox_players').select('*').order('lk'),
      supabase.from('sandbox_matches').select('*').order('created_at', { ascending: false }).limit(10),
    ])
    if (s.error || p.error || m.error) {
      setError('Sandbox konnte nicht geladen werden. Ist Migration 004 ausgeführt?')
      return
    }
    setSettings(Object.fromEntries((s.data as Settings[]).map((x) => [x.id, x])))
    setPlayers(p.data as SandboxPlayer[])
    setHistory(m.data as SandboxMatch[])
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

  const sandbox = settings.sandbox
  const live = settings.live

  return (
    <>
      <section className="card">
        <h2>Sandbox</h2>
        <p className="muted small">
          Fiktive Spieler und Matches, komplett getrennt von den echten Daten. Hier kannst du die Rating-Formel
          ausprobieren und anpassen.
        </p>
        {error && <p className="error small">{error}</p>}
        {notice && <p className="notice small">{notice}</p>}
      </section>

      {sandbox && live && (
        <SettingsForm
          sandbox={sandbox}
          live={live}
          onSave={(v) =>
            run(
              () =>
                call('admin_update_settings', {
                  p_id: 'sandbox',
                  p_k: v.k,
                  p_scale: v.scale,
                  p_min_gain: v.min_gain,
                  p_hole_step: v.hole_step,
                  p_hole_max: v.hole_max,
                  p_start_lk: v.start_lk,
                }),
              'Sandbox-Einstellungen gespeichert.',
            )
          }
          onAdopt={() =>
            run(
              () => call('admin_adopt_sandbox_settings', {}),
              'Die Sandbox-Einstellungen gelten jetzt für alle künftigen echten Matches.',
            )
          }
        />
      )}

      <PlayersCard
        players={players}
        startLk={sandbox?.start_lk ?? 10}
        onAdd={(name, lk) => run(() => call('sandbox_add_player', { p_name: name, p_lk: lk }), `${name} angelegt.`)}
      />

      {players.length >= 2 && (
        <SimulateCard
          players={players}
          onPlay={(ids, places, holes) =>
            run(
              () => call('sandbox_play', { p_players: ids, p_places: places, p_holes: holes }),
              'Match simuliert.',
            )
          }
        />
      )}

      {history.length > 0 && (
        <section className="card">
          <h2>Letzte Simulationen</h2>
          {history.map((m) => (
            <div key={m.id} className="sandbox-match">
              <div className="muted small upper">{m.holes} Löcher</div>
              {[...m.results]
                .sort((a, b) => a.place - b.place)
                .map((r) => (
                  <div key={r.player_id} className="sandbox-result">
                    <span className="place">{r.place}.</span>
                    <span className="grow">{r.name}</span>
                    <LkChange before={r.lk_before} after={r.lk_after} />
                  </div>
                ))}
            </div>
          ))}
        </section>
      )}

      <ResetCard
        onReset={(all) =>
          run(
            () => call('sandbox_reset', { p_delete_players: all }),
            all ? 'Sandbox geleert.' : 'Alle Sandbox-Spieler stehen wieder auf ihrem Start-Rating.',
          )
        }
      />
    </>
  )
}

function SettingsForm({
  sandbox,
  live,
  onSave,
  onAdopt,
}: {
  sandbox: Settings
  live: Settings
  onSave: (v: Settings) => void
  onAdopt: () => void
}) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    setValues(Object.fromEntries(FIELDS.map((f) => [f.key, String(Number(sandbox[f.key]))])))
  }, [sandbox])

  const differs = FIELDS.some((f) => Number(sandbox[f.key]) !== Number(live[f.key]))

  return (
    <section className="card">
      <h2>Formel</h2>
      <p className="muted small">Links die Sandbox, rechts in Klammern der Wert für echte Matches.</p>
      {FIELDS.map((f) => (
        <div key={f.key} className="setting-row">
          <span className="grow">
            <span className="name">{f.label}</span>
            <span className="muted small block">{f.hint}</span>
          </span>
          <input
            type="number"
            inputMode="decimal"
            step={f.step}
            aria-label={f.label}
            value={values[f.key] ?? ''}
            onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
          />
          <span className="muted small live-value">({Number(live[f.key]).toString().replace('.', ',')})</span>
        </div>
      ))}
      <div className="row actions">
        <button
          className="btn primary small"
          onClick={() =>
            onSave({
              ...sandbox,
              ...Object.fromEntries(FIELDS.map((f) => [f.key, Number(String(values[f.key]).replace(',', '.'))])),
            })
          }
        >
          Speichern
        </button>
        {differs &&
          (confirm ? (
            <>
              <button
                className="btn danger small"
                onClick={() => {
                  setConfirm(false)
                  onAdopt()
                }}
              >
                Wirklich übernehmen
              </button>
              <button className="btn ghost small" onClick={() => setConfirm(false)}>
                Abbrechen
              </button>
            </>
          ) : (
            <button className="btn ghost small" onClick={() => setConfirm(true)}>
              Für echte Matches übernehmen
            </button>
          ))}
      </div>
      {confirm && (
        <p className="warning small">
          Gilt ab dem nächsten gewerteten Match. Bereits berechnete Matches bleiben, wie sie sind.
        </p>
      )}
    </section>
  )
}

function PlayersCard({
  players,
  startLk,
  onAdd,
}: {
  players: SandboxPlayer[]
  startLk: number
  onAdd: (name: string, lk: number) => void
}) {
  const [name, setName] = useState('')
  const [lk, setLk] = useState('')
  return (
    <section className="card">
      <h2>Fiktive Spieler</h2>
      {players.length === 0 && <p className="muted small">Noch keine Sandbox-Spieler.</p>}
      {players.map((p) => (
        <div key={p.id} className="list-row">
          <span className="grow name">
            <PlayerName name={p.name} bestLk={p.best_lk} />
          </span>
          <span className="muted small">
            {p.matches_played} M · {p.wins} S · Start {formatLk(p.start_lk)}
          </span>
          <span className="lk-pill">{formatLk(p.lk)}</span>
        </div>
      ))}
      <div className="row actions">
        <input className="grow" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input
          className="lk-input"
          type="number"
          inputMode="decimal"
          step="0.5"
          placeholder={formatLk(startLk)}
          value={lk}
          onChange={(e) => setLk(e.target.value)}
          aria-label="Rating"
        />
        <button
          className="btn primary small"
          onClick={() => {
            const value = lk.trim() === '' ? Number(startLk) : Number(lk.replace(',', '.'))
            onAdd(name.trim() || `Spieler ${players.length + 1}`, value)
            setName('')
            setLk('')
          }}
        >
          Anlegen
        </button>
      </div>
    </section>
  )
}

function SimulateCard({
  players,
  onPlay,
}: {
  players: SandboxPlayer[]
  onPlay: (ids: string[], places: number[], holes: number) => void
}) {
  // Reihenfolge der Auswahl = Platzierung; Gleichstand per Schalter zum Vordermann
  const [order, setOrder] = useState<string[]>([])
  const [ties, setTies] = useState<Set<string>>(new Set())
  const [holes, setHoles] = useState('9')

  const toggle = (id: string) => {
    setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
    setTies((t) => {
      const next = new Set(t)
      next.delete(id)
      return next
    })
  }

  const places: number[] = []
  order.forEach((id, i) => {
    places.push(i > 0 && ties.has(id) ? places[i - 1] : i + 1)
  })

  const shuffle = () => {
    const next = [...order]
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[next[i], next[j]] = [next[j], next[i]]
    }
    setOrder(next)
    setTies(new Set())
  }

  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '?'

  return (
    <section className="card">
      <h2>Match simulieren</h2>
      <p className="muted small">Tippe die Spieler in der Reihenfolge ihrer Platzierung an: zuerst den Sieger.</p>
      <div className="chip-wrap">
        {players.map((p) => {
          const idx = order.indexOf(p.id)
          return (
            <button key={p.id} className={`chip ${idx >= 0 ? 'active' : ''}`} onClick={() => toggle(p.id)}>
              {idx >= 0 ? `${places[idx]}. ` : ''}
              {p.name}
            </button>
          )
        })}
      </div>
      {order.length > 1 && (
        <div className="sim-order">
          {order.map((id, i) => (
            <div key={id} className="list-row">
              <span className="place">{places[i]}.</span>
              <span className="grow">{name(id)}</span>
              {i > 0 && (
                <label className="muted small tie-toggle">
                  <input
                    type="checkbox"
                    checked={ties.has(id)}
                    onChange={(e) => {
                      const next = new Set(ties)
                      if (e.target.checked) next.add(id)
                      else next.delete(id)
                      setTies(next)
                    }}
                  />{' '}
                  gleichauf
                </label>
              )}
            </div>
          ))}
        </div>
      )}
      <div className="row actions">
        <label className="muted small">
          Löcher{' '}
          <input
            className="lk-input"
            type="number"
            inputMode="numeric"
            min={1}
            value={holes}
            onChange={(e) => setHoles(e.target.value)}
          />
        </label>
        <button className="btn ghost small" disabled={order.length < 2} onClick={shuffle}>
          Zufällig
        </button>
        <button
          className="btn primary small grow"
          disabled={order.length < 2 || !(Number(holes) >= 1)}
          onClick={() => {
            onPlay(order, places, Number(holes))
            setOrder([])
            setTies(new Set())
          }}
        >
          Simulieren
        </button>
      </div>
    </section>
  )
}

function ResetCard({ onReset }: { onReset: (deleteAll: boolean) => void }) {
  const [confirm, setConfirm] = useState<null | 'lk' | 'all'>(null)
  return (
    <section className="card">
      <h2>Zurücksetzen</h2>
      {confirm ? (
        <div className="row actions">
          <button
            className="btn danger small"
            onClick={() => {
              onReset(confirm === 'all')
              setConfirm(null)
            }}
          >
            {confirm === 'all' ? 'Wirklich alles löschen' : 'Wirklich zurücksetzen'}
          </button>
          <button className="btn ghost small" onClick={() => setConfirm(null)}>
            Abbrechen
          </button>
        </div>
      ) : (
        <div className="row actions">
          <button className="btn ghost small" onClick={() => setConfirm('lk')}>
            Auf Start-Rating zurück
          </button>
          <button className="btn ghost small" onClick={() => setConfirm('all')}>
            Alles löschen
          </button>
        </div>
      )}
    </section>
  )
}
