import '../styles/index.css'
import './Pills.css'

export default function WalkPill({ minutes, className = '' }) {
  if (minutes == null) return null

  return (
    <span className={`walk-pill ${className}`.trim()} role="img" aria-label={`${minutes} min walk`}>
      {minutes} min
    </span>
  )
}
