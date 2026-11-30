import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import Header from '../components/Header.jsx'
import RestaurantCard from '../components/RestaurantCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { useSaved } from '../hooks/useSaved.js'
import { getSavedRestaurants } from '../lib/queries.js'
import './Saved.css'

const LOADING_CARDS = 4

function Saved() {
  const { ids, remove } = useSaved()
  const [filter, setFilter] = useState('')

  // The key carries the ids, so removing an id the server no longer has asks for the rest.
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['saved', ids],
    queryFn: () => getSavedRestaurants(ids),
  })

  // A saved place that is hidden or deleted is dropped from storage without a message.
  const missingIds = data?.missingIds
  useEffect(() => {
    if (missingIds?.length) remove(missingIds)
  }, [missingIds, remove])

  const restaurants = data?.restaurants ?? []
  const needle = filter.trim().toLowerCase()
  const visible = needle
    ? restaurants.filter((restaurant) => restaurant.name.toLowerCase().includes(needle))
    : restaurants

  return (
    <div className="saved">
      <Header />

      <main className="saved__main">
        <h1 className="saved__title">Saved</h1>

        {ids.length === 0 ? (
          <div className="saved__empty">
            <EmptyState message="No saved places yet." />
            <Link className="button button--primary saved__home-link" to="/">
              Go to Home
            </Link>
          </div>
        ) : (
          <>
            <div className="saved__search">
              <SearchBar
                placeholder="Nak repeat mane?"
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              />
            </div>

            {isPending ? (
              <div className="saved__grid">
                {Array.from({ length: LOADING_CARDS }, (_, index) => (
                  <Skeleton variant="grid" label="Loading saved places" key={index} />
                ))}
              </div>
            ) : isError ? (
              <ErrorState
                className="saved__state"
                message="Something went wrong."
                onRetry={() => refetch()}
              />
            ) : visible.length === 0 ? (
              <EmptyState className="saved__state" message="No saved places match." />
            ) : (
              <ul className="saved__grid" aria-label="Saved places">
                {visible.map((restaurant) => (
                  <li className="saved__grid-item" key={restaurant.id}>
                    <RestaurantCard restaurant={restaurant} variant="grid" />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Saved
