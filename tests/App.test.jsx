import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.jsx'
import {
  addReview,
  getFilterOptions,
  getHome,
  getRestaurant,
  getReviews,
  getReviewStats,
  searchRestaurants,
} from '../src/lib/queries.js'

// jsdom has no canvas, so the fortune animation is replaced by an empty stub.
vi.mock('lottie-react', () => ({ Lottie: () => null }))

// Keep the real query module so the cards and the search bar work, and stub only the
// requests these routes make. These tests never reach the network.
vi.mock('../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getHome: vi.fn(),
    getFilterOptions: vi.fn(),
    getRestaurant: vi.fn(),
    getReviews: vi.fn(),
    getReviewStats: vi.fn(),
    addReview: vi.fn(),
    searchRestaurants: vi.fn(),
  }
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

const sections = [
  { id: 1, title: 'Nak Dekat² Jer', restaurants: [card(1, 'Restoran Satu')] },
  { id: 2, title: 'Dalam Jelah', restaurants: [card(2, 'Restoran Dua')] },
]

function renderApp(path = '/') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  getHome.mockReset()
  getFilterOptions.mockReset()
  getRestaurant.mockReset()
  getReviews.mockReset()
  getReviewStats.mockReset()
  addReview.mockReset()
  searchRestaurants.mockReset()
  // The route tests that only check the tab bar never need these to settle.
  getFilterOptions.mockReturnValue(new Promise(() => {}))
  getRestaurant.mockReturnValue(new Promise(() => {}))
  getReviews.mockReturnValue(new Promise(() => {}))
  getReviewStats.mockReturnValue(new Promise(() => {}))
  searchRestaurants.mockReturnValue(new Promise(() => {}))
})

describe('home route', () => {
  it('shows the home header, search bar and sections from the query', async () => {
    getHome.mockResolvedValue(sections)

    renderApp('/')

    expect(screen.getByRole('img', { name: 'MANE?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ada idea tak\?/ })).toBeInTheDocument()

    const headings = await screen.findAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Nak Dekat² Jer',
      'Dalam Jelah',
    ])
    expect(screen.getByText('Restoran Satu')).toBeInTheDocument()
    expect(getHome).toHaveBeenCalledTimes(1)
  })

  it('shows card skeletons while the query is pending', () => {
    getHome.mockReturnValue(new Promise(() => {}))

    renderApp('/')

    expect(screen.getAllByRole('status', { name: 'Loading places' }).length).toBeGreaterThan(0)
    expect(screen.queryByText('No places to show yet.')).not.toBeInTheDocument()
  })

  it('shows the empty state when the query returns no sections', async () => {
    getHome.mockResolvedValue([])

    renderApp('/')

    expect(await screen.findByText('No places to show yet.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })

  it('shows an error state and retries the request', async () => {
    getHome
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(sections)

    renderApp('/')

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Restoran Satu')).toBeInTheDocument()
    expect(getHome).toHaveBeenCalledTimes(2)
  })
})

describe('routes', () => {
  it('renders the reviews screen with the breakdown and the feed', async () => {
    getRestaurant.mockResolvedValue(card(1, 'Restoran Satu'))
    getReviewStats.mockResolvedValue({
      review_count: 1, rating_avg: 5, count_1: 0, count_2: 0, count_3: 0, count_4: 0, count_5: 1,
    })
    getReviews.mockResolvedValue({
      reviews: [{ id: 1, username: 'Aina', rating: 5, body: 'Sedap.', created_at: '2026-11-26T20:00:00+00:00' }],
      nextPage: null,
    })

    renderApp('/restaurant/1/reviews')

    expect(screen.getByRole('heading', { level: 1, name: 'Reviews' })).toBeInTheDocument()
    expect(await screen.findByText('Sedap.')).toBeInTheDocument()
    expect(screen.getByText('27/11/2026')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Rating breakdown' })).toBeInTheDocument()
    expect(getReviews).toHaveBeenCalledWith(1, 0)
    expect(getReviewStats).toHaveBeenCalledWith(1)
    expect(screen.getByRole('link', { name: 'Add a Review' })).toHaveAttribute('href', '/restaurant/1/reviews/new')
  })

  it('opens the review form from the reviews screen', async () => {
    getRestaurant.mockResolvedValue(card(1, 'Restoran Satu'))
    getReviewStats.mockResolvedValue({
      review_count: 0, rating_avg: null, count_1: 0, count_2: 0, count_3: 0, count_4: 0, count_5: 0,
    })
    getReviews.mockResolvedValue({ reviews: [], nextPage: null })

    renderApp('/restaurant/1/reviews')

    fireEvent.click(await screen.findByRole('link', { name: 'Add a Review' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Add a Review' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it('renders the review form and sends a review through addReview', async () => {
    addReview.mockResolvedValue(undefined)

    renderApp('/restaurant/1/reviews/new')

    expect(screen.getByRole('heading', { level: 1, name: 'Add a Review' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: '5 stars' }))
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText('Thanks. Your review appears after we check it.')).toBeInTheDocument()
    expect(addReview).toHaveBeenCalledWith({ restaurantId: 1, username: '', rating: 5, body: '' })
    expect(getReviews).not.toHaveBeenCalled()
    expect(getReviewStats).not.toHaveBeenCalled()
  })

  it('renders the restaurant detail screen for an id', async () => {
    getRestaurant.mockResolvedValue(card(1, 'Restoran Satu'))

    renderApp('/restaurant/1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Restoran Satu' })).toBeInTheDocument()
    expect(getRestaurant).toHaveBeenCalledWith(1)
  })

  it('renders the search screen with its filter options', async () => {
    getFilterOptions.mockResolvedValue({
      foodTypes: [{ id: 1, name: 'Nasi Campur' }],
      locations: [],
    })

    renderApp('/search')

    expect(await screen.findByRole('button', { name: 'Nasi Campur' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search restaurants' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Search and Filter')
  })

  it('renders results from the URL parameters', async () => {
    searchRestaurants.mockResolvedValue({
      restaurants: [card(21, 'Restoran Dua Puluh Satu')],
      nextPage: null,
    })

    renderApp('/results?q=restoran&food=1')

    expect(await screen.findByText('Restoran Dua Puluh Satu')).toBeInTheDocument()
    expect(searchRestaurants).toHaveBeenCalledWith({
      text: 'restoran',
      foodTypeIds: [1],
      locationIds: [],
      priceLevels: [],
      page: 0,
    })
  })

  it('renders the saved screen with its empty state', async () => {
    renderApp('/saved')

    expect(screen.getByRole('heading', { level: 1, name: 'Saved' })).toBeInTheDocument()
    expect(await screen.findByText('No saved places yet.')).toBeInTheDocument()
  })

  it.each(['/', '/saved'])('%s shows the tab bar', (path) => {
    renderApp(path)

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it.each([
    '/search',
    '/results',
    '/restaurant/1',
    '/restaurant/1/reviews',
    '/restaurant/1/reviews/new',
    '/not-a-real-page',
  ])('%s hides the tab bar', (path) => {
    renderApp(path)

    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument()
  })

  it('shows a not-found placeholder for an unknown path', () => {
    renderApp('/not-a-real-page')

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByText('That page does not exist.')).toBeInTheDocument()
  })
})

describe('fortune popup', () => {
  it.each(['/', '/saved'])('opens from the tab bar on %s and closes on Escape', async (path) => {
    getHome.mockReturnValue(new Promise(() => {}))
    renderApp(path)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Roll for a place' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes when the route changes', async () => {
    getHome.mockReturnValue(new Promise(() => {}))
    let go
    function Go() {
      go = useNavigate()
      return null
    }
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/']}>
          <App />
          <Go />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Roll for a place' }))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    act(() => go('/saved'))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
