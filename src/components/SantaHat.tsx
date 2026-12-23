import { useId } from 'react'

/** Ab diesem Zeitpunkt (Ortszeit des Geräts) verschwinden die Mützen von selbst: 7. Januar 2027. */
const HATS_END = new Date(2027, 0, 7)

export const hatsActive = () => new Date() < HATS_END

/** Weihnachtsmütze über dem Profilbild. Die Maße beziehen sich auf ein Bild von 100 × 100. */
export default function SantaHat() {
  const id = useId().replace(/\W/g, '')
  const red = `hat-red-${id}`
  const fur = `hat-fur-${id}`
  return (
    <svg className="santa-hat" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0483f" />
          <stop offset="0.55" stopColor="#d3212c" />
          <stop offset="1" stopColor="#96101f" />
        </linearGradient>
        <linearGradient id={fur} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#cfdcdc" />
        </linearGradient>
      </defs>
      <g transform="rotate(-13 50 50)" fill="none" strokeLinecap="round">
        {/* Stoff mit Falte und Glanz */}
        <path
          d="M16 13C20 -14 36 -34 58 -33C80 -32 96 -16 101 6C93 -3 86 -7 79 -7C83 0 85 6 85 13C62 3 38 3 16 13Z"
          fill={`url(#${red})`}
        />
        <path d="M79 -7C75 -14 69 -18 61 -20" stroke="#7d0c19" strokeOpacity="0.55" strokeWidth="2.6" />
        <path d="M27 1C31 -12 40 -22 51 -25" stroke="#fff" strokeOpacity="0.28" strokeWidth="4" />
        {/* Schatten, Krempe, Bommel */}
        <path d="M14 18C37 7 64 7 87 18" stroke="#04100f" strokeOpacity="0.28" strokeWidth="17" />
        <path d="M14 14C37 3 64 3 87 14" stroke={`url(#${fur})`} strokeWidth="16" />
        <circle cx="101" cy="9" r="10.5" fill={`url(#${fur})`} />
      </g>
    </svg>
  )
}
