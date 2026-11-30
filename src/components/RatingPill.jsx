import '../styles/index.css'
import { StarIcon } from './icons.jsx'
import './Pills.css'

export default function RatingPill({ rating, reviewCount = 0, className = '' }) {
  const rated = Number(reviewCount) > 0 && rating != null
  const value = rated ? Number(rating).toFixed(1) : 'New'

  return (
    <span
      className={`rating-pill ${className}`.trim()}
      role="img"
      aria-label={rated ? `Rating ${value}` : 'New, no reviews yet'}
    >
      {rated && <StarIcon />}
      <span className="rating-pill__text">{value}</span>
    </span>
  )
}
