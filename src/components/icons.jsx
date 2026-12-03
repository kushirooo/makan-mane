const base = {
  'aria-hidden': 'true',
  focusable: 'false',
}

export function SearchIcon({ size = 18, className = '' }) {
  return (
    <svg {...base} className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  )
}

export function HomeIcon({ size = 24, className = '' }) {
  return (
    <svg {...base} className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 10.8 9-7.2 9 7.2" />
      <path d="M5.2 9.6V21h13.6V9.6" />
      <path d="M10 21v-6h4v6" />
    </svg>
  )
}

export function HeartIcon({ size = 24, className = '' }) {
  return (
    <svg {...base} className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.8 5.6a5.1 5.1 0 0 0-7.2 0L12 7.2l-1.6-1.6a5.1 5.1 0 1 0-7.2 7.2L12 21l8.8-8.2a5.1 5.1 0 0 0 0-7.2Z" />
    </svg>
  )
}

export function DiceIcon({ size = 35, className = '' }) {
  return (
    <svg {...base} className={className} width={size} height={size} viewBox="0 0 24 24" fill="none">
      <rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="8" cy="8" r="1.5" fill="currentColor" />
      <circle cx="16" cy="8" r="1.5" fill="currentColor" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <circle cx="8" cy="16" r="1.5" fill="currentColor" />
      <circle cx="16" cy="16" r="1.5" fill="currentColor" />
    </svg>
  )
}

export function StarIcon({ size = 20, className = '' }) {
  return (
    <svg {...base} className={className} width={size} height={size} viewBox="0 0 24 24">
      <path
        d="M12 3.6l2.6 5.27 5.82.85-4.21 4.1.99 5.79L12 16.87l-5.2 2.74.99-5.79-4.21-4.1 5.82-.85L12 3.6z"
        fill="var(--yellow)"
        stroke="var(--maroon)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  )
}
