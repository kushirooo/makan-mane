import { useNavigate } from 'react-router'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import Header from '../components/Header.jsx'
import RestaurantCard from '../components/RestaurantCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { useHome } from '../hooks/useHome.js'
import './Home.css'

const LOADING_ROWS = 3
const LOADING_CARDS = 3

function Home() {
  const navigate = useNavigate()
  const { data, isPending, isError, refetch } = useHome()

  // The query leaves out empty sections; the filter keeps the page honest if an empty one
  // ever arrives.
  const sections = (data ?? []).filter((section) => section.restaurants.length > 0)

  return (
    <div className="home">
      <Header />

      <main className="home__main">
        <h1 className="sr-only">MANE?</h1>

        <div className="home__search">
          <SearchBar placeholder="Ada idea tak?" onClick={() => navigate('/search')} />
        </div>

        {isPending ? (
          <div className="home__loading">
            {Array.from({ length: LOADING_ROWS }, (_, row) => (
              <div className="home__row" key={row}>
                {Array.from({ length: LOADING_CARDS }, (_, index) => (
                  <Skeleton key={index} label="Loading places" />
                ))}
              </div>
            ))}
          </div>
        ) : isError ? (
          <ErrorState
            className="home__state"
            message="Something went wrong."
            onRetry={() => refetch()}
          />
        ) : sections.length === 0 ? (
          <EmptyState className="home__state" message="No places to show yet." />
        ) : (
          <div className="home__sections">
            {sections.map((section) => (
              <section
                className="home__section"
                key={section.id}
                aria-labelledby={`home-section-${section.id}`}
              >
                <h2 className="home__section-title" id={`home-section-${section.id}`}>
                  {section.title}
                </h2>
                <ul className="home__row">
                  {section.restaurants.map((restaurant) => (
                    <li className="home__row-item" key={restaurant.id}>
                      <RestaurantCard restaurant={restaurant} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>

      <footer className="home__credit">
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
        >
          Place data © OpenStreetMap contributors
        </a>
      </footer>
    </div>
  )
}

export default Home
