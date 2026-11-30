import '../styles/index.css'
import { formatDate } from './detailFormat.js'
import { StarIcon } from './icons.jsx'
import './ReviewCard.css'

/** One review on a cream card: name and stars on top, the text, the Malaysia date bottom right. */
export default function ReviewCard({ review }) {
  return (
    <article className="review-card">
      <div className="review-card__top">
        <span className="review-card__name">{review.username || 'Anonymous'}</span>
        <span className="review-card__stars" role="img" aria-label={`${review.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <StarIcon
              key={star}
              size={14}
              className={star > review.rating ? 'review-card__star review-card__star--empty' : 'review-card__star'}
            />
          ))}
        </span>
      </div>
      {review.body && <p className="review-card__body">{review.body}</p>}
      <div className="review-card__footer">
        <time className="review-card__date" dateTime={review.created_at}>
          {formatDate(review.created_at)}
        </time>
      </div>
    </article>
  )
}
