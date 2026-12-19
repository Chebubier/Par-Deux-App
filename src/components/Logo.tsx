export default function Logo({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <circle cx="256" cy="256" r="178" fill="none" stroke="#F2C14E" strokeWidth="10" />
      <line x1="226" y1="132" x2="226" y2="362" stroke="#F4F7F5" strokeWidth="14" strokeLinecap="round" />
      <path d="M232 136 L336 172 L232 208 Z" fill="#F2C14E" />
      <ellipse cx="256" cy="372" rx="70" ry="14" fill="#F2C14E" opacity="0.9" />
    </svg>
  )
}
