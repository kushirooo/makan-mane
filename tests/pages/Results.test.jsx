import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Results from '../../src/pages/Results.jsx'
import { searchRestaurants } from '../../src/lib/queries.js'

// Keep the real helpers that build image addresses; stub only the results request.
// No test here reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, searchRestaurants: vi.fn() }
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

function LocationProbe() {
  const { pathname, search } = useLocation()
  return <p data-testid="probe">{`${pathname}${search}`}</p>
}

function renderResults(initialEntries = ['/results'], initialIndex) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
        <Routes>
          <Route path="/results" element={<Results />} />
          <Route path="/search" element={<LocationProbe />} />
          <Route path="/restaurant/:id" element={<p>Restaurant detail</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function resultCards() {
  return within(screen.getByRole('list', { name: 'Results' })).getAllByRole('link')
}

beforeEach(() => {
  searchRestaurants.mockReset()
  window.history.replaceState(null, '')
})

describe('Results query from the URL', () => {
  it('shows the search text and passes every group to the query', async () => {
    searchRestaurants.mockResolvedValue({
      restaurants: [card(1, 'Ayam Gepuk Special')],
      nextPage: null,
    })

    renderResults(['/results?q=ayam&food=1,2&loc=3,4&price=1,3'])

    expect(await screen.findByText('Ayam Gepuk Special')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ayam')
    // Chips inside a group arrive as one list (OR); every group arrives on its own (AND).
    expect(searchRestaurants).toHaveBeenCalledWith({
      text: 'ayam',
      foodTypeIds: [1, 2],
      locationIds: [3, 4],
      priceLevels: [1, 3],
      page: 0,
    })
  })

  it.each([
    ['/results?q=100%25', '100%'],
    ['/results?q=nasi_lemak', 'nasi_lemak'],
    ['/results?q=%20ayam%20', 'ayam'],
  ])('passes the text of %s exactly as typed', async (path, text) => {
    searchRestaurants.mockResolvedValue({ restaurants: [], nextPage: null })

    renderResults([path])

    expect(await screen.findByText('No places match.')).toBeInTheDocument()
    expect(searchRestaurants).toHaveBeenCalledWith(expect.objectContaining({ text }))
  })

  it('shows a short message and no Load more button when nothing matches', async () => {
    searchRestaurants.mockResolvedValue({ restaurants: [], nextPage: null })

    renderResults(['/results?q=zzz'])

    expect(await screen.findByText('No places match.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })
})

describe('Results paging', () => {
  const firstPage = Array.from({ length: 20 }, (_, index) => card(index + 1, `Place ${index + 1}`))
  const secondPage = Array.from({ length: 5 }, (_, index) => card(index + 21, `Place ${index + 21}`))

  it('appends the next 20 results and hides Load more at the end', async () => {
    searchRestaurants
      .mockResolvedValueOnce({ restaurants: firstPage, nextPage: 1 })
      .mockResolvedValueOnce({ restaurants: secondPage, nextPage: null })

    renderResults()

    await screen.findByText('Place 1')
    expect(resultCards()).toHaveLength(20)

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Place 21')).toBeInTheDocument()
    expect(resultCards()).toHaveLength(25)
    expect(searchRestaurants).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }))
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('shows a loading state on the button while the next page loads', async () => {
    let resolveNextPage
    searchRestaurants
      .mockResolvedValueOnce({ restaurants: firstPage, nextPage: 1 })
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveNextPage = resolve
      }))

    renderResults()

    await screen.findByText('Place 1')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    const loadingButton = await screen.findByRole('button', { name: 'Loading...' })
    expect(loadingButton).toBeDisabled()

    await act(async () => {
      resolveNextPage({ restaurants: [card(21, 'Place 21')], nextPage: null })
    })

    expect(await screen.findByText('Place 21')).toBeInTheDocument()
    expect(resultCards()).toHaveLength(21)
  })

  it('keeps the loaded results and offers Retry when Load more fails', async () => {
    let resolveRetry
    searchRestaurants
      .mockResolvedValueOnce({ restaurants: firstPage, nextPage: 1 })
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(() => new Promise((resolve) => {
        resolveRetry = resolve
      }))

    renderResults()

    await screen.findByText('Place 1')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Something went wrong.')
    expect(resultCards()).toHaveLength(20)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()

    fireEvent.click(within(alert).getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Loading...')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    await act(async () => {
      resolveRetry({ restaurants: secondPage, nextPage: null })
    })

    expect(await screen.findByText('Place 21')).toBeInTheDocument()
    expect(resultCards()).toHaveLength(25)
    expect(searchRestaurants).toHaveBeenCalledTimes(3)
  })

  it('does not repeat a restaurant that comes back on a later page', async () => {
    searchRestaurants
      .mockResolvedValueOnce({
        restaurants: [card(1, 'Place 1'), card(2, 'Place 2'), card(3, 'Place 3')],
        nextPage: 1,
      })
      .mockResolvedValueOnce({
        restaurants: [card(3, 'Place 3'), card(4, 'Place 4')],
        nextPage: null,
      })

    renderResults()

    await screen.findByText('Place 1')
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByText('Place 4')).toBeInTheDocument()
    expect(resultCards()).toHaveLength(4)
    expect(screen.getAllByText('Place 3')).toHaveLength(1)
  })
})

describe('Results loading and errors', () => {
  it('shows a skeleton grid while the results load', () => {
    searchRestaurants.mockReturnValue(new Promise(() => {}))

    renderResults()

    expect(screen.getByRole('heading', { level: 1, name: 'All places' })).toBeInTheDocument()
    expect(screen.getAllByRole('status', { name: 'Loading results' }).length).toBeGreaterThan(0)
    expect(screen.queryByText('No places match.')).not.toBeInTheDocument()
  })

  it('shows an error and retries the request', async () => {
    searchRestaurants
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ restaurants: [card(5, 'Place 5')], nextPage: null })

    renderResults()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Place 5')).toBeInTheDocument()
    expect(searchRestaurants).toHaveBeenCalledTimes(2)
  })
})

describe('Results header', () => {
  beforeEach(() => {
    searchRestaurants.mockResolvedValue({ restaurants: [card(1, 'Ayam Gepuk')], nextPage: null })
  })

  it('goes back in the browser history when an earlier entry exists', async () => {
    window.history.replaceState({ idx: 2 }, '')
    renderResults(['/search?q=ayam', '/results?q=ayam'])

    await screen.findByText('Ayam Gepuk')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('/search?q=ayam')
  })

  it('falls back to the search screen when the current entry is the first one', async () => {
    window.history.replaceState({ idx: 0 }, '')
    renderResults(['/results?q=ayam'])

    await screen.findByText('Ayam Gepuk')
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('/search')
  })

  it('opens the search screen with the same filters when the text is tapped', async () => {
    renderResults(['/results?q=ayam&food=3'])

    await screen.findByText('Ayam Gepuk')
    const heading = screen.getByRole('heading', { level: 1 })
    fireEvent.click(within(heading).getByRole('link'))

    expect(await screen.findByTestId('probe')).toHaveTextContent('/search?q=ayam&food=3')
  })
})
