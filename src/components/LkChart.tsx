import { useState } from 'react'
import { formatLk } from '../lib/supabase'
import type { HistoryEntry } from '../lib/stats'

const W = 320
const H = 150
const PAD = { top: 12, right: 12, bottom: 20, left: 34 }

/**
 * LK-Verlauf als Linie. Kleinere LK ist besser, deshalb liegt sie oben.
 * Antippen eines Punktes zeigt Datum, Platz und LK.
 */
export default function LkChart({ history }: { history: HistoryEntry[] }) {
  const points = [
    { lk: Number(history[0].lk_before), label: 'Start', entry: null as HistoryEntry | null },
    ...history.map((h) => ({
      lk: Number(h.lk_after),
      label: new Date(h.finished_at).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }),
      entry: h,
    })),
  ]
  const [active, setActive] = useState(points.length - 1)

  const lks = points.map((p) => p.lk)
  const lo = Math.max(0, Math.floor(Math.min(...lks) - 0.5))
  const hi = Math.min(20, Math.ceil(Math.max(...lks) + 0.5))
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW)
  const y = (lk: number) => PAD.top + ((lk - lo) / (hi - lo || 1)) * plotH
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.lk).toFixed(1)}`).join(' ')
  const bottom = PAD.top + plotH
  const area = `${path} L${x(points.length - 1).toFixed(1)},${bottom} L${x(0).toFixed(1)},${bottom} Z`
  const ticks = [lo, (lo + hi) / 2, hi]
  const a = points[active]

  return (
    <div className="lk-chart">
      <div className="lk-chart-info">
        <strong>Rating {formatLk(a.lk)}</strong>
        <span className="muted small">
          {a.entry
            ? `${a.label} · ${a.entry.place}. von ${a.entry.players} · ${a.entry.holes} Löcher`
            : 'vor dem ersten Match'}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Rating-Verlauf">
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text className="axis" x={PAD.left - 6} y={y(t) + 4} textAnchor="end">
              {formatLk(t)}
            </text>
          </g>
        ))}
        <text className="axis" x={PAD.left} y={H - 4}>
          {points[0].label}
        </text>
        {points.length > 1 && (
          <text className="axis" x={W - PAD.right} y={H - 4} textAnchor="end">
            {points[points.length - 1].label}
          </text>
        )}
        <defs>
          <linearGradient id="lk-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="fill-top" />
            <stop offset="1" className="fill-bottom" />
          </linearGradient>
        </defs>
        {points.length > 1 && <path className="area" d={area} />}
        <path className="line" d={path} />
        {points.map((p, i) => (
          <g key={i} onClick={() => setActive(i)} className="hit">
            <rect x={x(i) - 12} y={PAD.top - 6} width={24} height={plotH + 12} fill="transparent" />
            {i === active && <line className="cross" x1={x(i)} x2={x(i)} y1={PAD.top} y2={PAD.top + plotH} />}
            <circle className={i === active ? 'dot active' : 'dot'} cx={x(i)} cy={y(p.lk)} r={i === active ? 5 : 3.5} />
          </g>
        ))}
      </svg>
    </div>
  )
}
