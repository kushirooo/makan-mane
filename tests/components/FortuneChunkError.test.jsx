import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.jsx'

// The popup's code fails to load, as it would on a dropped connection after a deploy.
vi.mock('../../src/components/FortuneModal.jsx', () => {
  throw new Error('Failed to fetch dynamically imported module')
})

vi.mock('../../src/lib/queries.js', async (importOriginal) => ({
  ...(await importOriginal()),
  getHome: vi.fn(() => new Promise(() => {})),
}))

function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

const message = () => screen.queryByText("Can't roll right now.")
const opener = () => screen.getByRole('button', { name: 'Roll for a place' })

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('when the popup fails to load', () => {
  it('keeps the page working, shows no dialog, and says it cannot roll', async () => {
    renderApp()

    fireEvent.click(opener())

    expect(await screen.findByText("Can't roll right now.")).toHaveAttribute('role', 'status')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'MANE?' })).toBeInTheDocument()
    expect(document.body.style.overflow).not.toBe('hidden')
    expect(document.body.children[0]).not.toHaveAttribute('inert')
    expect(opener()).toBeEnabled()
  })

  it('hides the message after a few seconds', async () => {
    vi.useFakeTimers()
    renderApp()
    fireEvent.click(opener())
    // The failed load settles on the microtask queue, so a zero-length advance flushes it.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(message()).toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })
    expect(message()).toBeInTheDocument()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000)
    })

    expect(message()).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it('tries again on the next open instead of staying broken', async () => {
    renderApp()
    fireEvent.click(opener())
    await screen.findByText("Can't roll right now.")

    fireEvent.click(opener())

    // Still failing, but the second attempt is made and handled the same way.
    expect(await screen.findByText("Can't roll right now.")).toHaveAttribute('role', 'status')
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })
})
