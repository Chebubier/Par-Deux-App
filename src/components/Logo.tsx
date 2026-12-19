/** Logo: Gladiatorenhelm mit Golffahne als Kamm */
export default function Logo({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <line x1="100" y1="50" x2="100" y2="8" stroke="#F4F7F5" strokeWidth="6" strokeLinecap="round"/>
      <path d="M103 9 Q125 3 148 11 L148 37 Q125 30 103 36 Z" fill="#F2C14E"/>
      <path fill="#F4F7F5" d="M56 180 L50 106 C50 66 74 48 100 48 C126 48 150 66 150 106 L144 180 L112 180 L106 150 L94 150 L88 180 Z"/>
      <path d="M100 54 C80 54 64 66 58 86" fill="none" stroke="#D9E0DB" strokeWidth="3" strokeLinecap="round"/>
      <path d="M100 52 L100 92" stroke="#B8C2BC" strokeWidth="3" strokeLinecap="round"/>
      <path d="M58 99 L97 117 L97 127 L61 111 Z" fill="#0B1410"/>
      <path d="M142 99 L103 117 L103 127 L139 111 Z" fill="#0B1410"/>
      <path d="M95 127 L105 127 L107 150 L93 150 Z" fill="#0B1410"/>
      <path d="M54 92 L100 110 L146 92" fill="none" stroke="#F2C14E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M68 124 C74 142 78 160 80 178" fill="none" stroke="#B8C2BC" strokeWidth="3" strokeLinecap="round"/>
      <path d="M132 124 C126 142 122 160 120 178" fill="none" stroke="#B8C2BC" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="61" cy="136" r="3" fill="#8A968F"/><circle cx="62" cy="152" r="3" fill="#8A968F"/><circle cx="63" cy="168" r="3" fill="#8A968F"/>
      <circle cx="139" cy="136" r="3" fill="#8A968F"/><circle cx="138" cy="152" r="3" fill="#8A968F"/><circle cx="137" cy="168" r="3" fill="#8A968F"/>
    </svg>
  )
}
