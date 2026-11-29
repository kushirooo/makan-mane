import { useQuery } from '@tanstack/react-query'
import { searchRestaurants } from '../lib/queries.js'

function Home() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['restaurants'],
    queryFn: () => searchRestaurants(),
  })

  return (
    <main className="app">
      <header className="app__header">
        <h1 className="app__title">MANE?</h1>
        <p className="app__tagline">
          Where to eat near UTM, decided in seconds.
        </p>
      </header>

      {isPending ? (
        <p role="status">Loading places...</p>
      ) : isError ? (
        <section role="alert" className="app__state">
          <p>Something went wrong.</p>
          <button type="button" onClick={() => refetch()}>
            Retry
          </button>
        </section>
      ) : data.restaurants.length === 0 ? (
        <p className="app__state">No places to show yet.</p>
      ) : (
        <ul className="app__list" aria-label="Restaurants">
          {data.restaurants.map((restaurant) => (
            <li key={restaurant.id}>{restaurant.name}</li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default Home
