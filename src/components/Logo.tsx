/** Logo: Gladiatorenhelm mit Golffahne als Kamm */
export default function Logo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <line x1="100" y1="50" x2="100" y2="8" stroke="#F4F7F5" strokeWidth="6" strokeLinecap="round"/>
      <path d="M103 9 Q125 3 148 11 L148 37 Q125 30 103 36 Z" fill="#F2C14E"/>
      <path fillRule="evenodd" fill="#F4F7F5" d="M56 178 L52 104 C52 66 74 48 100 48 C126 48 148 66 148 104 L144 178 L108 178 L108 122 L132 122 L134 104 L66 104 L68 122 L92 122 L92 178 Z"/>
      <path d="M100 48 C80 48 60 64 56 92" fill="none" stroke="#F2C14E" strokeWidth="5" strokeLinecap="round"/>
      <path d="M100 48 C120 48 140 64 144 92" fill="none" stroke="#F2C14E" strokeWidth="5" strokeLinecap="round"/>
    </svg>
  )
}
