import { supabase, type Profile } from './supabase'

/** Sortierung: bessere (kleinere) LK zuerst, bei Gleichstand mehr Matches zuerst. */
export function rankPlayers(players: Profile[]): Profile[] {
  return [...players].sort((a, b) => Number(a.lk) - Number(b.lk) || b.matches_played - a.matches_played)
}

export type HistoryEntry = {
  match_id: string
  finished_at: string
  place: number
  players: number
  holes: number
  lk_before: number
  lk_after: number
}

export type HeadToHead = { opponent: string; matches: number; wins: number; losses: number; ties: number }

export async function loadHistory(playerId: string): Promise<HistoryEntry[]> {
  const { data, error } = await supabase.rpc('player_history', { p_id: playerId })
  if (error) throw new Error('Verlauf konnte nicht geladen werden.')
  return (data ?? []) as HistoryEntry[]
}

export async function loadHeadToHead(playerId: string): Promise<HeadToHead[]> {
  const { data, error } = await supabase.rpc('head_to_head', { p_id: playerId })
  if (error) throw new Error('Head-to-Head konnte nicht geladen werden.')
  return (data ?? []) as HeadToHead[]
}

export type Extras = {
  aces: number
  longest_streak: number
  current_streak: number
  underdog_wins: number
  first_ace_at: string | null
  tenth_match_at: string | null
  first_underdog_at: string | null
}

/** Asse, Siegesserien und Zeitpunkte für Abzeichen. Ohne Migration 010 einfach null. */
export async function loadExtras(playerId: string): Promise<Extras | null> {
  const { data, error } = await supabase.rpc('player_extras', { p_id: playerId })
  if (error || !data) return null
  return ((data as Extras[])[0] ?? null) as Extras | null
}

export type BadgeDates = {
  hattrick_at: string | null
  ace_king_at: string | null
  marathon_at: string | null
  regular_at: string | null
  architect_at: string | null
  comeback_at: string | null
}

/** Zeitpunkte der weiteren Abzeichen. Ohne Migration 012 einfach null. */
export async function loadBadgeDates(playerId: string): Promise<BadgeDates | null> {
  const { data, error } = await supabase.rpc('player_badges', { p_id: playerId })
  if (error || !data) return null
  return ((data as BadgeDates[])[0] ?? null) as BadgeDates | null
}

/** Bild quadratisch zuschneiden und auf 256 px als JPEG verkleinern. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Bild konnte nicht verarbeitet werden.')
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    256,
    256,
  )
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Bild konnte nicht verarbeitet werden.')
  return blob
}

export async function uploadAvatar(userId: string, file: File): Promise<void> {
  const blob = await compress(file)
  const path = `${userId}.jpg`
  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' })
  if (error) throw new Error('Hochladen fehlgeschlagen.')
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  // Zeitstempel anhängen, damit das neue Bild nicht aus dem Cache kommt
  const { error: rpcError } = await supabase.rpc('set_my_avatar', { p_url: `${data.publicUrl}?v=${Date.now()}` })
  if (rpcError) throw new Error('Profilbild konnte nicht gespeichert werden.')
}

export async function removeAvatar(userId: string): Promise<void> {
  await supabase.storage.from('avatars').remove([`${userId}.jpg`])
  const { error } = await supabase.rpc('set_my_avatar', { p_url: null })
  if (error) throw new Error('Profilbild konnte nicht entfernt werden.')
}
