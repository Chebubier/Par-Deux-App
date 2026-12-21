import { useEffect, useRef, useState } from 'react'

/** Hat jemand in den Systemeinstellungen „Bewegung reduzieren“ eingeschaltet? */
export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(`pd-seen-${key}`)
  } catch {
    return 'x'
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(`pd-seen-${key}`, value)
  } catch {
    // privater Modus o. ä.: dann eben ohne Merken
  }
}

/**
 * true, wenn etwas auf diesem Gerät zum ersten Mal gezeigt wird (z. B. ein Ergebnis).
 * Wird danach im Browser gemerkt, damit die Animation nicht bei jedem Öffnen läuft.
 */
export function useFirstView(key: string): boolean {
  const [first] = useState(() => read(key) === null)
  useEffect(() => write(key, '1'), [key])
  return first
}

/**
 * Welche der übergebenen Schlüssel sind neu seit dem letzten Besuch? Merkt sich danach alle.
 * Beim allerersten Aufruf gilt nichts als neu, damit nicht alles auf einmal aufpoppt.
 * keys = null heißt: noch nicht geladen.
 */
export function useNewSince(key: string, keys: string[] | null): Set<string> {
  // Stand vom letzten Besuch einmal festhalten, bevor er überschrieben wird
  const baseline = useRef<string | null | undefined>(undefined)
  if (keys !== null && baseline.current === undefined) baseline.current = read(key)
  const joined = keys ? keys.join(',') : null
  useEffect(() => {
    if (joined !== null) write(key, joined)
  }, [key, joined])
  if (keys === null || baseline.current == null) return new Set()
  const old = new Set(baseline.current ? baseline.current.split(',') : [])
  return new Set(keys.filter((k) => !old.has(k)))
}
