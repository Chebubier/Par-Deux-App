import { createClient } from '@supabase/supabase-js'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '../config'

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)

export type Profile = {
  id: string
  display_name: string
  requested_name: string
  name_conflict: boolean
  status: 'pending' | 'approved' | 'deactivated'
  role: 'player' | 'admin'
  lk: number
  best_lk: number
  matches_played: number
  wins: number
  avatar_url: string | null
  created_at: string
  /** Fehlt, solange Migration 013 nicht ausgeführt ist. */
  privacy_accepted_at?: string | null
  /** Getragene Artikel aus dem Shop. Fehlen, solange Migration 016 nicht ausgeführt ist. */
  worn_hat?: string | null
  worn_frame?: string | null
}

/** Ruft die Edge Function "users" auf und liefert eine verständliche Fehlermeldung. */
export async function callUsersFunction(body: Record<string, unknown>): Promise<void> {
  const { data, error } = await supabase.functions.invoke('users', { body })
  if (error) {
    let message = 'Verbindung zum Server fehlgeschlagen.'
    try {
      const ctx = (error as { context?: Response }).context
      const json = ctx ? await ctx.json() : null
      if (json?.error) message = json.error
      // Alte Version der Edge Function kennt neue Aktionen noch nicht
      if (message === 'Unbekannte Aktion') {
        message = 'Die Edge Function „users“ ist noch nicht auf dem neuesten Stand. Bitte im Supabase-Dashboard neu deployen.'
      }
    } catch {
      /* Standardmeldung behalten */
    }
    throw new Error(message)
  }
  if (data?.error) throw new Error(data.error)
}

export function formatLk(lk: number): string {
  return Number(lk).toFixed(1).replace('.', ',')
}

/**
 * Pro ist, wessen bestes Rating einmal mit „0,“ begann. Bleibt also erhalten, auch wenn das Rating
 * wieder steigt. Gerundet wie angezeigt: 0,96 erscheint als 1,0 und zählt nicht.
 */
export function isPro(bestLk?: number | null): boolean {
  return bestLk != null && Number(Number(bestLk).toFixed(1)) < 1
}
