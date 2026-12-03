import { useState } from 'react'
import { Link } from 'react-router'
import { cardStatusText, openStatus } from '../lib/hours.js'
import { imageUrl } from '../lib/queries.js'
import '../styles/index.css'
import { priceSigns } from './format.js'
import RatingPill from './RatingPill.jsx'
import WalkPill from './WalkPill.jsx'
import './RestaurantCard.css'

export default function RestaurantCard({
  restaurant,
  now = new Date(),
  variant = 'compact',
  headingLevel = 3,
  className = '',
}) {
  const [failedPath, setFailedPath] = useState(null)
  const src = imageUrl(restaurant.cover_image_path)
  const placeholder = !src || failedPath === restaurant.cover_image_path
  const Heading = `h${headingLevel}`

  const details = [restaurant.primary_food_type, priceSigns(restaurant.price_level)].filter(Boolean).join(' ')
  const status = cardStatusText(openStatus(restaurant.hours, now))

  return (
    <Link
      to={`/restaurant/${restaurant.id}`}
      className={`restaurant-card restaurant-card--${variant} ${className}`.trim()}
    >
      <div className="restaurant-card__photo">
        {placeholder ? (
          <div className="restaurant-card__placeholder" aria-hidden="true" />
        ) : (
          <img
            className="restaurant-card__image"
            src={src}
            alt=""
            onError={() => setFailedPath(restaurant.cover_image_path)}
          />
        )}

        <div className="restaurant-card__pills">
          <RatingPill rating={restaurant.rating_avg} reviewCount={restaurant.review_count} />
          <WalkPill minutes={restaurant.walking_minutes} />
        </div>
      </div>

      <div className="restaurant-card__body">
        <Heading className="restaurant-card__title">{restaurant.name}</Heading>
        {/* Always rendered: it keeps room for both lines, so cards match in height. */}
        <div className="restaurant-card__meta">
          {details && <span className="restaurant-card__meta-line">{details}</span>}
          {status && <span className="restaurant-card__meta-line">{status}</span>}
        </div>
      </div>
    </Link>
  )
}
