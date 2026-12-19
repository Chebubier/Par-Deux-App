export default function Logo({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <circle cx="256" cy="256" r="178" fill="none" stroke="#C9A44C" strokeWidth="10" />
      <line x1="226" y1="132" x2="226" y2="362" stroke="#F5F1E6" strokeWidth="14" strokeLinecap="round" />
      <path d="M232 136 L336 172 L232 208 Z" fill="#C9A44C" />
      <ellipse cx="256" cy="372" rx="70" ry="14" fill="#C9A44C" opacity="0.9" />
    </svg>
  )
}
