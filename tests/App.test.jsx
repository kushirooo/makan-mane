import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.jsx'
import { getFilterOptions, getHome, getRestaurant, searchRestaurants } from '../src/lib/queries.js'

// Keep the real query module so the cards and the search bar work, and stub only the
// requests these routes make. These tests never reach the network.
vi.mock('../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    getHome: vi.fn(),
    getFilterOptions: vi.fn(),
    getRestaurant: vi.fn(),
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
  searchRestaurants.mockReset()
  // The route tests that only check the tab bar never need these to settle.
  getFilterOptions.mockReturnValue(new Promise(() => {}))
  getRestaurant.mockReturnValue(new Promise(() => {}))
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
  it.each([
    ['/restaurant/1/reviews', 'Reviews'],
    ['/restaurant/1/reviews/new', 'Add a Review'],
  ])('%s renders its placeholder screen', (path, title) => {
    renderApp(path)

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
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
