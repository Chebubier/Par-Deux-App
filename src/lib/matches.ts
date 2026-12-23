import { supabase, type Profile } from './supabase'

export type MatchStatus = 'inviting' | 'running' | 'finished' | 'aborted'

export type Match = {
  id: string
  created_by: string | null
  rated: boolean
  /** Vor dem Match festgelegte Lochanzahl (leer bei Matches vor Migration 018) */
  hole_count?: number | null
  status: MatchStatus
  rating_applied: boolean
  created_at: string
  started_at: string | null
  finished_at: string | null
  /** Letzte Änderung an Löchern oder Schlägen (fehlt vor Migration 014) */
  last_activity_at?: string
  /** Wegen Inaktivität automatisch abgebrochen (fehlt vor Migration 014) */
  auto_aborted?: boolean
}

export type Participant = {
  id: string
  match_id: string
  player_id: string | null
  guest_name: string | null
  invite_status: 'invited' | 'accepted' | 'declined' | 'expired'
  turn_order: number | null
  total_strokes: number | null
  place: number | null
  lk_before: number | null
  lk_after: number | null
  /** Rating eines gelöschten Spielers, mit dem er in diesem Match weiter zählt */
  frozen_lk: number | null
}

export type Hole = { id: string; match_id: string; number: number; chosen_by: string | null }
export type Score = { hole_id: string; participant_id: string; strokes: number }

export const PAR = 2
/** Grenzen für die Lochanzahl, geprüft in create_match (Migration 018) */
export const MIN_HOLES = 6
export const MAX_HOLES = 36
export const DEFAULT_HOLES = 9
/** Nach so vielen Minuten ohne Eintrag bricht die Datenbank das Match ab (Migration 014) */
export const INACTIVITY_MINUTES = 20

export type MatchData = {
  match: Match
  participants: Participant[]
  holes: Hole[]
  scores: Score[]
}

/** Alle Daten eines Matches laden. */
export async function loadMatch(id: string): Promise<MatchData> {
  const [m, p, h, s] = await Promise.all([
    supabase.from('matches').select('*').eq('id', id).single(),
    supabase.from('match_participants').select('*').eq('match_id', id),
    supabase.from('holes').select('*').eq('match_id', id).order('number'),
    supabase.from('scores').select('hole_id, participant_id, strokes').eq('match_id', id),
  ])
  if (m.error || !m.data) throw new Error('Match nicht gefunden oder kein Zugriff.')
  return {
    match: m.data as Match,
    participants: (p.data ?? []) as Participant[],
    holes: (h.data ?? []) as Hole[],
    scores: (s.data ?? []) as Score[],
  }
}

/** Freigegebene Spieler (für Namen und Auswahl). */
export async function loadPlayers(): Promise<Profile[]> {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('status', 'approved')
    .order('display_name')
  return (data ?? []) as Profile[]
}

export function participantName(p: Participant, players: Map<string, Profile>): string {
  if (p.guest_name) return p.frozen_lk != null ? p.guest_name : `${p.guest_name} (Gast)`
  return players.get(p.player_id ?? '')?.display_name ?? 'Unbekannt'
}

/** RPC aufrufen und Fehlermeldung der Datenbank als verständlichen Fehler werfen. */
export async function rpc<T = void>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) {
    const offline = typeof navigator !== 'undefined' && !navigator.onLine
    throw new Error(offline ? 'Keine Internetverbindung.' : error.message)
  }
  return data as T
}

// ---------------------------------------------------------------------------
// Offline-Puffer für Schläge: Eingaben werden sofort lokal gespeichert und
// im Hintergrund an den Server geschickt, bis es klappt.
// ---------------------------------------------------------------------------

const QUEUE_KEY = 'pd-pending-scores'
type Pending = Record<string, number> // key: holeId|participantId

function readQueue(): Pending {
  try {
    return JSON.parse(localStorage.getItem(QUEUE_KEY) ?? '{}') as Pending
  } catch {
    return {}
  }
}

function writeQueue(q: Pending) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q))
}

export function pendingScores(): Pending {
  return readQueue()
}

export function queueScore(holeId: string, participantId: string, strokes: number) {
  const q = readQueue()
  q[`${holeId}|${participantId}`] = strokes
  writeQueue(q)
}

let flushing: Promise<number> | null = null
let again = false

async function sendQueue(): Promise<boolean> {
  // true = alles gesendet, false = Netzproblem (Rest bleibt gepuffert)
  const q = readQueue()
  for (const [key, strokes] of Object.entries(q)) {
    const [holeId, participantId] = key.split('|')
    const { error } = await supabase.rpc('set_score', {
      p_hole: holeId,
      p_participant: participantId,
      p_strokes: strokes,
    })
    if (!error) {
      const current = readQueue()
      // Nur entfernen, wenn sich der Wert inzwischen nicht geändert hat
      if (current[key] === strokes) {
        delete current[key]
        writeQueue(current)
      }
    } else if (navigator.onLine && !/fetch|network/i.test(error.message)) {
      // Server lehnt ab (z. B. Match beendet oder Loch gelöscht): verwerfen
      const current = readQueue()
      delete current[key]
      writeQueue(current)
    } else {
      return false
    }
  }
  return true
}

/**
 * Sendet alle gepufferten Schläge. Läuft schon ein Versand, wird danach automatisch
 * noch einmal gesendet, damit schnelle Klicks nicht liegen bleiben.
 * Gibt die Zahl der noch offenen Eingaben zurück.
 */
export function flushScores(): Promise<number> {
  if (flushing) {
    again = true
    return flushing
  }
  flushing = (async () => {
    try {
      do {
        again = false
        if (!(await sendQueue())) break
      } while (again || Object.keys(readQueue()).length > 0)
    } finally {
      flushing = null
    }
    return Object.keys(readQueue()).length
  })()
  return flushing
}

export function overPar(strokes: number, holes: number): number {
  return strokes - PAR * holes
}

export function formatOverPar(n: number): string {
  if (n === 0) return 'E'
  return n > 0 ? `+${n}` : `${n}`
}
