import '../styles/index.css'
import './Skeleton.css'

export default function Skeleton({ variant = 'compact', label = 'Loading' }) {
  return (
    <div className={`skeleton skeleton--${variant}`} role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="skeleton__photo" aria-hidden="true" />
      <div className="skeleton__line" aria-hidden="true" />
      <div className="skeleton__line skeleton__line--short" aria-hidden="true" />
    </div>
  )
}
