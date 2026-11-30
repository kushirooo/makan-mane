import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Reviews from '../../src/pages/Reviews.jsx'
import { getRestaurant, getReviews, getReviewStats } from '../../src/lib/queries.js'

// Keep the real helpers; stub only the three requests this screen makes.
// No test here reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, getRestaurant: vi.fn(), getReviews: vi.fn(), getReviewStats: vi.fn() }
})

function review(id, overrides = {}) {
  return {
    id,
    username: `Reviewer ${id}`,
    rating: 4,
    body: `Review text ${id}`,
    created_at: '2026-11-20T04:00:00+00:00',
    ...overrides,
  }
}

function reviewsRange(from, to) {
  return Array.from({ length: to - from + 1 }, (_, index) => review(to - index))
}

const stats = {
  review_count: 3,
  rating_avg: 4.7,
  count_1: 0,
  count_2: 0,
  count_3: 0,
  count_4: 1,
  count_5: 2,
}

const noStats = {
  review_count: 0, rating_avg: null, count_1: 0, count_2: 0, count_3: 0, count_4: 0, count_5: 0,
}

function Probe({ label }) {
  const { pathname } = useLocation()
  const type = useNavigationType()
  return <p data-testid="probe">{`${label} ${pathname} ${type}`}</p>
}

function renderReviews(path = '/restaurant/1/reviews', { entries, index } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={entries ?? [path]} initialIndex={index}>
        <Routes>
          <Route path="/restaurant/:id/reviews" element={<Reviews />} />
          <Route path="/restaurant/:id/reviews/new" element={<Probe label="form" />} />
          <Route path="/restaurant/:id" element={<Probe label="detail" />} />
          <Route path="/" element={<Probe label="home" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function cards() {
  return within(screen.getByRole('list', { name: 'Reviews' })).getAllByRole('listitem')
}

beforeEach(() => {
  getRestaurant.mockReset()
  getReviews.mockReset()
  getReviewStats.mockReset()
  getRestaurant.mockResolvedValue({ id: 1, name: 'Sample Place 01' })
  getReviewStats.mockResolvedValue(stats)
  getReviews.mockResolvedValue({ reviews: [review(3), review(2), review(1)], nextPage: null })
  window.history.replaceState(null, '')
})

describe('rating breakdown', () => {
  it('shows the average, the count and five bars from 5 stars down to 1 star', async () => {
    renderReviews()

    expect(await screen.findByRole('heading', { level: 1, name: 'Reviews' })).toBeInTheDocument()
    expect(await screen.findByText('4.7')).toBeInTheDocument()
    expect(screen.getByText('3 reviews')).toBeInTheDocument()
    expect(getReviewStats).toHaveBeenCalledWith(1)

    const rows = within(screen.getByRole('list', { name: 'Rating breakdown' })).getAllByRole('listitem')
    expect(rows).toHaveLength(5)
    const expected = [
      ['5 stars', '67%', '(2)'],
      ['4 stars', '33%', '(1)'],
      ['3 stars', '0%', '(0)'],
      ['2 stars', '0%', '(0)'],
      ['1 star', '0%', '(0)'],
    ]
    expected.forEach(([label, percent, count], index) => {
      expect(within(rows[index]).getByText(label)).toBeInTheDocument()
      expect(within(rows[index]).getByText(percent)).toBeInTheDocument()
      expect(within(rows[index]).getByText(count)).toBeInTheDocument()
    })
    expect(rows[0].querySelector('.reviews-bar__fill')).toHaveStyle({ width: '67%' })
    expect(rows[2].querySelector('.reviews-bar__fill')).toHaveStyle({ width: '0%' })
  })

  it('says 1 review for a single review', async () => {
    getReviewStats.mockResolvedValue({ ...noStats, review_count: 1, rating_avg: 5, count_5: 1 })

    renderReviews()

    expect(await screen.findByText('1 review')).toBeInTheDocument()
    expect(screen.getByText('5.0')).toBeInTheDocument()
  })
})

describe('review feed', () => {
  it('shows each review as a card with its name, stars, text and Malaysia date', async () => {
    getReviews.mockResolvedValue({
      reviews: [
        review(2, { username: null, rating: 2, created_at: '2026-11-26T20:00:00+00:00' }),
        review(1, { username: 'Aina', rating: 5, created_at: '2026-11-20T04:00:00+00:00' }),
      ],
      nextPage: null,
    })

    renderReviews()

    const [first, second] = await waitFor(() => {
      const found = cards()
      expect(found).toHaveLength(2)
      return found
    })
    expect(within(first).getByText('Anonymous')).toBeInTheDocument()
    expect(within(first).getByRole('img', { name: '2 out of 5 stars' })).toBeInTheDocument()
    expect(within(first).getByText('27/11/2026')).toBeInTheDocument()
    expect(within(second).getByText('Aina')).toBeInTheDocument()
    expect(within(second).getByText('20/11/2026')).toBeInTheDocument()
    expect(getReviews).toHaveBeenCalledWith(1, 0)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('loads 20 at a time and keeps the first copy of a repeated review', async () => {
    getReviews
      .mockResolvedValueOnce({ reviews: reviewsRange(6, 25), nextPage: 1 })
      .mockResolvedValueOnce({ reviews: [review(6), ...reviewsRange(2, 5)], nextPage: null })

    renderReviews()

    await waitFor(() => expect(cards()).toHaveLength(20))
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    // Review 6 came back on both pages, so 20 + 4 new ones make 24.
    await waitFor(() => expect(cards()).toHaveLength(24))
    expect(getReviews).toHaveBeenNthCalledWith(2, 1, 1)
    expect(screen.getAllByText('Review text 6')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('keeps the loaded cards and offers Retry when a later page fails', async () => {
    getReviews
      .mockResolvedValueOnce({ reviews: reviewsRange(6, 25), nextPage: 1 })
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ reviews: reviewsRange(1, 5), nextPage: null })

    renderReviews()

    await waitFor(() => expect(cards()).toHaveLength(20))
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    expect(cards()).toHaveLength(20)
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await waitFor(() => expect(cards()).toHaveLength(25))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(getReviews).toHaveBeenCalledTimes(3)
    expect(getReviews).toHaveBeenLastCalledWith(1, 1)
  })
})

describe('states', () => {
  it('shows skeletons while loading', () => {
    getReviewStats.mockReturnValue(new Promise(() => {}))
    getReviews.mockReturnValue(new Promise(() => {}))

    renderReviews()

    expect(screen.getAllByRole('status', { name: 'Loading reviews' }).length).toBeGreaterThan(0)
    expect(screen.queryByText(/No reviews yet/)).not.toBeInTheDocument()
  })

  it('shows the empty message, hides the bars and keeps the Add a Review button', async () => {
    getReviewStats.mockResolvedValue(noStats)
    getReviews.mockResolvedValue({ reviews: [], nextPage: null })

    renderReviews()

    expect(await screen.findByText('No reviews yet. Be the first.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Rating breakdown' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Add a Review' })).toBeInTheDocument()
  })

  it('shows an error with Retry when the reviews fail, and retries', async () => {
    getReviews
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ reviews: [review(1)], nextPage: null })

    renderReviews()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Review text 1')).toBeInTheDocument()
    expect(getReviews).toHaveBeenCalledTimes(2)
  })

  it('shows an error with Retry when the stats fail, and retries', async () => {
    getReviewStats
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(stats)

    renderReviews()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('4.7')).toBeInTheDocument()
    expect(getReviewStats).toHaveBeenCalledTimes(2)
  })

  it('shows not-available for an id that is not a number, without any request', () => {
    renderReviews('/restaurant/abc/reviews')

    expect(screen.getByText('This place isn\'t available.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('link', { name: 'Add a Review' })).not.toBeInTheDocument()
    expect(getRestaurant).not.toHaveBeenCalled()
    expect(getReviews).not.toHaveBeenCalled()
    expect(getReviewStats).not.toHaveBeenCalled()
  })

  it('shows not-available when the place does not exist', async () => {
    getRestaurant.mockResolvedValue(null)

    renderReviews('/restaurant/99999/reviews')

    expect(await screen.findByText('This place isn\'t available.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Add a Review' })).not.toBeInTheDocument()
  })
})

describe('Add a Review button', () => {
  it('is a link to the form, in a sticky bar', async () => {
    renderReviews('/restaurant/7/reviews')

    const link = await screen.findByRole('link', { name: 'Add a Review' })
    expect(link).toHaveAttribute('href', '/restaurant/7/reviews/new')
    expect(link.closest('.reviews__bar')).not.toBeNull()
    fireEvent.click(link)
    expect(await screen.findByTestId('probe')).toHaveTextContent('form /restaurant/7/reviews/new')
  })
})

describe('back button', () => {
  it('goes back one step when the app has history', async () => {
    window.history.replaceState({ idx: 1 }, '')

    renderReviews(undefined, {
      entries: ['/restaurant/1', '/restaurant/1/reviews'],
      index: 1,
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Back' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('detail /restaurant/1 POP')
  })

  it('opens the restaurant, replacing the entry, when the page was opened directly', async () => {
    renderReviews('/restaurant/5/reviews')

    fireEvent.click(await screen.findByRole('button', { name: 'Back' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('detail /restaurant/5 REPLACE')
  })
})
