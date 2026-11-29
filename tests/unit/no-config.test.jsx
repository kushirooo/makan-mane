import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// A missing Supabase configuration must not turn the app into a blank page. The client is
// built from a placeholder address instead, so the first request fails like an offline one
// and Home can show its error state.
describe('app with no Supabase configuration', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.stubEnv('VITE_SUPABASE_URL', '')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '')
    // The query client does not retry an aborted fetch, so Home reaches the error state
    // without waiting for the request retries. The request still fails like an offline one.
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new DOMException('The operation was aborted.', 'AbortError'))))
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    vi.resetModules()
    vi.restoreAllMocks()
  })

  it('renders Home and reaches the error state instead of crashing on import', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { default: App } = await import('../../src/App.jsx')

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      </QueryClientProvider>,
    )

    expect(screen.getByRole('heading', { name: 'MANE?' })).toBeInTheDocument()
    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(warn).toHaveBeenCalled()
    expect(String(warn.mock.calls[0]?.[0])).toMatch(/supabase/i)
  })
})
