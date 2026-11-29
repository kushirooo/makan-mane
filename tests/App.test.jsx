import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.jsx'
import { searchRestaurants } from '../src/lib/queries.js'

vi.mock('../src/lib/queries.js', () => ({
  searchRestaurants: vi.fn(),
}))

const seededNames = Array.from(
  { length: 19 },
  (_, index) => `Sample Place ${String(index + 1).padStart(2, '0')}`,
)

function resultPage(names) {
  return {
    restaurants: names.map((name, index) => ({ id: index + 1, name })),
    nextPage: null,
  }
}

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
  searchRestaurants.mockReset()
})

describe('home route', () => {
  it('lists every restaurant name returned by the query', async () => {
    searchRestaurants.mockResolvedValue(resultPage(seededNames))

    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'MANE?' })).toBeInTheDocument()
    expect(await screen.findByText('Sample Place 01')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(19)
    for (const name of seededNames) {
      expect(screen.getByText(name)).toBeInTheDocument()
    }
    expect(searchRestaurants).toHaveBeenCalledWith()
  })

  it('shows a loading state while the query is pending', () => {
    searchRestaurants.mockReturnValue(new Promise(() => {}))

    renderApp('/')

    expect(screen.getByRole('status')).toHaveTextContent('Loading places')
  })

  it('shows an empty state when the query returns no places', async () => {
    searchRestaurants.mockResolvedValue(resultPage([]))

    renderApp('/')

    expect(await screen.findByText('No places to show yet.')).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it('shows an error state and retries the request', async () => {
    searchRestaurants
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(resultPage(['Sample Place 01']))

    renderApp('/')

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Sample Place 01')).toBeInTheDocument()
    expect(searchRestaurants).toHaveBeenCalledTimes(2)
  })
})

describe('routes', () => {
  it.each([
    ['/search', 'Search and Filter'],
    ['/results', 'Results'],
    ['/restaurant/1', 'Restaurant detail'],
    ['/restaurant/1/reviews', 'Reviews'],
    ['/restaurant/1/reviews/new', 'Add a Review'],
    ['/saved', 'Saved'],
  ])('%s renders its placeholder screen', (path, title) => {
    renderApp(path)

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument()
  })

  it('shows a not-found placeholder for an unknown path', () => {
    renderApp('/not-a-real-page')

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByText('That page does not exist.')).toBeInTheDocument()
  })
})
