import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import RestaurantCard from '../../src/components/RestaurantCard.jsx'

vi.mock('../../src/lib/queries.js', () => ({
  imageUrl: (path) => (path ? `https://images.test/${path}` : null),
}))

const FRIDAY_NOON = new Date('2026-11-27T11:00:00+08:00')

const card = {
  id: 7,
  name: 'Restoran Rafi',
  cover_image_path: 'restaurants/7/cover.webp',
  price_level: 2,
  walking_minutes: 5,
  halal_status: 'halal',
  is_vegetarian: true,
  is_vegan: false,
  location_id: 1,
  location_group: 'kolej',
  rating_avg: 4.5,
  review_count: 12,
  food_type_ids: [1],
  primary_food_type: 'Nasi Campur',
  hours: [{ day: 5, opens: '11:00', closes: '15:00' }],
}

function renderCard(overrides = {}, { variant = 'compact', now = FRIDAY_NOON } = {}) {
  return render(
    <MemoryRouter>
      <RestaurantCard restaurant={{ ...card, ...overrides }} variant={variant} now={now} />
    </MemoryRouter>,
  )
}

function metaLines(container) {
  return [...container.querySelectorAll('.restaurant-card__meta-line')].map((line) => line.textContent)
}

describe('RestaurantCard', () => {
  it('links to the restaurant and shows the compact card content', () => {
    const { container } = renderCard()

    const link = screen.getByRole('link', { name: /Restoran Rafi/ })
    expect(link).toHaveClass('restaurant-card', 'restaurant-card--compact')
    expect(link).toHaveAttribute('href', '/restaurant/7')
    expect(screen.getByText('4.5')).toBeInTheDocument()
    expect(screen.getByText('5 min')).toBeInTheDocument()
    expect(metaLines(container)).toEqual(['Nasi Campur $$', 'Open • Closes 3 PM'])

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', 'https://images.test/restaurants/7/cover.webp')
    expect(image).toHaveAttribute('alt', '')
  })

  it('puts the food type and price on a line above the status', () => {
    const { container } = renderCard()

    const lines = container.querySelectorAll('.restaurant-card__meta-line')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toHaveTextContent('Nasi Campur $$')
    expect(lines[0]).not.toHaveTextContent('Open')
    expect(lines[1]).toHaveTextContent('Open • Closes 3 PM')
  })

  it('fills its cell in the grid variant', () => {
    const { container } = renderCard({}, { variant: 'grid' })

    expect(screen.getByRole('link', { name: /Restoran Rafi/ })).toHaveClass('restaurant-card--grid')
    expect(metaLines(container)).toEqual(['Nasi Campur $$', 'Open • Closes 3 PM'])
  })

  it('shows New when there are no approved reviews', () => {
    renderCard({ rating_avg: null, review_count: 0 })

    expect(screen.getByText('New')).toBeInTheDocument()
  })

  it('handles missing optional card fields', () => {
    const { container } = renderCard({
      hours: null,
      rating_avg: undefined,
      review_count: undefined,
      walking_minutes: null,
    })

    expect(metaLines(container)).toEqual(['Nasi Campur $$'])
    expect(screen.getByText('New')).toBeInTheDocument()
    expect(container.querySelector('.walk-pill')).not.toBeInTheDocument()
  })

  it('hides the walking pill when walking minutes are null', () => {
    const { container } = renderCard({ walking_minutes: null })

    expect(container.querySelector('.walk-pill')).not.toBeInTheDocument()
  })

  it('shows a flat tinted placeholder when there is no cover image', () => {
    const { container } = renderCard({ cover_image_path: null })

    expect(container.querySelector('.restaurant-card__placeholder')).toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()
  })

  it('falls back to the placeholder when the image fails to load', () => {
    const { container } = renderCard()

    fireEvent.error(container.querySelector('img'))

    expect(container.querySelector('.restaurant-card__placeholder')).toBeInTheDocument()
    expect(container.querySelector('img')).not.toBeInTheDocument()
  })

  it('shows an image again when the cover path changes after a load error', () => {
    const { container, rerender } = render(
      <MemoryRouter>
        <RestaurantCard restaurant={card} now={FRIDAY_NOON} />
      </MemoryRouter>,
    )

    fireEvent.error(container.querySelector('img'))
    expect(container.querySelector('.restaurant-card__placeholder')).toBeInTheDocument()

    rerender(
      <MemoryRouter>
        <RestaurantCard
          restaurant={{ ...card, cover_image_path: 'restaurants/7/new-cover.webp' }}
          now={FRIDAY_NOON}
        />
      </MemoryRouter>,
    )

    expect(container.querySelector('.restaurant-card__placeholder')).not.toBeInTheDocument()
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      'https://images.test/restaurants/7/new-cover.webp',
    )
  })

  it('shows the closed and opens-later status text on the second line', () => {
    const { container } = renderCard({ hours: [{ day: 5, opens: '18:00', closes: '22:00' }] })

    expect(metaLines(container)).toEqual(['Nasi Campur $$', 'Closed • Opens 6 PM'])
  })

  it('shows Closed when there are no more slots today', () => {
    const late = new Date('2026-11-27T23:00:00+08:00')
    const { container } = renderCard({ hours: [{ day: 5, opens: '11:00', closes: '15:00' }] }, { now: late })

    expect(metaLines(container)).toEqual(['Nasi Campur $$', 'Closed'])
  })

  it('hides the open status when hours are not available', () => {
    const { container } = renderCard({ hours: [] })

    expect(metaLines(container)).toEqual(['Nasi Campur $$'])
    expect(container.querySelector('.restaurant-card__meta')).not.toHaveTextContent('Open')
    expect(container.querySelector('.restaurant-card__meta')).not.toHaveTextContent('Closed')
  })

  it('keeps an empty metadata block when there is no text, so the card keeps its height', () => {
    const { container } = renderCard({ primary_food_type: null, price_level: null, hours: [] })

    const meta = container.querySelector('.restaurant-card__meta')
    expect(meta).toBeInTheDocument()
    expect(meta).toBeEmptyDOMElement()
  })
})
