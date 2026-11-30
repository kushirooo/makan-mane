import { useState } from 'react'
import Button from '../components/Button.jsx'
import Chip from '../components/Chip.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import Header from '../components/Header.jsx'
import NavBar from '../components/NavBar.jsx'
import RestaurantCard from '../components/RestaurantCard.jsx'
import RatingPill from '../components/RatingPill.jsx'
import SearchBar from '../components/SearchBar.jsx'
import Skeleton from '../components/Skeleton.jsx'
import WalkPill from '../components/WalkPill.jsx'
import { dietaryText, priceLabel } from '../components/format.js'
import '../styles/index.css'
import '../styles/dev.css'

const DEMO_NOW = new Date('2026-11-27T11:00:00+08:00')

const cards = {
  rafi: {
    id: 1,
    name: 'Restoran Rafi',
    cover_image_path: 'restaurants/1/cover.webp',
    price_level: 1,
    walking_minutes: 5,
    halal_status: 'halal',
    is_vegetarian: false,
    is_vegan: false,
    location_id: 1,
    location_group: 'kolej',
    rating_avg: 4.5,
    review_count: 12,
    food_type_ids: [1],
    primary_food_type: 'Nasi Campur',
    hours: [{ day: 5, opens: '11:00', closes: '15:00' }],
  },
  hijau: {
    id: 2,
    name: 'Kedai Hijau',
    cover_image_path: null,
    price_level: 2,
    walking_minutes: null,
    halal_status: 'halal',
    is_vegetarian: true,
    is_vegan: true,
    location_id: 2,
    location_group: 'fakulti',
    rating_avg: null,
    review_count: 0,
    food_type_ids: [2],
    primary_food_type: null,
    hours: [],
  },
  tomyam: {
    id: 3,
    name: 'Tomyam Pak Ali',
    cover_image_path: 'restaurants/3/cover.webp',
    price_level: 3,
    walking_minutes: 12,
    halal_status: 'non_halal',
    is_vegetarian: false,
    is_vegan: false,
    location_id: 3,
    location_group: 'luar',
    rating_avg: 4.2,
    review_count: 34,
    food_type_ids: [3],
    primary_food_type: 'Tomyam',
    hours: [{ day: 5, opens: '18:00', closes: '23:00' }],
  },
  kakAni: {
    id: 4,
    name: 'Nasi Campur Kak Ani',
    cover_image_path: 'restaurants/4/cover.webp',
    price_level: 2,
    walking_minutes: 3,
    halal_status: 'halal',
    is_vegetarian: false,
    is_vegan: false,
    location_id: 1,
    location_group: 'kolej',
    rating_avg: 4.8,
    review_count: 9,
    food_type_ids: [1],
    primary_food_type: 'Nasi Campur',
    hours: [{ day: 5, opens: '07:00', closes: '21:00' }],
  },
  western: {
    id: 5,
    name: 'Western Corner',
    cover_image_path: null,
    price_level: 4,
    walking_minutes: 8,
    halal_status: 'non_halal',
    is_vegetarian: false,
    is_vegan: false,
    location_id: 2,
    location_group: 'fakulti',
    rating_avg: null,
    review_count: 0,
    food_type_ids: [4],
    primary_food_type: 'Western',
    hours: [],
  },
}

export default function DevComponents() {
  const [selectedFood, setSelectedFood] = useState('nasi')
  const [query, setQuery] = useState('')
  const [fortuneTaps, setFortuneTaps] = useState(0)
  const [retries, setRetries] = useState(0)

  return (
    <div className="dev-page">
      <Header />

      <main className="dev-page__main">
        <div className="dev-page__intro">
          <h1 className="dev-page__title">Components</h1>
          <p className="dev-page__note">Every component and state at the 393 px design width.</p>
        </div>

        <section className="dev-page__section" aria-labelledby="nav-heading">
          <h2 id="nav-heading" className="dev-page__heading">Navigation</h2>
          <p className="dev-page__note">
            The bar floats above the bottom safe area. Its active tab follows the current route.
            Fortune taps: {fortuneTaps}.
          </p>
        </section>

        <section className="dev-page__section" aria-labelledby="cards-heading">
          <h2 id="cards-heading" className="dev-page__heading">Restaurant cards</h2>
          <div className="dev-page__cards">
            <RestaurantCard restaurant={cards.rafi} now={DEMO_NOW} />
            <RestaurantCard restaurant={cards.hijau} now={DEMO_NOW} />
            <RestaurantCard restaurant={cards.tomyam} now={DEMO_NOW} />
          </div>
          <div className="dev-page__grid">
            <RestaurantCard restaurant={cards.kakAni} now={DEMO_NOW} variant="grid" />
            <RestaurantCard restaurant={cards.western} now={DEMO_NOW} variant="grid" />
          </div>
        </section>

        <section className="dev-page__section" aria-labelledby="search-heading">
          <h2 id="search-heading" className="dev-page__heading">Search bars</h2>
          <SearchBar onClick={() => {}} />
          <SearchBar
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            ariaLabel="Search restaurants"
          />
          <SearchBar
            value=""
            onChange={() => {}}
            variant="white"
            placeholder="Nak repeat mane?"
            ariaLabel="Search saved places"
          />
          <p className="dev-page__note">A focused bar uses the same white surface as the white variant.</p>
        </section>

        <section className="dev-page__section" aria-labelledby="chips-heading">
          <h2 id="chips-heading" className="dev-page__heading">Chips</h2>
          <div className="dev-page__row">
            <Chip selected={selectedFood === 'nasi'} onClick={() => setSelectedFood('nasi')}>
              Nasi Campur
            </Chip>
            <Chip selected={selectedFood === 'tomyam'} onClick={() => setSelectedFood('tomyam')}>
              Tomyam
            </Chip>
            <Chip selected={selectedFood === 'western'} onClick={() => setSelectedFood('western')}>
              Western
            </Chip>
          </div>
        </section>

        <section className="dev-page__section" aria-labelledby="buttons-heading">
          <h2 id="buttons-heading" className="dev-page__heading">Buttons</h2>
          <div className="dev-page__row">
            <Button>Search →</Button>
            <Button variant="secondary">Reset</Button>
            <Button className="button--pressed">Pressed</Button>
          </div>
          <p className="dev-page__note">The third button shows the pressed offset without holding it down.</p>
        </section>

        <section className="dev-page__section" aria-labelledby="pills-heading">
          <h2 id="pills-heading" className="dev-page__heading">Pills</h2>
          <div className="dev-page__row">
            <RatingPill rating={4.5} reviewCount={12} />
            <RatingPill rating={null} reviewCount={0} />
            <WalkPill minutes={5} />
          </div>
          <p className="dev-page__note">Walking time with no value renders nothing.</p>
        </section>

        <section className="dev-page__section" aria-labelledby="text-heading">
          <h2 id="text-heading" className="dev-page__heading">Card text</h2>
          <div className="dev-page__stack">
            <p className="dev-page__sample">{priceLabel(1)}</p>
            <p className="dev-page__sample">{priceLabel(2)}</p>
            <p className="dev-page__sample">{priceLabel(3)}</p>
            <p className="dev-page__sample">{priceLabel(4)}</p>
            <p className="dev-page__sample">{dietaryText(cards.rafi)}</p>
            <p className="dev-page__sample">{dietaryText({ halal_status: 'non_halal', is_vegan: true })}</p>
          </div>
        </section>

        <section className="dev-page__section" aria-labelledby="states-heading">
          <h2 id="states-heading" className="dev-page__heading">Loading and messages</h2>
          <div className="dev-page__cards">
            <Skeleton />
          </div>
          <div className="dev-page__grid">
            <Skeleton variant="grid" label="Loading saved places" />
            <Skeleton variant="grid" label="Loading saved places" />
          </div>
          <EmptyState message="No places to show yet." />
          <ErrorState message="Something went wrong." onRetry={() => setRetries((count) => count + 1)} />
          <p className="dev-page__note">Retry taps: {retries}.</p>
        </section>
      </main>

      <NavBar onFortune={() => setFortuneTaps((count) => count + 1)} />
    </div>
  )
}
