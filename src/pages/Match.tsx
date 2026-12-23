import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import {
  INACTIVITY_MINUTES,
  PAR,
  flushScores,
  formatOverPar,
  loadMatch,
  loadPlayers,
  participantName,
  pendingScores,
  queueScore,
  rpc,
  type MatchData,
  type Participant,
} from '../lib/matches'
import { isPro, supabase, type Profile } from '../lib/supabase'
import Avatar from '../components/Avatar'
import LkChange from '../components/LkChange'
import TopLogo from '../components/TopLogo'
import { ParticipantName, PlayerName, joinNames } from '../components/ProBadge'
import { resultImageFile, shareFile } from '../lib/shareImage'
import { useFirstView } from '../lib/motion'
import CoinAmount from '../components/CoinAmount'
import { loadMatchCoins, type MatchCoins } from '../lib/shop'

export default function MatchPage() {
  const { id = '' } = useParams()
  const { profile } = useAuth()
  const [data, setData] = useState<MatchData | null>(null)
  const [players, setPlayers] = useState<Map<string, Profile>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(pendingScores())

  const reload = useCallback(async () => {
    try {
      setData(await loadMatch(id))
      setPending(pendingScores())
    } catch (err) {
      setError((err as Error).message)
    }
  }, [id])

  useEffect(() => {
    void reload()

    // Live-Aktualisierung für alle Teilnehmer
    const channel = supabase
      .channel(`match-${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'scores', filter: `match_id=eq.${id}` }, () => void reload())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'holes', filter: `match_id=eq.${id}` }, () => void reload())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'match_participants', filter: `match_id=eq.${id}` }, () => void reload())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches', filter: `id=eq.${id}` }, () => void reload())
      .subscribe()

    // Rückfall, falls die Live-Verbindung abreißt; außerdem offene Eingaben senden
    const timer = setInterval(async () => {
      if (Object.keys(pendingScores()).length > 0) {
        await flushScores()
        setPending(pendingScores())
      }
      void reload()
    }, 15000)
    const online = async () => {
      await flushScores()
      void reload()
    }
    window.addEventListener('online', online)
    return () => {
      void supabase.removeChannel(channel)
      clearInterval(timer)
      window.removeEventListener('online', online)
    }
  }, [id, reload])

  // Nach der Wertung neu laden, damit ein neu verdientes Pro-Badge sofort erscheint
  const ratingApplied = data?.match.rating_applied ?? false
  useEffect(() => {
    loadPlayers().then((list) => setPlayers(new Map(list.map((p) => [p.id, p]))))
  }, [ratingApplied])

  if (error) {
    return (
      <div className="screen">
        <p className="error card">{error}</p>
        <Link className="btn ghost" to="/">
          Zur Startseite
        </Link>
      </div>
    )
  }
  if (!data || !profile) {
    return (
      <div className="screen center">
        <div className="spinner" />
      </div>
    )
  }

  const isScorekeeper = data.match.created_by === profile.id
  const props = { data, players, isScorekeeper, myId: profile.id, reload, pending, setPending }

  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <div className="muted small upper">{data.match.rated ? 'Gewertetes Match' : 'Ungewertetes Match'}</div>
          <h1 className="page-title">{titleFor(data)}</h1>
        </div>
        <TopLogo />
      </header>
      {data.match.status === 'inviting' && <Inviting {...props} />}
      {data.match.status === 'running' && <Running {...props} />}
      {data.match.status === 'finished' && <Finished {...props} />}
      {data.match.status === 'aborted' && (
        <section className="card">
          <h2>Abgebrochen</h2>
          <p className="muted">
            {data.match.auto_aborted
              ? `${INACTIVITY_MINUTES} Minuten lang wurde nichts eingetragen. Das Match wurde automatisch ohne Wertung abgebrochen.`
              : 'Dieses Match wurde ohne Wertung abgebrochen.'}
          </p>
        </section>
      )}
    </div>
  )
}

function titleFor(d: MatchData) {
  switch (d.match.status) {
    case 'inviting':
      return 'Einladung'
    case 'running':
      if (d.holes.length === 0) return 'Los geht’s'
      return `Loch ${d.holes.length}${d.match.hole_count ? ` von ${d.match.hole_count}` : ''}`
    case 'finished':
      return 'Ergebnis'
    default:
      return 'Match'
  }
}

type Props = {
  data: MatchData
  players: Map<string, Profile>
  isScorekeeper: boolean
  myId: string
  reload: () => Promise<void>
  pending: Record<string, number>
  setPending: (p: Record<string, number>) => void
}

function useAction(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      await reload()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}

// ---------------------------------------------------------------------------
// Einladungsphase
// ---------------------------------------------------------------------------

function Inviting({ data, players, isScorekeeper, myId, reload }: Props) {
  const { busy, error, run } = useAction(reload)
  const [confirmAbort, setConfirmAbort] = useState(false)
  const me = data.participants.find((p) => p.player_id === myId)
  const accepted = data.participants.filter((p) => p.invite_status === 'accepted')
  const labels: Record<string, string> = {
    invited: 'wartet',
    accepted: 'dabei',
    declined: 'abgelehnt',
    expired: 'abgelaufen',
  }
  const creator = data.match.created_by ? players.get(data.match.created_by) : undefined

  return (
    <>
      {me?.invite_status === 'invited' && (
        <section className="card highlight">
          <h2>
            <PlayerName name={creator?.display_name || 'Jemand'} bestLk={creator?.best_lk} /> lädt dich ein
          </h2>
          <p className="muted small hint">
            {data.match.hole_count ? `${data.match.hole_count} Löcher. ` : ''}
            {data.match.rated ? 'Gewertetes Match, zählt für dein Rating.' : 'Ungewertetes Match.'}
          </p>
          <div className="row actions">
            <button className="btn primary grow" disabled={busy} onClick={() => run(() => rpc('respond_invite', { p_match: data.match.id, p_accept: true }))}>
              Beitreten
            </button>
            <button className="btn ghost" disabled={busy} onClick={() => run(() => rpc('respond_invite', { p_match: data.match.id, p_accept: false }))}>
              Ablehnen
            </button>
          </div>
        </section>
      )}

      <section className="card">
        <div className="hole-head">
          <h2>Spieler</h2>
          {data.match.hole_count && <span className="planned-holes">{data.match.hole_count} Löcher</span>}
        </div>
        {data.participants.map((p) => (
          <div key={p.id} className="row player-row">
            <Avatar name={participantName(p, players)} url={players.get(p.player_id ?? '')?.avatar_url} look={players.get(p.player_id ?? '')} size={36} />
            <span className="grow">
              <ParticipantName p={p} players={players} />
            </span>
            <span className={`status-pill ${p.invite_status}`}>{labels[p.invite_status]}</span>
          </div>
        ))}
      </section>

      {error && <p className="error card">{error}</p>}

      {isScorekeeper && (
        <>
          <button
            className="btn primary big"
            disabled={busy || accepted.length < 2}
            onClick={() => run(() => rpc('start_match', { p_match: data.match.id }))}
          >
            {accepted.length < 2 ? 'Warte auf Zustimmung …' : `Match starten (${accepted.length} Spieler)`}
          </button>
          <p className="muted small center-text">
            Gestartet wird mit allen, die zugestimmt haben. Offene Einladungen verfallen.
          </p>
          <AbortButton confirm={confirmAbort} setConfirm={setConfirmAbort} busy={busy} onAbort={() => run(() => rpc('abort_match', { p_match: data.match.id }))} />
        </>
      )}
    </>
  )
}

function AbortButton({
  confirm,
  setConfirm,
  busy,
  onAbort,
}: {
  confirm: boolean
  setConfirm: (v: boolean) => void
  busy: boolean
  onAbort: () => void
}) {
  return confirm ? (
    <div className="row actions">
      <button className="btn danger grow" disabled={busy} onClick={onAbort}>
        Wirklich abbrechen
      </button>
      <button className="btn ghost" onClick={() => setConfirm(false)}>
        Nein
      </button>
    </div>
  ) : (
    <button className="btn ghost" onClick={() => setConfirm(true)}>
      Abbrechen (ohne Wertung)
    </button>
  )
}

// ---------------------------------------------------------------------------
// Laufendes Match: Scorekarte
// ---------------------------------------------------------------------------

function Running({ data, players, isScorekeeper, myId, reload, pending, setPending }: Props) {
  const { busy, error, run } = useAction(reload)
  const [selectedHole, setSelectedHole] = useState<string | null>(null)
  const [confirmAbort, setConfirmAbort] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [confirmFinish, setConfirmFinish] = useState(false)
  const top = useRef<HTMLElement>(null)
  const navigate = useNavigate()

  const team = useMemo(
    () =>
      data.participants
        .filter((p) => p.invite_status === 'accepted')
        .sort((a, b) => (a.turn_order ?? 0) - (b.turn_order ?? 0)),
    [data.participants],
  )

  // Server-Werte mit lokal gepufferten Eingaben überlagern
  const scoreOf = useCallback(
    (holeId: string, pid: string): number => {
      const key = `${holeId}|${pid}`
      if (key in pending) return pending[key]
      return data.scores.find((s) => s.hole_id === holeId && s.participant_id === pid)?.strokes ?? PAR
    },
    [data.scores, pending],
  )

  const holes = data.holes
  const latest = holes.at(-1)
  // Ohne Auswahl immer das Loch zeigen, das gerade gespielt wird
  const current = holes.find((h) => h.id === selectedHole) ?? latest
  const chooser = team.find((p) => p.id === latest?.chosen_by)
  const planned = data.match.hole_count ?? holes.length
  const isLast = holes.length >= planned
  const [unsent, setUnsent] = useState(0)

  const setScore = async (holeId: string, pid: string, strokes: number) => {
    // Sofort lokal anzeigen, im Hintergrund speichern
    queueScore(holeId, pid, strokes)
    setPending(pendingScores())
    const left = await flushScores()
    setUnsent(left)
    // Erst frische Daten laden, dann den Puffer leeren, damit nichts kurz zurückspringt
    if (left === 0) await reload()
  }

  // Hinweis nur zeigen, wenn wirklich etwas hängen geblieben ist (kein Netz)
  const pendingCount = unsent > 0 ? Object.keys(pending).length : 0

  const standings = team
    .map((p) => {
      const total = holes.reduce((sum, h) => sum + scoreOf(h.id, p.id), 0)
      return { p, total, over: total - PAR * holes.length }
    })
    .sort((a, b) => a.over - b.over)
  const overOf = new Map(standings.map((x) => [x.p.id, x.over]))

  // Kurz vor dem automatischen Abbruch warnen (die Seite lädt alle 15 Sekunden neu)
  const abortAt = data.match.last_activity_at
    ? new Date(data.match.last_activity_at).getTime() + INACTIVITY_MINUTES * 60_000
    : null
  const abortSoon = abortAt != null && abortAt - Date.now() <= 5 * 60_000

  const nextHole = () =>
    run(async () => {
      await rpc('add_hole', { p_match: data.match.id })
      setSelectedHole(null)
      // Nach oben, damit sofort zu sehen ist, wer jetzt aussucht
      top.current?.closest('.app-scroll')?.scrollTo({ top: 0, behavior: 'smooth' })
    })

  const finish = () =>
    run(async () => {
      // Erst müssen alle Eingaben beim Server sein, sonst würden dort die vorausgewählten 2 zählen
      if ((await flushScores()) > 0) throw new Error('Es sind noch nicht alle Eingaben gespeichert. Bitte gleich noch einmal versuchen.')
      await rpc('finish_match', { p_match: data.match.id })
    })

  return (
    <>
      {chooser && (
        <section className="card chooser" ref={top} aria-live="polite">
          <span className="winner-ring">
            <Avatar name={participantName(chooser, players)} url={players.get(chooser.player_id ?? '')?.avatar_url} look={players.get(chooser.player_id ?? '')} size={60} />
          </span>
          <div className="chooser-text">
            <div className="upper chooser-label">{chooser.player_id === myId ? 'Du suchst jetzt aus' : 'Jetzt sucht aus'}</div>
            <div className="chooser-name">
              <ParticipantName p={chooser} players={players} />
            </div>
          </div>
        </section>
      )}

      {current && (
        <section className="card">
          <div className="hole-head">
            <h2>Loch {current.number}</h2>
            <span className="muted small">Par {PAR}</span>
          </div>
          {team.map((p) => (
            <ScoreRow
              key={p.id}
              name={participantName(p, players)}
              bestLk={players.get(p.player_id ?? '')?.best_lk}
              total={overOf.get(p.id) ?? 0}
              value={scoreOf(current.id, p.id)}
              editable={isScorekeeper}
              onChange={(v) => setScore(current.id, p.id, v)}
            />
          ))}
          {holes.length > 1 && (
            <div className="hole-chips">
              {holes.map((h) => (
                <button
                  key={h.id}
                  className={`chip ${h.id === current.id ? 'active' : ''}`}
                  onClick={() => setSelectedHole(h.id === latest?.id ? null : h.id)}
                >
                  {h.number}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {isScorekeeper &&
        (latest && current && current.id !== latest.id ? (
          <button className="btn primary big" onClick={() => setSelectedHole(null)}>
            Zurück zu Loch {latest.number}
          </button>
        ) : !isLast || !latest ? (
          <button className="btn primary big" disabled={busy} onClick={nextHole}>
            Weiter zu Loch {holes.length + 1}
          </button>
        ) : confirmFinish ? (
          <section className="card highlight" ref={scrollToCenter}>
            <h2>Stimmen alle Schläge?</h2>
            <p className="muted small hint">Danach lässt sich nichts mehr ändern.</p>
            <div className="row actions">
              <button className="btn primary grow" disabled={busy} onClick={finish}>
                Ja, beenden
              </button>
              <button className="btn ghost" onClick={() => setConfirmFinish(false)}>
                Nein
              </button>
            </div>
          </section>
        ) : (
          <button className="btn primary big" disabled={busy} onClick={() => setConfirmFinish(true)}>
            Match beenden
          </button>
        ))}

      {abortSoon && (
        <p className="warning small">
          Schon länger nichts eingetragen. Ohne neuen Eintrag wird das Match um{' '}
          {new Date(abortAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr ohne Wertung
          abgebrochen.
        </p>
      )}

      {pendingCount > 0 && (
        <p className="warning small">
          {pendingCount} Eingabe{pendingCount > 1 ? 'n' : ''} noch nicht gespeichert. Wird automatisch gesendet, sobald
          wieder Netz da ist.
        </p>
      )}
      {error && <p className="error card">{error}</p>}

      <section className="card">
        <h2>Zwischenstand</h2>
        <table className="standings">
          <thead>
            <tr>
              <th>Spieler</th>
              <th>Schläge</th>
              <th>+/– Par</th>
            </tr>
          </thead>
          <tbody>
            {standings.map(({ p, total, over }) => (
              <tr key={p.id} className={over === standings[0].over ? 'leader' : ''}>
                <td>
                  <ParticipantName p={p} players={players} />
                </td>
                <td>{total}</td>
                <td className={over <= 0 ? 'under' : ''}>{formatOverPar(over)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!isScorekeeper && <p className="muted small hint">Die Scorekarte führt der Ersteller. Sie aktualisiert sich live.</p>}
      </section>

      {isScorekeeper && (
        <section className="card">
          <h2>Match</h2>
          <div className="stack">
            {holes.length > 1 &&
              (confirmRemove ? (
                <div className="row actions">
                  <button
                    className="btn danger grow"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await rpc('remove_last_hole', { p_match: data.match.id })
                        setSelectedHole(null)
                        setConfirmRemove(false)
                        setConfirmFinish(false)
                      })
                    }
                  >
                    Loch {holes.length} wirklich zurücknehmen
                  </button>
                  <button className="btn ghost" onClick={() => setConfirmRemove(false)}>
                    Nein
                  </button>
                </div>
              ) : (
                <button className="btn ghost" onClick={() => setConfirmRemove(true)}>
                  Loch {holes.length} zurücknehmen
                </button>
              ))}
            <AbortButton
              confirm={confirmAbort}
              setConfirm={setConfirmAbort}
              busy={busy}
              onAbort={() =>
                run(async () => {
                  await rpc('abort_match', { p_match: data.match.id })
                  navigate('/')
                })
              }
            />
          </div>
        </section>
      )}
    </>
  )
}

/** Rückfrage in die Bildmitte holen, sonst liegt sie halb hinter der Navigationsleiste */
function scrollToCenter(el: HTMLElement | null) {
  el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
}

function ScoreRow({
  name,
  bestLk,
  total,
  value,
  editable,
  onChange,
}: {
  name: string
  bestLk?: number
  total: number
  value: number
  editable: boolean
  onChange: (v: number) => void
}) {
  const cls = value < PAR ? 'under' : value === PAR ? 'par' : value <= PAR + 2 ? 'over' : 'bad'
  return (
    <div className="score-row">
      <span className="grow score-who">
        <span className={`score-name ${isPro(bestLk) ? 'pro' : ''}`}>
          <PlayerName name={name} bestLk={bestLk} />
        </span>
        <span className={`score-total ${total < 0 ? 'under' : ''}`}>{formatOverPar(total)} gesamt</span>
      </span>
      {editable && (
        <button className="step" aria-label="weniger" onClick={() => onChange(Math.max(1, value - 1))}>
          −
        </button>
      )}
      <span className={`score-value ${cls}`}>
        {/* key: bei jeder Änderung neu einblenden (kurzes „Pop“) */}
        <span key={value} className="pop">
          {value}
        </span>
      </span>
      {editable && (
        <button className="step" aria-label="mehr" onClick={() => onChange(Math.min(99, value + 1))}>
          +
        </button>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Ergebnis
// ---------------------------------------------------------------------------

function Finished({ data, players }: Props) {
  const ranked = data.participants
    .filter((p) => p.invite_status === 'accepted')
    .sort((a, b) => (a.place ?? 99) - (b.place ?? 99))
  const holes = data.holes.length
  const showLk = data.match.rated && data.match.rating_applied
  const [file, setFile] = useState<File | null>(null)
  const [shareError, setShareError] = useState<string | null>(null)
  // Ergebnis-Auftritt nur beim ersten Öffnen auf diesem Gerät
  const reveal = useFirstView(`result-${data.match.id}`)
  const winners = ranked.filter((p) => p.place === 1)
  const [coins, setCoins] = useState<MatchCoins | null>(null)

  useEffect(() => {
    if (showLk) loadMatchCoins(data.match.id).then(setCoins)
  }, [showLk, data.match.id])

  // Bild schon vorbereiten, damit das Teilen-Menü sofort beim Antippen aufgeht
  useEffect(() => {
    let alive = true
    resultImageFile(data, players)
      .then((f) => alive && setFile(f))
      .catch(() => alive && setShareError('Das Bild konnte nicht erstellt werden.'))
    return () => {
      alive = false
    }
  }, [data, players])

  const share = () => {
    if (!file) return
    setShareError(null)
    shareFile(file).catch(() => setShareError('Teilen hat nicht geklappt.'))
  }

  return (
    <>
      {winners.length > 0 && (
        <section className={`card winner-card ${reveal ? 'reveal' : ''}`}>
          <div className="winner-avatars">
            {winners.map((p) => (
              <span key={p.id} className="winner-ring">
                <Avatar name={participantName(p, players)} url={players.get(p.player_id ?? '')?.avatar_url} look={players.get(p.player_id ?? '')} size={72} />
              </span>
            ))}
          </div>
          <div className="upper winner-label">{winners.length > 1 ? 'Geteilter Sieg' : 'Sieg'}</div>
          <div className="winner-name">
            {joinNames(winners.map((p) => <ParticipantName p={p} players={players} />), ' & ')}
          </div>
          <div className="winner-score">
            {formatOverPar((winners[0].total_strokes ?? 0) - PAR * holes)} · {winners[0].total_strokes} Schläge
          </div>
        </section>
      )}

      <section className="card">
        <h2>{holes} Löcher gespielt</h2>
        {ranked.map((p: Participant, i) => {
          const over = (p.total_strokes ?? 0) - PAR * holes
          return (
            <div
              key={p.id}
              className={`result-block ${reveal ? 'reveal' : ''}`}
              style={reveal ? { animationDelay: `${300 + i * 140}ms` } : undefined}
            >
              <div className={`result-row ${p.place === 1 ? 'winner' : ''}`}>
                <span className="place">{p.place}.</span>
                <Avatar name={participantName(p, players)} url={players.get(p.player_id ?? '')?.avatar_url} look={players.get(p.player_id ?? '')} size={36} />
                <span className="grow">
                  <ParticipantName p={p} players={players} />
                </span>
                <span className="muted small">{p.total_strokes} Schläge</span>
                <span className="result-over">{formatOverPar(over)}</span>
              </div>
              {showLk && p.lk_before != null && p.lk_after != null && (
                <LkChange before={p.lk_before} after={p.lk_after} animate={reveal} delay={700 + i * 140} />
              )}
            </div>
          )
        })}
      </section>
      {coins && (
        <Link className="card coin-row" to="/shop">
          <span className="grow">{coins.counted ? 'Deine P2 Coins' : 'Tageslimit erreicht, keine P2 Coins'}</span>
          {coins.counted && <CoinAmount value={coins.coins} plus />}
          <span className="chev">›</span>
        </Link>
      )}
      {data.match.rated && !data.match.rating_applied && (
        <p className="muted small center-text">Die Ratings werden gerade berechnet.</p>
      )}
      {!data.match.rated && (
        <p className="muted small center-text">Freies Match: Die Ratings bleiben unverändert.</p>
      )}
      <button className="btn primary" onClick={share} disabled={!file}>
        {file ? 'Ergebnis teilen' : 'Bild wird erstellt …'}
      </button>
      {shareError && <p className="error">{shareError}</p>}
    </>
  )
}
