import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ReviewForm from '../../src/pages/ReviewForm.jsx'
import { addReview, ApiError, getRestaurant, getReviews, getReviewStats } from '../../src/lib/queries.js'

// Keep cleanReview and ApiError real; stub every request so nothing reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    addReview: vi.fn(),
    getRestaurant: vi.fn(),
    getReviews: vi.fn(),
    getReviewStats: vi.fn(),
  }
})

const THANKS = 'Thanks. Your review appears after we check it.'

function Probe({ label }) {
  const { pathname } = useLocation()
  const type = useNavigationType()
  return <p data-testid="probe">{`${label} ${pathname} ${type}`}</p>
}

function renderForm(path = '/restaurant/1/reviews/new', { entries, index } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={entries ?? [path]} initialIndex={index}>
        <Routes>
          <Route path="/restaurant/:id/reviews/new" element={<ReviewForm />} />
          <Route path="/restaurant/:id/reviews" element={<Probe label="reviews" />} />
          <Route path="/restaurant/:id" element={<Probe label="detail" />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const send = () => screen.getByRole('button', { name: /^(Send|Sending)/ })
const nameInput = () => screen.getByRole('textbox', { name: /Name/ })
const textInput = () => screen.getByRole('textbox', { name: /Review/ })
const type = (input, value) => fireEvent.change(input, { target: { value } })
const pick = (stars) => fireEvent.click(screen.getByRole('radio', { name: `${stars} star${stars === 1 ? '' : 's'}` }))

beforeEach(() => {
  addReview.mockReset()
  getRestaurant.mockReset()
  getReviews.mockReset()
  getReviewStats.mockReset()
  addReview.mockResolvedValue(undefined)
  window.history.replaceState(null, '')
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the form', () => {
  it('has a rating, an optional name, an optional review and visible counters', () => {
    renderForm()

    expect(screen.getByRole('heading', { level: 1, name: 'Add a Review' })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: 'Rating' })).toBeInTheDocument()
    expect(nameInput()).toHaveValue('')
    expect(textInput()).toHaveValue('')
    expect(screen.getByText('0/30')).toBeInTheDocument()
    expect(screen.getByText('0/500')).toBeInTheDocument()
  })

  it('keeps Send disabled until a rating is picked', () => {
    renderForm()

    expect(send()).toBeDisabled()
    type(nameInput(), 'Ali')
    type(textInput(), 'Sedap')
    expect(send()).toBeDisabled()

    pick(4)

    expect(send()).toBeEnabled()
  })

  it('does not send a form submitted without a rating', () => {
    renderForm()

    fireEvent.submit(nameInput().closest('form'))

    expect(addReview).not.toHaveBeenCalled()
  })

  it('sends the restaurant id, name, rating and text', async () => {
    renderForm('/restaurant/7/reviews/new')

    type(nameInput(), 'Ali')
    pick(4)
    type(textInput(), 'Sedap')
    fireEvent.click(send())

    expect(await screen.findByText(THANKS)).toBeInTheDocument()
    expect(addReview).toHaveBeenCalledTimes(1)
    expect(addReview).toHaveBeenCalledWith({ restaurantId: 7, username: 'Ali', rating: 4, body: 'Sedap' })
  })

  it('sends with only a rating', async () => {
    renderForm()

    pick(5)
    fireEvent.click(send())

    expect(await screen.findByText(THANKS)).toBeInTheDocument()
    expect(addReview).toHaveBeenCalledWith({ restaurantId: 1, username: '', rating: 5, body: '' })
  })
})

describe('limits count characters, not code units', () => {
  it('stops the name at 30 characters', () => {
    renderForm()

    type(nameInput(), 'a'.repeat(31))

    expect(nameInput()).toHaveValue('a'.repeat(30))
    expect(screen.getByText('30/30')).toBeInTheDocument()
  })

  it('counts an emoji as one character in the name', () => {
    renderForm()

    type(nameInput(), '😀'.repeat(31))

    expect([...nameInput().value]).toHaveLength(30)
    expect(nameInput().value).toBe('😀'.repeat(30))
    expect(screen.getByText('30/30')).toBeInTheDocument()

    type(nameInput(), `${'a'.repeat(29)}😀😀`)
    expect([...nameInput().value]).toHaveLength(30)
    expect(nameInput().value.endsWith('😀')).toBe(true)
  })

  it('stops the review at 500 characters, counting an emoji as one', () => {
    renderForm()

    type(textInput(), '😀'.repeat(501))

    expect(textInput().value).toBe('😀'.repeat(500))
    expect(screen.getByText('500/500')).toBeInTheDocument()

    type(textInput(), 'b'.repeat(520))
    expect(textInput().value).toBe('b'.repeat(500))
  })

  it('counts a short emoji text as a few characters', () => {
    renderForm()

    type(textInput(), '😀😀😀')

    expect(screen.getByText('3/500')).toBeInTheDocument()
  })
})

describe('sending', () => {
  it('sends exactly one review on a double click and shows a pending state', async () => {
    addReview.mockReturnValue(new Promise(() => {}))
    renderForm()
    pick(3)

    const button = send()
    fireEvent.click(button)
    fireEvent.click(button)
    fireEvent.click(button)

    expect(addReview).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('button', { name: 'Sending...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Sending...' })).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('radio', { name: '3 stars' })).toBeDisabled()
    expect(nameInput()).toBeDisabled()
    expect(textInput()).toBeDisabled()
  })

  it('shows the thanks message, not the new review, and refetches nothing', async () => {
    renderForm()
    type(nameInput(), 'Ali')
    pick(4)
    type(textInput(), 'Sedap sangat')
    fireEvent.click(send())

    expect(await screen.findByRole('status')).toHaveTextContent(THANKS)
    expect(screen.queryByText('Sedap sangat')).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('Sedap sangat')).not.toBeInTheDocument()
    expect(screen.queryByText('Ali')).not.toBeInTheDocument()
    expect(getReviews).not.toHaveBeenCalled()
    expect(getReviewStats).not.toHaveBeenCalled()
    expect(getRestaurant).not.toHaveBeenCalled()
  })

  it('goes back to the restaurant, replacing the form entry, after the thanks', async () => {
    vi.useFakeTimers()
    renderForm('/restaurant/3/reviews/new')
    pick(5)
    fireEvent.click(send())
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(screen.getByText(THANKS)).toBeInTheDocument()
    expect(screen.queryByTestId('probe')).not.toBeInTheDocument()

    await act(async () => { await vi.advanceTimersByTimeAsync(3000) })

    expect(screen.getByTestId('probe')).toHaveTextContent('detail /restaurant/3 REPLACE')
    expect(getReviews).not.toHaveBeenCalled()
    expect(getReviewStats).not.toHaveBeenCalled()
  })
})

describe('a failed send', () => {
  it.each([
    ['network', 'Check your connection and try again.'],
    ['invalid', 'Something in the form is not valid.'],
    ['server', 'Something went wrong. Try again.'],
  ])('shows the %s message and keeps everything typed', async (kind, message) => {
    addReview.mockRejectedValueOnce(new ApiError(kind, 'raw server text that must not show'))
    renderForm()
    type(nameInput(), 'Ali')
    pick(2)
    type(textInput(), 'Sedap')
    fireEvent.click(send())

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.queryByText('raw server text that must not show')).not.toBeInTheDocument()
    expect(nameInput()).toHaveValue('Ali')
    expect(textInput()).toHaveValue('Sedap')
    expect(screen.getByRole('radio', { name: '2 stars' })).toHaveAttribute('aria-checked', 'true')
    expect(send()).toBeEnabled()
    expect(screen.queryByText(THANKS)).not.toBeInTheDocument()
  })

  it('treats an unexpected error as a server error', async () => {
    addReview.mockRejectedValueOnce(new Error('boom'))
    renderForm()
    pick(2)
    fireEvent.click(send())

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Try again.')
  })

  it('resends the same review when Retry is pressed, once per press', async () => {
    addReview
      .mockRejectedValueOnce(new ApiError('network', 'offline'))
      .mockReturnValueOnce(new Promise(() => {}))
    renderForm()
    type(nameInput(), 'Ali')
    pick(4)
    type(textInput(), 'Sedap')
    fireEvent.click(send())
    await screen.findByRole('alert')

    const retry = screen.getByRole('button', { name: 'Retry' })
    fireEvent.click(retry)
    fireEvent.click(retry)

    expect(addReview).toHaveBeenCalledTimes(2)
    expect(addReview).toHaveBeenNthCalledWith(2, { restaurantId: 1, username: 'Ali', rating: 4, body: 'Sedap' })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the thanks message when the retry works', async () => {
    addReview
      .mockRejectedValueOnce(new ApiError('server', 'down'))
      .mockResolvedValueOnce(undefined)
    renderForm()
    pick(4)
    fireEvent.click(send())
    await screen.findByRole('alert')

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(THANKS)).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('lets Send resend too', async () => {
    addReview.mockRejectedValueOnce(new ApiError('network', 'offline'))
    renderForm()
    pick(4)
    fireEvent.click(send())
    await screen.findByRole('alert')

    fireEvent.click(send())

    expect(await screen.findByText(THANKS)).toBeInTheDocument()
    expect(addReview).toHaveBeenCalledTimes(2)
  })
})

describe('other states', () => {
  it('shows not-available for an id that is not a number, without any request', () => {
    renderForm('/restaurant/abc/reviews/new')

    expect(screen.getByText('This place isn\'t available.')).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
    expect(addReview).not.toHaveBeenCalled()
  })

  it('goes back one step when the app has history', () => {
    window.history.replaceState({ idx: 2 }, '')
    renderForm(undefined, {
      entries: ['/restaurant/1', '/restaurant/1/reviews', '/restaurant/1/reviews/new'],
      index: 2,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByTestId('probe')).toHaveTextContent('reviews /restaurant/1/reviews POP')
  })

  it('opens the reviews, replacing the entry, when the form was opened directly', () => {
    renderForm('/restaurant/4/reviews/new')

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByTestId('probe')).toHaveTextContent('reviews /restaurant/4/reviews REPLACE')
  })
})
