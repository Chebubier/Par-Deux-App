/** Logo: Gladiatorenhelm mit T-Visier und Golffahne */
export default function Logo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
      <linearGradient id="sa" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF"/><stop offset=".55" stopColor="#DCE2DE"/><stop offset="1" stopColor="#9FAAA4"/></linearGradient>
      <linearGradient id="ha" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFFFFF" stopOpacity=".0"/><stop offset=".35" stopColor="#FFFFFF" stopOpacity=".55"/><stop offset=".6" stopColor="#FFFFFF" stopOpacity="0"/></linearGradient>
      </defs>
      <line x1="100" y1="46" x2="100" y2="8" stroke="#F4F7F5" strokeWidth="6" strokeLinecap="round"/>
      <path d="M103 9 Q125 3 148 11 L148 37 Q125 30 103 36 Z" fill="#F2C14E"/>
      <path d="M62 180 L60 152 C52 132 50 114 52 98 C54 64 76 44 100 44 C124 44 146 64 148 98 C150 114 148 132 140 152 L138 180 L114 180 L108 166 L92 166 L86 180 Z" fill="url(#sa)"/>
      <path d="M68 60 C78 50 90 47 100 47 L100 90 C86 90 72 92 60 96 C60 80 62 68 68 60 Z" fill="url(#ha)"/>
      <path d="M58 100 L100 116 L142 100 L142 114 L108 128 L105 166 L95 166 L92 128 L58 114 Z" fill="#0B1410"/>
      <path d="M56 94 L100 110 L144 94" fill="none" stroke="#F2C14E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  )
}
