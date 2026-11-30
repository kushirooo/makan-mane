import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import '../components/Button.css'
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
  const queryClient = useQueryClient()

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['saved', ids],
    queryFn: () => getSavedRestaurants(ids),
  })

  // A saved place that is hidden or deleted is dropped from storage without a message.
  const missingIds = data?.missingIds
  useEffect(() => {
    if (!missingIds?.length) return
    const remainingIds = ids.filter((id) => !missingIds.includes(id))
    // The server already returned every place that still exists, so give the next key that
    // result before dropping the stale ids. Otherwise the key change would show a skeleton
    // and ask the server for the same places again.
    queryClient.setQueryData(['saved', remainingIds], {
      restaurants: data.restaurants,
      missingIds: [],
    })
    remove(missingIds)
  }, [data, ids, missingIds, queryClient, remove])

  const restaurants = data?.restaurants ?? []
  const needle = filter.trim().toLowerCase()
  const visible = needle
    ? restaurants.filter((restaurant) => restaurant.name.toLowerCase().includes(needle))
    : restaurants
  // An empty result is an empty saved list, not a filter miss: there is nothing to search.
  const isEmpty = ids.length === 0 || (!isPending && !isError && restaurants.length === 0)

  const emptyState = (
    <div className="saved__empty">
      <EmptyState message="No saved places yet." />
      <Link className="button button--primary saved__home-link" to="/">
        Go to Home
      </Link>
    </div>
  )

  return (
    <div className="saved">
      <Header />

      <main className="saved__main">
        <h1 className="saved__title">Saved</h1>

        {isEmpty ? emptyState : (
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
                    <RestaurantCard restaurant={restaurant} variant="grid" headingLevel={2} />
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
