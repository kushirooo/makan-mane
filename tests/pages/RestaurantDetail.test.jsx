import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RestaurantDetail from '../../src/pages/RestaurantDetail.jsx'
import { getRestaurant } from '../../src/lib/queries.js'

// Keep the real helpers so the page can build image and map addresses, and stub only the
// call the page makes. No test here reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, getRestaurant: vi.fn() }
})

const NOW = new Date('2026-11-27T12:30:00+08:00') // Friday, 12:30 in Malaysia.

const HOURS = [
  { day: 1, opens: '11:00', closes: '15:00' },
  { day: 1, opens: '18:00', closes: '22:00' },
  { day: 5, opens: '11:00', closes: '15:00' },
  { day: 5, opens: '18:00', closes: '22:00' },
]

const REVIEWS = [
  { id: 3, username: 'Hafiz', rating: 4, body: null, created_at: '2026-11-22T09:15:00Z' },
  { id: 2, username: null, rating: 4, body: 'Port yang tenang.', created_at: '2026-11-21T05:30:00Z' },
  { id: 1, username: 'Aina', rating: 5, body: 'Sedap dan murah.', created_at: '2026-11-20T12:00:00Z' },
]

const STATS = {
  review_count: 3,
  rating_avg: 4.3,
  count_1: 0,
  count_2: 0,
  count_3: 0,
  count_4: 2,
  count_5: 1,
}

const NO_STATS = {
  review_count: 0,
  rating_avg: null,
  count_1: 0,
  count_2: 0,
  count_3: 0,
  count_4: 0,
  count_5: 0,
}

function restaurant(overrides = {}) {
  return {
    id: 1,
    name: 'Restoran Rafi',
    address: 'Jalan Contoh 1, Skudai, Johor',
    lat: 1.559,
    lng: 103.638,
    walking_minutes: 5,
    price_level: 1,
    halal_status: 'halal',
    is_vegetarian: true,
    is_vegan: false,
    cover_image_path: null,
    maps_url: null,
    social_links: {},
    last_verified: '2026-11-20',
    location: { id: 1, code: 'KDSE', name: 'Kolej Datin Seri Endon', location_group: 'kolej' },
    food_types: [{ id: 1, name: 'Nasi Campur' }, { id: 2, name: 'Ayam Gepuk' }],
    opening_hours: HOURS,
    menu_images: [],
    latest_reviews: [],
    stats: NO_STATS,
    ...overrides,
  }
}

function renderDetail({ path = '/restaurant/1', now = NOW, entries, injectNow = true } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={entries ?? [path]}>
        <Routes>
          <Route path="/restaurant/:id" element={injectNow ? <RestaurantDetail now={now} /> : <RestaurantDetail />} />
          <Route path="/restaurant/:id/reviews" element={<p>Reviews screen</p>} />
          <Route path="/saved" element={<p>Saved screen</p>} />
          <Route path="/" element={<p>Home screen</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function blockOrder(container) {
  return [...container.querySelectorAll('[data-block]')].map((node) => node.dataset.block)
}

function statusText(container) {
  return container.querySelector('.hours-table__status-text')
}

beforeEach(() => {
  window.localStorage.clear()
  window.history.replaceState(null, '')
  getRestaurant.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Restaurant detail content', () => {
  it('shows the blocks in order', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      menu_images: [{ id: 1, image_path: 'restaurants/1/menu-1.webp', sort_order: 1 }],
      latest_reviews: REVIEWS,
      stats: STATS,
      social_links: { instagram: 'https://instagram.com/sample', tiktok: 'https://tiktok.com/@sample' },
    }))

    const { container } = renderDetail()

    expect(await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })).toBeInTheDocument()
    expect(blockOrder(container)).toEqual([
      'hero',
      'identity',
      'logistics',
      'menu',
      'reviews',
      'socials',
      'verified',
    ])
  })

  it('renders the identity, logistics, reviews and last-checked text', async () => {
    getRestaurant.mockResolvedValue(restaurant({ latest_reviews: REVIEWS, stats: STATS }))

    renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.getByRole('img', { name: 'Rating 4.3' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '5 min walk' })).toBeInTheDocument()
    expect(screen.getByText('$ • < RM10')).toBeInTheDocument()
    expect(screen.getByText('Halal • Vegetarian')).toBeInTheDocument()
    expect(screen.getByText('Nasi Campur • Ayam Gepuk')).toBeInTheDocument()
    expect(screen.getByText('Kolej Datin Seri Endon')).toBeInTheDocument()
    expect(screen.getByText('Jalan Contoh 1, Skudai, Johor')).toBeInTheDocument()
    expect(screen.getByText('Aina')).toBeInTheDocument()
    expect(screen.getByText('Anonymous')).toBeInTheDocument()
    expect(screen.getByText('Hafiz')).toBeInTheDocument()
    expect(screen.getByText('Sedap dan murah.')).toBeInTheDocument()
    expect(screen.getByText('Info checked 20/11/2026')).toBeInTheDocument()

    const timestamps = screen.getAllByText('22/11/2026')
    expect(timestamps.length).toBeGreaterThan(0)
    expect(timestamps[0]).toHaveClass('detail-review__date')
    expect(screen.getByText('20/11/2026')).toBeInTheDocument()
  })

  it('shows New when there are no approved reviews and No reviews yet', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.getByRole('img', { name: 'New, no reviews yet' })).toBeInTheDocument()
    expect(screen.getByText('No reviews yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See more... reviews' })).toHaveAttribute('href', '/restaurant/1/reviews')
  })

  it('hides the last-checked line when last_verified is empty', async () => {
    getRestaurant.mockResolvedValue(restaurant({ last_verified: null }))

    const { container } = renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.queryByText(/Info checked/)).not.toBeInTheDocument()
    expect(container.querySelector('[data-block="verified"]')).not.toBeInTheDocument()
  })

  it('opens the reviews screen from the see-more link', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })
    fireEvent.click(screen.getByRole('link', { name: 'See more... reviews' }))

    expect(await screen.findByText('Reviews screen')).toBeInTheDocument()
  })

  it('hides the empty blocks', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      address: null,
      lat: null,
      lng: null,
      walking_minutes: null,
      price_level: null,
      halal_status: null,
      is_vegetarian: false,
      is_vegan: false,
      food_types: [],
      location: null,
      social_links: {},
      last_verified: null,
      opening_hours: [],
      menu_images: [],
      latest_reviews: [],
      stats: NO_STATS,
    }))

    const { container } = renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(blockOrder(container)).toEqual(['hero', 'identity', 'logistics', 'reviews'])
    expect(screen.queryByText('Menu')).not.toBeInTheDocument()
    expect(screen.queryByText('Socials')).not.toBeInTheDocument()
    expect(screen.queryByText(/Info checked/)).not.toBeInTheDocument()
    expect(screen.queryByText('Nasi Campur')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Google Maps' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Waze' })).not.toBeInTheDocument()
    expect(screen.getByText('Hours not available')).toBeInTheDocument()
    expect(screen.getByText('No reviews yet')).toBeInTheDocument()
  })
})

describe('Restaurant detail open status', () => {
  it('shows the open text and a green dot for a fixed clock', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    const { container } = renderDetail({ now: new Date('2026-11-27T12:30:00+08:00') })

    expect(await screen.findByText('Open until - 3:00 pm')).toBeInTheDocument()
    expect(container.querySelector('.hours-table__dot--open')).toBeInTheDocument()
  })

  it('shows when it opens later today', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    const { container } = renderDetail({ now: new Date('2026-11-27T16:00:00+08:00') })

    expect(await screen.findByText('Opens at 6:00 pm')).toBeInTheDocument()
    expect(container.querySelector('.hours-table__dot--closed')).toBeInTheDocument()
  })

  it('shows Closed with the maroon dot for the rest of the day', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      opening_hours: [{ day: 5, opens: '09:00', closes: '15:00' }],
    }))

    const { container } = renderDetail({ now: new Date('2026-11-27T16:00:00+08:00') })

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(statusText(container)).toHaveTextContent('Closed')
    expect(container.querySelector('.hours-table__dot--closed')).toBeInTheDocument()
  })

  it('shows Open 24 hours with the green dot', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      opening_hours: Array.from({ length: 7 }, (_, day) => ({ day, opens: '00:00', closes: '00:00' })),
    }))

    const { container } = renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(statusText(container)).toHaveTextContent('Open 24 hours')
    expect(container.querySelector('.hours-table__dot--open')).toBeInTheDocument()
  })

  it('counts an after-midnight slot as part of the day it started', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      opening_hours: [{ day: 5, opens: '18:00', closes: '02:00' }],
    }))

    const { container } = renderDetail({ now: new Date('2026-11-28T01:00:00+08:00') })

    expect(await screen.findByText('Open until - 2:00 am')).toBeInTheDocument()
    expect(container.querySelector('.hours-table__dot--open')).toBeInTheDocument()
  })

  it('refreshes the open status every 60 seconds when no clock is injected', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date('2026-11-27T12:30:00+08:00'))
    const clearIntervalSpy = vi.spyOn(globalThis, 'clearInterval')
    getRestaurant.mockResolvedValue(restaurant())

    const { container, unmount } = renderDetail({ injectNow: false })

    expect(await screen.findByText('Open until - 3:00 pm')).toBeInTheDocument()

    act(() => {
      vi.setSystemTime(new Date('2026-11-27T23:00:00+08:00'))
      vi.advanceTimersByTime(60_000)
    })

    expect(statusText(container)).toHaveTextContent('Closed')

    unmount()
    expect(clearIntervalSpy).toHaveBeenCalled()
    clearIntervalSpy.mockRestore()
  })

  it('shows Hours not available without a dot when there are no hours', async () => {
    getRestaurant.mockResolvedValue(restaurant({ opening_hours: [] }))

    const { container } = renderDetail()

    expect(await screen.findByText('Hours not available')).toBeInTheDocument()
    expect(container.querySelector('.hours-table__dot')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Operating Hours/ })).not.toBeInTheDocument()
  })

  it('toggles the hours table', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    const toggle = screen.getByRole('button', { name: /Operating Hours/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('rowheader', { name: 'Monday' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Friday' })).toBeInTheDocument()
  })
})

describe('Restaurant detail directions', () => {
  it('builds the Maps and Waze links from the coordinates', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    const maps = screen.getByRole('link', { name: 'Google Maps' })
    expect(maps).toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=1.559,103.638')
    expect(maps).toHaveAttribute('target', '_blank')
    expect(maps).toHaveAttribute('rel', 'noopener noreferrer')

    const waze = screen.getByRole('link', { name: 'Waze' })
    expect(waze).toHaveAttribute('href', 'https://waze.com/ul?ll=1.559,103.638&navigate=yes')
    expect(waze).toHaveAttribute('target', '_blank')
    expect(waze).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('uses maps_url when it is set', async () => {
    getRestaurant.mockResolvedValue(restaurant({ maps_url: 'https://maps.google.com/?q=Sample+Place+01' }))

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.getByRole('link', { name: 'Google Maps' }))
      .toHaveAttribute('href', 'https://maps.google.com/?q=Sample+Place+01')
  })

  it('ignores a non-http maps_url and falls back to the coordinates', async () => {
    getRestaurant.mockResolvedValue(restaurant({ maps_url: 'javascript:alert(1)' }))

    const { container } = renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.getByRole('link', { name: 'Google Maps' }))
      .toHaveAttribute('href', 'https://www.google.com/maps/search/?api=1&query=1.559,103.638')
    expect(container.innerHTML).not.toContain('javascript:')
  })

  it('hides the direction buttons without maps_url or coordinates', async () => {
    getRestaurant.mockResolvedValue(restaurant({ maps_url: null, lat: null, lng: null }))

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.queryByRole('link', { name: 'Google Maps' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Waze' })).not.toBeInTheDocument()
  })
})

describe('Restaurant detail saving', () => {
  it('saves and removes the place through the shared saved list', async () => {
    getRestaurant.mockResolvedValue(restaurant())

    const { container } = renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(save)

    expect(JSON.parse(window.localStorage.getItem('mane.saved'))).toEqual([1])
    const saved = screen.getByRole('button', { name: 'Remove from saved' })
    expect(saved).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('.detail-save__icon--filled')).toBeInTheDocument()

    fireEvent.click(saved)

    expect(JSON.parse(window.localStorage.getItem('mane.saved'))).toEqual([])
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('aria-pressed', 'false')
  })
})

describe('Restaurant detail menu', () => {
  it('opens the viewer from a thumbnail and closes it with Escape', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      menu_images: [
        { id: 1, image_path: 'restaurants/1/menu-1.webp', sort_order: 1 },
        { id: 2, image_path: 'restaurants/1/menu-2.webp', sort_order: 2 },
      ],
    }))

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    const thumbnail = screen.getByRole('button', { name: 'Open menu photo 1' })
    thumbnail.focus()
    fireEvent.click(thumbnail)

    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(thumbnail).toHaveFocus()
  })
})

describe('Restaurant detail socials', () => {
  it('shows only pills with a valid http(s) link', async () => {
    getRestaurant.mockResolvedValue(restaurant({
      social_links: {
        instagram: 'https://instagram.com/sample',
        threads: 'javascript:alert(1)',
        facebook: 'not a url',
        tiktok: 'http://tiktok.com/@sample',
      },
    }))

    const { container } = renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    expect(screen.getByRole('link', { name: 'Instagram' }))
      .toHaveAttribute('href', 'https://instagram.com/sample')
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('href', 'http://tiktok.com/@sample')
    expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('rel', 'noopener noreferrer')
    expect(screen.getByRole('link', { name: 'TikTok' })).toHaveAttribute('target', '_blank')
    expect(screen.queryByRole('link', { name: 'Threads' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Facebook' })).not.toBeInTheDocument()
    expect(container.innerHTML).not.toContain('javascript:')
  })
})

describe('Restaurant detail states', () => {
  it('shows the unavailable state for a missing place', async () => {
    getRestaurant.mockResolvedValue(null)

    renderDetail({ path: '/restaurant/99999' })

    expect(await screen.findByText("This place isn't available.")).toBeInTheDocument()
    expect(getRestaurant).toHaveBeenCalledWith(99999)

    fireEvent.click(screen.getByRole('link', { name: 'Go to Home' }))

    expect(await screen.findByText('Home screen')).toBeInTheDocument()
  })

  it('shows the unavailable state for a non-numeric id without a request', async () => {
    renderDetail({ path: '/restaurant/not-a-number' })

    expect(await screen.findByText("This place isn't available.")).toBeInTheDocument()
    expect(getRestaurant).not.toHaveBeenCalled()
  })

  it.each(['/restaurant/-1', '/restaurant/99999999999999999999'])(
    'shows the unavailable state for the unusable id %s without a request',
    async (path) => {
      renderDetail({ path })

      expect(await screen.findByText("This place isn't available.")).toBeInTheDocument()
      expect(getRestaurant).not.toHaveBeenCalled()
    },
  )

  it('shows skeleton blocks while loading', () => {
    getRestaurant.mockReturnValue(new Promise(() => {}))

    renderDetail()

    expect(screen.getByRole('status', { name: 'Loading restaurant' })).toBeInTheDocument()
  })

  it('shows an error and retries the request', async () => {
    getRestaurant
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(restaurant())

    renderDetail()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })).toBeInTheDocument()
    expect(getRestaurant).toHaveBeenCalledTimes(2)
  })
})

describe('Restaurant detail back button', () => {
  it('goes back in the history when there is an entry to return to', async () => {
    getRestaurant.mockResolvedValue(restaurant())
    window.history.replaceState({ idx: 1 }, '')

    renderDetail({ entries: ['/saved', '/restaurant/1'] })
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(await screen.findByText('Saved screen')).toBeInTheDocument()
  })

  it('falls back to Home when there is no history to return to', async () => {
    getRestaurant.mockResolvedValue(restaurant())
    window.history.replaceState({ idx: 0 }, '')

    renderDetail()
    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(await screen.findByText('Home screen')).toBeInTheDocument()
  })
})

describe('Restaurant detail review cards', () => {
  it('keeps the three latest reviews in the order they were returned', async () => {
    getRestaurant.mockResolvedValue(restaurant({ latest_reviews: REVIEWS, stats: STATS }))

    renderDetail()

    await screen.findByRole('heading', { level: 1, name: 'Restoran Rafi' })
    const list = screen.getByRole('list', { name: 'Latest reviews' })

    expect(within(list).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Hafiz'),
      expect.stringContaining('Anonymous'),
      expect.stringContaining('Aina'),
    ])
  })
})
