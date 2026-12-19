/** Logo: Gladiatorenhelm mit T-Visier und Golffahne */
export default function Logo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
      <linearGradient id="sa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF"/><stop offset=".5" stopColor="#D5DBD7"/><stop offset="1" stopColor="#8F9A94"/></linearGradient>
      <linearGradient id="ca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7F8A84" stopOpacity=".0"/><stop offset="1" stopColor="#7F8A84" stopOpacity=".55"/></linearGradient>
      <linearGradient id="ha" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0"/><stop offset=".4" stopColor="#FFFFFF" stopOpacity=".7"/><stop offset=".7" stopColor="#FFFFFF" stopOpacity="0"/></linearGradient>
      </defs>
      <line x1="100" y1="42" x2="100" y2="8" stroke="#F4F7F5" strokeWidth="6" strokeLinecap="round"/>
      <path d="M103 9 Q125 3 148 11 L148 37 Q125 30 103 36 Z" fill="#C8F53C"/>
      <path d="M100 40 C130 40 150 60 151 94 L150 130 L160 176 L134 184 L112 172 L88 172 L66 184 L40 176 L50 130 L49 94 C50 60 70 40 100 40 Z" fill="url(#sa)"/>
      <path d="M50 130 L86 138 L88 172 L66 184 L40 176 Z" fill="url(#ca)"/>
      <path d="M150 130 L114 138 L112 172 L134 184 L160 176 Z" fill="url(#ca)"/>
      <path d="M66 56 C78 46 90 43 100 43 L100 84 C86 84 70 86 56 90 C56 74 60 64 66 56 Z" fill="url(#ha)"/>
      <path d="M53 96 L100 105 L147 96 L147 104 L139 116 L107 116 L106 170 L94 170 L93 116 L61 116 L53 104 Z" fill="#0B1410"/>
      <path d="M52 89 L100 98 L148 89" fill="none" stroke="#C8F53C" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
