import { useCallback, useMemo } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '../components/Button.jsx'
import '../components/Button.css'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import { StarIcon } from '../components/icons.jsx'
import ReviewCard from '../components/ReviewCard.jsx'
import { getRestaurant, getReviews, getReviewStats } from '../lib/queries.js'
import '../styles/index.css'
import './Reviews.css'

const BARS = [5, 4, 3, 2, 1]
const LOADING_CARDS = 3

/** Pages can overlap when reviews arrive between requests, so keep the first copy of each id. */
function uniqueReviews(pages = []) {
  const seen = new Set()
  const reviews = []
  for (const page of pages) {
    for (const review of page.reviews) {
      if (seen.has(review.id)) continue
      seen.add(review.id)
      reviews.push(review)
    }
  }
  return reviews
}

function BackIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 5 8 12l7 7" />
    </svg>
  )
}

function Summary({ stats }) {
  const total = stats.review_count
  const average = Number(stats.rating_avg)
  const rounded = Math.round(average)
  return (
    <section className="reviews-summary" aria-label="Rating summary">
      <div className="reviews-summary__score">
        <span className="reviews-summary__average">{average.toFixed(1)}</span>
        <span className="reviews-summary__stars" role="img" aria-label={`${average.toFixed(1)} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <StarIcon
              key={star}
              size={16}
              className={star > rounded ? 'reviews-summary__star reviews-summary__star--empty' : 'reviews-summary__star'}
            />
          ))}
        </span>
        <span className="reviews-summary__count">{total === 1 ? '1 review' : `${total} reviews`}</span>
      </div>

      <ul className="reviews-bars" aria-label="Rating breakdown">
        {BARS.map((star) => {
          const count = stats[`count_${star}`] ?? 0
          const percent = Math.round((count / total) * 100)
          return (
            <li className="reviews-bar" key={star}>
              <span className="reviews-bar__label">{star === 1 ? '1 star' : `${star} stars`}</span>
              <span className="reviews-bar__track" aria-hidden="true">
                <span className="reviews-bar__fill" style={{ width: `${percent}%` }} />
              </span>
              <span className="reviews-bar__percent">{`${percent}%`}</span>
              <span className="reviews-bar__count">{`(${count})`}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Loading() {
  return (
    <div className="reviews-loading">
      {Array.from({ length: LOADING_CARDS }, (_, index) => (
        <div className="reviews-skeleton" role="status" aria-label="Loading reviews" key={index}>
          <span className="sr-only">Loading reviews</span>
          <div className="reviews-skeleton__line reviews-skeleton__line--short" aria-hidden="true" />
          <div className="reviews-skeleton__line" aria-hidden="true" />
          <div className="reviews-skeleton__line reviews-skeleton__line--medium" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}

function Unavailable() {
  return (
    <main className="reviews-state">
      <h1 className="reviews-state__title">This place isn&apos;t available.</h1>
      <Link className="reviews-state__link" to="/">Go to Home</Link>
    </main>
  )
}

/** All approved reviews of one place: the breakdown, then the feed, 20 at a time. */
export default function Reviews() {
  const { id } = useParams()
  const navigate = useNavigate()

  const numericId = useMemo(() => {
    if (typeof id !== 'string' || !/^\d+$/.test(id)) return null
    const value = Number(id)
    return Number.isSafeInteger(value) ? value : null
  }, [id])
  const enabled = numericId !== null

  // The place check shares its cache entry with the detail screen. It is what tells a
  // missing place from one that simply has no reviews.
  const place = useQuery({
    queryKey: ['restaurant', numericId],
    queryFn: () => getRestaurant(numericId),
    enabled,
  })
  const stats = useQuery({
    queryKey: ['reviewStats', numericId],
    queryFn: () => getReviewStats(numericId),
    enabled,
  })
  const feed = useInfiniteQuery({
    queryKey: ['reviews', numericId],
    queryFn: ({ pageParam }) => getReviews(numericId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled,
  })

  const goBack = useCallback(() => {
    const index = window.history.state?.idx
    if (typeof index === 'number' && index > 0) navigate(-1)
    else navigate(`/restaurant/${numericId}`, { replace: true })
  }, [navigate, numericId])

  if (!enabled || (place.isSuccess && !place.data)) return <Unavailable />

  const reviews = uniqueReviews(feed.data?.pages)
  const pending = place.isPending || stats.isPending || feed.isPending
  const failed = place.isError || stats.isError || (feed.isError && !feed.data)
  const laterPageFailed = feed.isError && Boolean(feed.data)

  function retryAll() {
    if (place.isError) place.refetch()
    if (stats.isError) stats.refetch()
    if (feed.isError && !feed.data) feed.refetch()
  }

  let body
  if (failed) {
    body = <ErrorState className="reviews__state" message="Something went wrong." onRetry={retryAll} />
  } else if (pending) {
    body = <Loading />
  } else {
    body = (
      <>
        {stats.data.review_count > 0 && <Summary stats={stats.data} />}

        {reviews.length === 0 ? (
          <EmptyState className="reviews__state" message="No reviews yet. Be the first." />
        ) : (
          <ul className="reviews__feed" aria-label="Reviews">
            {reviews.map((review) => (
              <li className="reviews__item" key={review.id}>
                <ReviewCard review={review} />
              </li>
            ))}
          </ul>
        )}

        {laterPageFailed && (
          feed.isFetchingNextPage ? (
            <p className="reviews__retrying" role="status">Loading...</p>
          ) : (
            <ErrorState
              className="reviews__state"
              message="Something went wrong."
              onRetry={() => feed.fetchNextPage()}
            />
          )
        )}

        {feed.hasNextPage && !laterPageFailed && (
          <div className="reviews__more">
            <Button variant="secondary" onClick={() => feed.fetchNextPage()} disabled={feed.isFetchingNextPage}>
              {feed.isFetchingNextPage ? 'Loading...' : 'Load more'}
            </Button>
          </div>
        )}
      </>
    )
  }

  return (
    <div className="reviews">
      <header className="reviews__header">
        <button type="button" className="reviews__back" onClick={goBack} aria-label="Back">
          <span className="reviews__back-box">
            <BackIcon />
          </span>
        </button>
        <h1 className="reviews__title">Reviews</h1>
      </header>

      <main className="reviews__main">{body}</main>

      <footer className="reviews__bar">
        <Link className="button button--primary reviews__add" to={`/restaurant/${numericId}/reviews/new`}>
          Add a Review
        </Link>
      </footer>
    </div>
  )
}
