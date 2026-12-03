import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router'
import Button from '../components/Button.jsx'
import Chip from '../components/Chip.jsx'
import ErrorState from '../components/ErrorState.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { priceLabel } from '../components/format.js'
import { buildSearchParams, parseSearchParams } from '../hooks/useSearch.js'
import { getFilterOptions } from '../lib/queries.js'
import './Search.css'

const INITIAL_CHIPS = 6
const PRICE_LEVELS = [1, 2, 3, 4]
const LOCATION_GROUPS = [
  { key: 'kolej', title: 'College' },
  { key: 'fakulti', title: 'Faculty' },
  { key: 'arked', title: 'Arked' },
  { key: 'luar', title: 'Out of Campus' },
]

function BackArrow() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="22"
      height="22"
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

function ChipList({ chips, selected, onToggle }) {
  const [expanded, setExpanded] = useState(false)

  if (chips.length === 0) return null

  const hasMore = chips.length > INITIAL_CHIPS
  const visible = expanded ? chips : chips.slice(0, INITIAL_CHIPS)

  return (
    <>
      <div className="search__chips">
        {visible.map((chip) => (
          <Chip
            key={chip.id}
            selected={selected.includes(chip.id)}
            onClick={() => onToggle(chip.id)}
          >
            {chip.label}
          </Chip>
        ))}
      </div>
      {hasMore && !expanded && (
        <button type="button" className="search__more" onClick={() => setExpanded(true)}>
          see more...
        </button>
      )}
    </>
  )
}

function Search() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [initial] = useState(() => parseSearchParams(searchParams))
  const [text, setText] = useState(initial.text)
  const [foodTypeIds, setFoodTypeIds] = useState(initial.foodTypeIds)
  const [locationIds, setLocationIds] = useState(initial.locationIds)
  const [priceLevels, setPriceLevels] = useState(initial.priceLevels)

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['filter-options'],
    queryFn: getFilterOptions,
  })

  const foodTypes = data?.foodTypes ?? []
  const locations = data?.locations ?? []

  // Chips in one group build one list of ids; the query combines groups with AND.
  const toggle = (setIds) => (id) => {
    setIds((current) => (current.includes(id)
      ? current.filter((value) => value !== id)
      : [...current, id].sort((a, b) => a - b)))
  }

  function goToResults() {
    const query = buildSearchParams({ text, foodTypeIds, locationIds, priceLevels })
    // Keep the filled form in this history entry, so Back from the results restores it.
    navigate(query ? `/search?${query}` : '/search', { replace: true })
    navigate(query ? `/results?${query}` : '/results')
  }

  function handleSubmit(event) {
    event.preventDefault()
    goToResults()
  }

  function goBack() {
    // A replaced entry keeps idx 0, so count the browser history entries rather than
    // looking at the location key. A deep link has no entry behind it, so it opens Home.
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/', { replace: true })
  }

  function reset() {
    setText('')
    setFoodTypeIds([])
    setLocationIds([])
    setPriceLevels([])
  }

  return (
    <div className="search">
      <header className="search__header">
        <h1 className="sr-only">Search and Filter</h1>
      </header>

      <main className="search__body">
        <form
          className="search__form"
          role="search"
          aria-label="Search and filter"
          onSubmit={handleSubmit}
        >
          <div className="search__bar">
            <div className="search__field">
              <button
                type="button"
                className="search__back"
                onClick={goBack}
                aria-label="Back"
              >
                <BackArrow />
              </button>
              <SearchBar
                className="search__input"
                variant="white"
                placeholder="Ada idea ke?"
                ariaLabel="Search restaurants"
                value={text}
                onChange={(event) => setText(event.target.value)}
                enterKeyHint="search"
              />
            </div>
          </div>

          <div className="search__main">
            {isPending ? (
              <div className="search__loading" role="status" aria-label="Loading filters">
                {Array.from({ length: 3 }, (_, group) => (
                  <div className="search__loading-group" key={group} aria-hidden="true">
                    <div className="search__loading-title" />
                    <div className="search__loading-chips">
                      {Array.from({ length: 4 }, (_, chip) => (
                        <div className="search__loading-chip" key={chip} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <ErrorState
                className="search__state"
                message="Something went wrong."
                onRetry={() => refetch()}
              />
            ) : (
              <>
                <section className="search__group" aria-labelledby="search-group-food-types">
                  <h2 className="search__group-title" id="search-group-food-types">Food Types</h2>
                  <ChipList
                    chips={foodTypes.map(({ id, name }) => ({ id, label: name }))}
                    selected={foodTypeIds}
                    onToggle={toggle(setFoodTypeIds)}
                  />
                </section>

                <section className="search__group" aria-labelledby="search-group-location">
                  <h2 className="search__group-title" id="search-group-location">Location</h2>
                  {LOCATION_GROUPS.map((group) => {
                    const chips = locations
                      .filter((item) => item.location_group === group.key)
                      .map(({ id, code }) => ({ id, label: code }))
                    if (chips.length === 0) return null
                    return (
                      <section
                        className="search__subgroup"
                        aria-labelledby={`search-group-location-${group.key}`}
                        key={group.key}
                      >
                        <h3
                          className="search__subgroup-title"
                          id={`search-group-location-${group.key}`}
                        >
                          {group.title}
                        </h3>
                        <ChipList
                          chips={chips}
                          selected={locationIds}
                          onToggle={toggle(setLocationIds)}
                        />
                      </section>
                    )
                  })}
                </section>

                <section className="search__group" aria-labelledby="search-group-price">
                  <h2 className="search__group-title" id="search-group-price">Price</h2>
                  <ChipList
                    chips={PRICE_LEVELS.map((level) => ({ id: level, label: priceLabel(level) }))}
                    selected={priceLevels}
                    onToggle={toggle(setPriceLevels)}
                  />
                </section>
              </>
            )}
          </div>

          <div className="search__actions">
            <Button variant="secondary" className="search__reset" onClick={reset}>
              Reset
            </Button>
            <Button type="submit" className="search__submit">
              Search <span aria-hidden="true">→</span>
            </Button>
          </div>
        </form>
      </main>
    </div>
  )
}

export default Search
