import { formatLk } from '../lib/supabase'

/** Rating-Zahl im Logo-Wappen (gleiche Form, Neigung und Rahmen wie im Logo) */
export default function RatingShield({ lk }: { lk: number }) {
  return (
    <span className="rating-shield">
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <g transform="translate(100 105) skewX(-12) translate(-100 -105)">
          <path
            d="M30 24 H170 V92 C170 142 136 170 100 186 C64 170 30 142 30 92 Z"
            fill="none"
            stroke="#C8F53C"
            strokeWidth="8"
            strokeLinejoin="round"
          />
        </g>
      </svg>
      <span className="rating-shield-value">{formatLk(lk)}</span>
    </span>
  )
}
