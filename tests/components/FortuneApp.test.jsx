import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { MemoryRouter, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'
import { rollFortune } from '../../src/lib/queries.js'

vi.mock('lottie-react', () => ({ Lottie: () => null }))

vi.mock('../../src/lib/queries.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getHome: vi.fn(() => new Promise(() => {})),
  getSavedRestaurants: vi.fn(() => new Promise(() => {})),
  rollFortune: vi.fn(),
}))

const router = { go: null }
function Go() {
  const navigate = useNavigate()
  useEffect(() => {
    router.go = navigate
  })
  return null
}

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/']}>
        <App />
        <Go />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  rollFortune.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('the popup and the route', () => {
  it('closes quietly when the route changes while a roll is in flight', async () => {
    renderApp()
    fireEvent.click(screen.getByRole('button', { name: 'Roll for a place' }))
    await screen.findByRole('dialog')

    // The popup is loaded; from here on the clock is fake so the answer can arrive late.
    vi.useFakeTimers()
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    rollFortune.mockImplementation(() => new Promise((resolve) => {
      setTimeout(() => resolve({ status: 'match', restaurant: { id: 7, name: 'Restoran Tujuh' } }), 300)
    }))

    fireEvent.click(screen.getByRole('button', { name: 'Tap the cylinder to roll' }))
    expect(rollFortune).toHaveBeenCalledTimes(1)

    act(() => router.go('/saved'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })

    expect(screen.queryByRole('link', { name: /Restoran Tujuh/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(rollFortune).toHaveBeenCalledTimes(1)
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
