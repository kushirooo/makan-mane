import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Saved from '../../src/pages/Saved.jsx'
import { getSavedRestaurants } from '../../src/lib/queries.js'

// Keep the real helpers so the cards can build image addresses, and stub only the call
// Saved makes. No test here reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, getSavedRestaurants: vi.fn() }
})

function card(id, name) {
  return {
    id,
    name,
    cover_image_path: null,
    price_level: 1,
    walking_minutes: 5,
    halal_status: 'halal',
    is_vegetarian: false,
    is_vegan: false,
    location_id: 1,
    location_group: 'kolej',
    rating_avg: 4.5,
    review_count: 4,
    food_type_ids: [1],
    primary_food_type: 'Nasi Campur',
    hours: [],
  }
}

function seedSaved(ids) {
  window.localStorage.setItem('mane.saved', JSON.stringify(ids))
}

function renderSaved() {
  const client = new QueryClient({
    // Match the app's freshness window, so data seeded into the next saved key is reused.
    defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/saved']}>
        <Routes>
          <Route path="/saved" element={<Saved />} />
          <Route path="/" element={<p>Home screen</p>} />
          <Route path="/restaurant/:id" element={<p>Restaurant detail</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function cardTitles() {
  return screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
}

beforeEach(() => {
  window.localStorage.clear()
  getSavedRestaurants.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Saved list', () => {
  it('shows the saved places in saved order, newest first', async () => {
    seedSaved([3, 1, 2])
    getSavedRestaurants.mockResolvedValue({
      restaurants: [card(3, 'Restoran Tiga'), card(1, 'Restoran Satu'), card(2, 'Restoran Dua')],
      missingIds: [],
    })

    renderSaved()

    await screen.findByText('Restoran Tiga')
    expect(cardTitles()).toEqual(['Restoran Tiga', 'Restoran Satu', 'Restoran Dua'])
    expect(getSavedRestaurants).toHaveBeenCalledWith([3, 1, 2])
  })

  it('filters by name, ignoring case and surrounding spaces', async () => {
    seedSaved([1, 2, 3])
    getSavedRestaurants.mockResolvedValue({
      restaurants: [card(1, 'Restoran Satu'), card(2, 'Kedai Dua'), card(3, 'Warung Tiga')],
      missingIds: [],
    })

    renderSaved()

    await screen.findByText('Restoran Satu')

    const search = screen.getByRole('searchbox', { name: 'Search restaurants' })
    fireEvent.change(search, { target: { value: '  dUa ' } })

    expect(cardTitles()).toEqual(['Kedai Dua'])

    fireEvent.change(search, { target: { value: 'not a saved place' } })

    expect(cardTitles()).toEqual([])
    expect(screen.getByText('No saved places match.')).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search restaurants' })).toBeInTheDocument()
  })

  it('filters literal punctuation and accented names', async () => {
    seedSaved([1, 2, 3])
    getSavedRestaurants.mockResolvedValue({
      restaurants: [card(1, 'Kedai (Dua)'), card(2, "Ali's Corner"), card(3, 'Café Satu')],
      missingIds: [],
    })

    renderSaved()

    await screen.findByText('Kedai (Dua)')

    const search = screen.getByRole('searchbox', { name: 'Search restaurants' })

    fireEvent.change(search, { target: { value: '(' } })
    expect(cardTitles()).toEqual(['Kedai (Dua)'])

    fireEvent.change(search, { target: { value: "'" } })
    expect(cardTitles()).toEqual(["Ali's Corner"])

    fireEvent.change(search, { target: { value: '*' } })
    expect(cardTitles()).toEqual([])
    expect(screen.getByText('No saved places match.')).toBeInTheDocument()

    fireEvent.change(search, { target: { value: '  CAFÉ ' } })
    expect(cardTitles()).toEqual(['Café Satu'])
  })

  it('updates when another tab changes the saved ids', async () => {
    seedSaved([1, 2])
    getSavedRestaurants.mockImplementation(async (savedIds) => ({
      restaurants: [card(1, 'Restoran Satu'), card(2, 'Kedai Dua')]
        .filter((restaurant) => savedIds.includes(restaurant.id)),
      missingIds: [],
    }))

    renderSaved()

    await screen.findByText('Restoran Satu')
    expect(screen.getByText('Kedai Dua')).toBeInTheDocument()

    act(() => {
      window.localStorage.setItem('mane.saved', JSON.stringify([2]))
      window.dispatchEvent(new StorageEvent('storage', { key: 'mane.saved', newValue: '[2]' }))
    })

    await waitFor(() => expect(cardTitles()).toEqual(['Kedai Dua']))
    expect(getSavedRestaurants).toHaveBeenLastCalledWith([2])
  })

  it('removes missing ids with one request and no skeleton flash', async () => {
    seedSaved([1, 999])
    getSavedRestaurants.mockImplementation(async (savedIds) => ({
      restaurants: [card(1, 'Restoran Satu')].filter((restaurant) => savedIds.includes(restaurant.id)),
      missingIds: savedIds.filter((id) => id === 999),
    }))

    renderSaved()

    expect(await screen.findByText('Restoran Satu')).toBeInTheDocument()

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem('mane.saved'))).toEqual([1])
    })

    expect(getSavedRestaurants).toHaveBeenCalledTimes(1)
    expect(screen.queryAllByRole('status', { name: 'Loading saved places' })).toHaveLength(0)
    expect(screen.getByText('Restoran Satu')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('Saved empty state', () => {
  it('treats an empty result as an empty list, not a filter miss', async () => {
    seedSaved([1])
    getSavedRestaurants.mockResolvedValue({ restaurants: [], missingIds: [] })

    renderSaved()

    expect(await screen.findByText('No saved places yet.')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByText('No saved places match.')).not.toBeInTheDocument()
  })

  it('clears the list when every saved id is missing, without a no-match flash', async () => {
    seedSaved([999])
    getSavedRestaurants.mockResolvedValue({ restaurants: [], missingIds: [999] })

    renderSaved()

    expect(await screen.findByText('No saved places yet.')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByText('No saved places match.')).not.toBeInTheDocument()

    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem('mane.saved'))).toEqual([])
    })
    expect(getSavedRestaurants).toHaveBeenCalledTimes(1)
  })

  it('hides the search bar, shows a message and links to Home', async () => {
    getSavedRestaurants.mockResolvedValue({ restaurants: [], missingIds: [] })

    renderSaved()

    expect(screen.getByRole('heading', { level: 1, name: 'Saved' })).toBeInTheDocument()
    expect(screen.getByText('No saved places yet.')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByPlaceholderText('Nak repeat mane?')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Go to Home' }))

    expect(await screen.findByText('Home screen')).toBeInTheDocument()
  })

  it('shows the empty state when localStorage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    getSavedRestaurants.mockResolvedValue({ restaurants: [], missingIds: [] })

    renderSaved()

    expect(screen.getByText('No saved places yet.')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })
})

describe('Saved loading and errors', () => {
  it('shows card skeletons while the saved places load', () => {
    seedSaved([1])
    getSavedRestaurants.mockReturnValue(new Promise(() => {}))

    renderSaved()

    expect(screen.getByRole('heading', { level: 1, name: 'Saved' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search restaurants' })).toBeInTheDocument()
    expect(screen.getAllByRole('status', { name: 'Loading saved places' }).length).toBeGreaterThan(0)
  })

  it('shows an error and retries the request', async () => {
    seedSaved([1])
    getSavedRestaurants
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ restaurants: [card(1, 'Restoran Satu')], missingIds: [] })

    renderSaved()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Restoran Satu')).toBeInTheDocument()
    expect(getSavedRestaurants).toHaveBeenCalledTimes(2)
  })
})
