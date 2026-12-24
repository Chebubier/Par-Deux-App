import { supabase } from './supabase'
import cap1 from '../assets/shop/cap1.webp'
import cap2 from '../assets/shop/cap2.webp'
import cap3 from '../assets/shop/cap3.webp'
import beanie1 from '../assets/shop/beanie1.webp'
import beanie2 from '../assets/shop/beanie2.webp'
import beanie3 from '../assets/shop/beanie3.webp'
import visor1 from '../assets/shop/visor1.webp'
import visor2 from '../assets/shop/visor2.webp'
import visor3 from '../assets/shop/visor3.webp'
import holz from '../assets/shop/holz.webp'
import golfball from '../assets/shop/golfball.webp'
import fairway from '../assets/shop/fairway.webp'

export type ItemKind = 'hat' | 'frame'
export type Item = { id: string; kind: ItemKind; name: string; image: string }

/** Namen und Bilder der Artikel. Die Preise stehen in der Datenbank (shop_items, Migration 019). */
export const ITEMS: Item[] = [
  { id: 'cap1', kind: 'hat', name: 'Cap Teal', image: cap1 },
  { id: 'cap2', kind: 'hat', name: 'Cap Schwarz', image: cap2 },
  { id: 'cap3', kind: 'hat', name: 'Cap Weiß', image: cap3 },
  { id: 'beanie1', kind: 'hat', name: 'Beanie Teal', image: beanie1 },
  { id: 'beanie2', kind: 'hat', name: 'Beanie Orange', image: beanie2 },
  { id: 'beanie3', kind: 'hat', name: 'Beanie Grau', image: beanie3 },
  { id: 'visor1', kind: 'hat', name: 'Visor Weiß', image: visor1 },
  { id: 'visor2', kind: 'hat', name: 'Visor Blau', image: visor2 },
  { id: 'visor3', kind: 'hat', name: 'Visor Pink', image: visor3 },
  { id: 'holz', kind: 'frame', name: 'Holz', image: holz },
  { id: 'golfball', kind: 'frame', name: 'Golfball', image: golfball },
  { id: 'fairway', kind: 'frame', name: 'Fairway', image: fairway },
]

const byId = new Map(ITEMS.map((i) => [i.id, i]))

/** Bild zu einem getragenen Artikel, null bei nichts oder unbekannten Artikeln. */
export function itemImage(id: string | null | undefined): string | null {
  return (id && byId.get(id)?.image) || null
}

export type Wallet = {
  balance: number
  earned: number
  spent: number
  matches_today: number
  owned: string[]
}

/** So viele gewertete Matches pro Tag bringen Coins (Migration 016). */
export const COIN_MATCHES_PER_DAY = 5

/** Eigener Kontostand. Ohne Migration 016 einfach null. */
export async function loadWallet(): Promise<Wallet | null> {
  const { data, error } = await supabase.rpc('my_wallet')
  if (error || !data) return null
  return (data as Wallet[])[0] ?? null
}

export type MatchCoins = { counted: boolean; coins: number }

/** Eigene Coins aus einem Match. null ohne Migration 016 oder wenn man nicht mitgespielt hat. */
export async function loadMatchCoins(matchId: string): Promise<MatchCoins | null> {
  const { data, error } = await supabase.rpc('my_match_coins', { p_match: matchId })
  if (error || !data) return null
  return (data as MatchCoins[])[0] ?? null
}

/** Preise aller Artikel, die es gerade zu kaufen gibt. */
export async function loadPrices(): Promise<Map<string, number>> {
  const { data } = await supabase.from('shop_items').select('id, price')
  return new Map(((data ?? []) as { id: string; price: number }[]).map((i) => [i.id, i.price]))
}
