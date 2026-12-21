import { useEffect, useState } from 'react'
import { formatLk } from '../lib/supabase'
import { reducedMotion } from '../lib/motion'

/**
 * LK vorher → nachher. Kleinere LK ist besser, daher grün bei Verbesserung.
 * Mit animate zählt der neue Wert vom alten aus hoch bzw. runter (Ergebnis-Auftritt).
 */
export default function LkChange({
  before,
  after,
  animate = false,
  delay = 0,
}: {
  before: number
  after: number
  animate?: boolean
  delay?: number
}) {
  const shown = useCountUp(Number(before), Number(after), animate, delay)
  const diff = Number(after) - Number(before)
  const better = diff < 0
  const cls = Math.abs(diff) < 0.05 ? 'same' : better ? 'better' : 'worse'
  return (
    <div className={`lk-change ${cls}`}>
      <span>Rating {formatLk(before)}</span>
      <span className="arrow">→</span>
      <strong className={animate ? 'counting' : ''}>{formatLk(shown)}</strong>
      <span className="delta">
        {cls === 'same' ? '±0,0' : `${better ? '▲' : '▼'} ${formatLk(Math.abs(diff))}`}
      </span>
    </div>
  )
}

/** Kurze Anzeige nur der Veränderung, z. B. in Listen. */
export function LkDelta({ before, after }: { before: number; after: number }) {
  const diff = Number(after) - Number(before)
  if (Math.abs(diff) < 0.05) return <span className="lk-delta same"> ±0,0</span>
  return (
    <span className={`lk-delta ${diff < 0 ? 'better' : 'worse'}`}>
      {' '}
      {diff < 0 ? '▲' : '▼'} {formatLk(Math.abs(diff))}
    </span>
  )
}

/** Wert in ca. einer Sekunde von from nach to laufen lassen (sanft abbremsend). */
function useCountUp(from: number, to: number, animate: boolean, delay: number): number {
  const run = animate && !reducedMotion()
  const [value, setValue] = useState(run ? from : to)
  useEffect(() => {
    if (!run) {
      setValue(to)
      return
    }
    let frame = 0
    let start = 0
    const duration = 1000
    const tick = (t: number) => {
      if (!start) start = t
      const k = Math.min(1, (t - start) / duration)
      const eased = 1 - Math.pow(1 - k, 3)
      setValue(from + (to - from) * eased)
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    const timer = setTimeout(() => (frame = requestAnimationFrame(tick)), delay)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [from, to, run, delay])
  return value
}
