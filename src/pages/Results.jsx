import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import RestaurantCard from '../components/RestaurantCard.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { parseSearchParams, useSearchResults } from '../hooks/useSearch.js'
import './Results.css'

const LOADING_CARDS = 6

/** Pages can overlap when rows move between requests, so keep the first copy of each id. */
function uniqueRestaurants(pages = []) {
  const seen = new Set()
  const restaurants = []
  for (const page of pages) {
    for (const restaurant of page.restaurants) {
      if (seen.has(restaurant.id)) continue
      seen.add(restaurant.id)
      restaurants.push(restaurant)
    }
  }
  return restaurants
}

function BackArrow() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 12H4" />
      <path d="m10 18-6-6 6-6" />
    </svg>
  )
}

function Results() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const filters = parseSearchParams(searchParams)

  const {
    data,
    isPending,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSearchResults(filters)

  const restaurants = uniqueRestaurants(data?.pages)

  // A replaced entry keeps idx 0, so count the browser history entries rather than
  // looking at the location key. A deep link opens the filter screen instead.
  function goBack() {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/search', { replace: true })
  }

  return (
    <div className="results">
      <header className="results__header">
        <button type="button" className="results__back" onClick={goBack} aria-label="Back">
          <span className="results__back-box">
            <BackArrow />
          </span>
        </button>
        <h1 className="results__title">
          <Link className="results__query" to={`/search${location.search}`}>
            {filters.text || 'All places'}
          </Link>
        </h1>
      </header>

      <main className="results__main">
        {isPending ? (
          <div className="results__grid">
            {Array.from({ length: LOADING_CARDS }, (_, index) => (
              <Skeleton variant="grid" label="Loading results" key={index} />
            ))}
          </div>
        ) : isError && restaurants.length === 0 ? (
          <ErrorState
            className="results__state"
            message="Something went wrong."
            onRetry={() => refetch()}
          />
        ) : restaurants.length === 0 ? (
          <EmptyState className="results__state" message="No places match." />
        ) : (
          <>
            <ul className="results__grid" aria-label="Results">
              {restaurants.map((restaurant) => (
                <li className="results__grid-item" key={restaurant.id}>
                  <RestaurantCard restaurant={restaurant} variant="grid" headingLevel={2} />
                </li>
              ))}
            </ul>

            {isError && (
              isFetchingNextPage ? (
                <p className="results__retrying" role="status">Loading...</p>
              ) : (
                <ErrorState
                  className="results__state"
                  message="Something went wrong."
                  onRetry={() => fetchNextPage()}
                />
              )
            )}

            {hasNextPage && !isError && (
              <div className="results__more">
                <Button onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                  {isFetchingNextPage ? 'Loading...' : 'Load more'}
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Results
