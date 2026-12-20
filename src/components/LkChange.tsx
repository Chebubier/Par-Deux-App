import { formatLk } from '../lib/supabase'

/** LK vorher → nachher. Kleinere LK ist besser, daher grün bei Verbesserung. */
export default function LkChange({ before, after }: { before: number; after: number }) {
  const diff = Number(after) - Number(before)
  const better = diff < 0
  const cls = Math.abs(diff) < 0.05 ? 'same' : better ? 'better' : 'worse'
  return (
    <div className={`lk-change ${cls}`}>
      <span>Rating {formatLk(before)}</span>
      <span className="arrow">→</span>
      <strong>{formatLk(after)}</strong>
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
