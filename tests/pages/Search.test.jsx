import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Search from '../../src/pages/Search.jsx'
import { getFilterOptions } from '../../src/lib/queries.js'

// Keep the real helpers so nothing else changes shape; stub only the filter request.
// No test here reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, getFilterOptions: vi.fn() }
})

function location(id, code, group) {
  return { id, code, name: `${code} full name`, location_group: group }
}

const foodTypes = [
  { id: 1, name: 'Nasi Campur' },
  { id: 2, name: 'Ayam Gepuk' },
  { id: 3, name: 'Tomyam' },
  { id: 4, name: 'Western' },
  { id: 5, name: 'Nasi Lemak' },
  { id: 6, name: 'Mee Goreng' },
  { id: 7, name: 'Roti Canai' },
  { id: 8, name: 'Satay' },
]

const locations = [
  location(1, 'KDSE', 'kolej'),
  location(2, 'KTC', 'kolej'),
  location(3, 'KTR', 'kolej'),
  location(4, 'KRP', 'kolej'),
  location(5, 'KDOJ', 'kolej'),
  location(6, 'KTF', 'kolej'),
  location(7, 'KTGB', 'kolej'),
  location(8, 'FKT', 'fakulti'),
  location(9, 'FKM', 'fakulti'),
  location(10, 'FKE', 'fakulti'),
  location(11, 'FS', 'fakulti'),
  location(12, 'FABU', 'fakulti'),
  location(13, 'FEST', 'fakulti'),
  location(16, 'Arked Meranti', 'arked'),
  location(17, 'Arked Angkasa', 'arked'),
  location(14, 'Taman Universiti', 'luar'),
  location(15, 'Taman Pulai Perdana', 'luar'),
]

const options = { foodTypes, locations }

function LocationProbe() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  return (
    <div>
      <p data-testid="probe">{`${pathname}${search}`}</p>
      <button type="button" onClick={() => navigate(-1)}>Go back</button>
    </div>
  )
}

function renderSearch(path = '/search', initialIndex) {
  const entries = Array.isArray(path) ? path : [path]
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={entries} initialIndex={initialIndex}>
        <Routes>
          <Route path="/" element={<LocationProbe />} />
          <Route path="/saved" element={<LocationProbe />} />
          <Route path="/search" element={<Search />} />
          <Route path="/results" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function renderWithOptions(path = '/search', initialIndex) {
  getFilterOptions.mockResolvedValue(options)
  renderSearch(path, initialIndex)
  await screen.findByRole('button', { name: 'Nasi Campur' })
}

const searchBox = () => screen.getByRole('searchbox', { name: 'Search restaurants' })

beforeEach(() => {
  getFilterOptions.mockReset()
  window.history.replaceState(null, '')
})

describe('Search filter groups', () => {
  it('shows Food Types, Location and Price in that order', async () => {
    await renderWithOptions()

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent))
      .toEqual(['Food Types', 'Location', 'Price'])
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent))
      .toEqual(['College', 'Faculty', 'Arked', 'Out of Campus'])
  })

  it('shows the Arked chips by name, after Faculty and before Out of Campus', async () => {
    await renderWithOptions()

    const arked = screen.getByRole('region', { name: 'Arked' })
    expect(within(arked).getAllByRole('button').map((chip) => chip.textContent))
      .toEqual(['Arked Meranti', 'Arked Angkasa'])
    const faculty = screen.getByRole('region', { name: 'Faculty' })
    const outside = screen.getByRole('region', { name: 'Out of Campus' })
    expect(faculty.compareDocumentPosition(arked) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(arked.compareDocumentPosition(outside) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('sends a picked Arked chip as a location id', async () => {
    await renderWithOptions()

    fireEvent.click(screen.getByRole('button', { name: 'Arked Angkasa' }))
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByTestId('probe')).toHaveTextContent('/results?loc=17')
  })

  it('shows the first chips of each group in the order returned, with location codes', async () => {
    await renderWithOptions()

    const food = screen.getByRole('region', { name: 'Food Types' })
    expect(within(food).getAllByRole('button').map((chip) => chip.textContent)).toEqual([
      'Nasi Campur',
      'Ayam Gepuk',
      'Tomyam',
      'Western',
      'Nasi Lemak',
      'Mee Goreng',
      'see more...',
    ])

    const college = screen.getByRole('region', { name: 'College' })
    expect(within(college).getAllByRole('button').map((chip) => chip.textContent)).toEqual([
      'KDSE',
      'KTC',
      'KTR',
      'KRP',
      'KDOJ',
      'KTF',
      'see more...',
    ])

    const faculty = screen.getByRole('region', { name: 'Faculty' })
    expect(within(faculty).getAllByRole('button').map((chip) => chip.textContent)).toEqual([
      'FKT',
      'FKM',
      'FKE',
      'FS',
      'FABU',
      'FEST',
    ])
    expect(within(faculty).queryByRole('button', { name: 'see more...' })).not.toBeInTheDocument()

    const price = screen.getByRole('region', { name: 'Price' })
    expect(within(price).getAllByRole('button').map((chip) => chip.textContent)).toEqual([
      '$ • < RM10',
      '$$ • RM10 - RM20',
      '$$$ • RM20 - RM30',
      '$$$$ • > RM30',
    ])
  })

  it('reveals the rest of a group with see more and hides the link afterwards', async () => {
    await renderWithOptions()

    const food = screen.getByRole('region', { name: 'Food Types' })
    expect(within(food).queryByRole('button', { name: 'Roti Canai' })).not.toBeInTheDocument()

    fireEvent.click(within(food).getByRole('button', { name: 'see more...' }))

    expect(within(food).getByRole('button', { name: 'Roti Canai' })).toBeInTheDocument()
    expect(within(food).getByRole('button', { name: 'Satay' })).toBeInTheDocument()
    expect(within(food).queryByRole('button', { name: 'see more...' })).not.toBeInTheDocument()
  })

  it('toggles a chip on and off', async () => {
    await renderWithOptions()

    const chip = screen.getByRole('button', { name: 'Tomyam' })
    expect(chip).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(chip)
    expect(chip).toHaveAttribute('aria-pressed', 'false')
  })

  it('starts from the filters in the URL', async () => {
    await renderWithOptions('/search?q=ayam&food=3&loc=1&price=2')

    expect(searchBox()).toHaveValue('ayam')
    expect(screen.getByRole('button', { name: 'Tomyam' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'KDSE' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '$ • < RM10' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: '$$ • RM10 - RM20' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('Search actions', () => {
  it('clears the text and every chip with Reset', async () => {
    await renderWithOptions()

    fireEvent.change(searchBox(), { target: { value: 'ayam' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tomyam' }))
    fireEvent.click(screen.getByRole('button', { name: 'KDSE' }))
    fireEvent.click(screen.getByRole('button', { name: '$ • < RM10' }))

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))

    expect(searchBox()).toHaveValue('')
    for (const name of ['Tomyam', 'KDSE', '$ • < RM10']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false')
    }
    expect(screen.queryByTestId('probe')).not.toBeInTheDocument()
  })

  it('builds the results URL from the text and the selected chips, omitting empty groups', async () => {
    await renderWithOptions()

    fireEvent.change(searchBox(), { target: { value: '  nasi  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tomyam' }))
    fireEvent.click(screen.getByRole('button', { name: 'Western' }))
    fireEvent.click(screen.getByRole('button', { name: 'KDSE' }))
    fireEvent.click(screen.getByRole('button', { name: '$ • < RM10' }))

    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByTestId('probe'))
      .toHaveTextContent('/results?q=nasi&food=3,4&loc=1&price=1')
  })

  it('submits the search form', async () => {
    await renderWithOptions()

    fireEvent.change(searchBox(), { target: { value: 'tomyam' } })
    fireEvent.submit(screen.getByRole('search', { name: 'Search and filter' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('/results?q=tomyam')
  })

  it('navigates to results without a query string when nothing is set', async () => {
    await renderWithOptions()

    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    const probe = await screen.findByTestId('probe')
    expect(probe).toHaveTextContent('/results')
    expect(probe.textContent).toBe('/results')
  })

  it('keeps the typed text and the selected chips when the user goes back from results', async () => {
    await renderWithOptions()

    fireEvent.change(searchBox(), { target: { value: 'ayam' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tomyam' }))
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('/results?q=ayam&food=3')

    fireEvent.click(screen.getByRole('button', { name: 'Go back' }))

    expect(await screen.findByRole('searchbox', { name: 'Search restaurants' })).toHaveValue('ayam')
    expect(screen.getByRole('button', { name: 'Tomyam' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('Search back arrow', () => {
  it('goes back in the browser history when an earlier entry exists', async () => {
    window.history.replaceState({ idx: 2 }, '')
    await renderWithOptions(['/saved', '/search'], 1)

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    expect(await screen.findByTestId('probe')).toHaveTextContent('/saved')
  })

  it('falls back to Home when the current entry is the first one', async () => {
    window.history.replaceState({ idx: 0 }, '')
    await renderWithOptions()

    fireEvent.click(screen.getByRole('button', { name: 'Back' }))

    const probe = await screen.findByTestId('probe')
    expect(probe.textContent).toBe('/')
  })
})

describe('Search loading and errors', () => {
  it('shows a loading state while the filter options load', () => {
    getFilterOptions.mockReturnValue(new Promise(() => {}))

    renderSearch()

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Search and Filter')
    expect(screen.getByRole('status', { name: 'Loading filters' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
  })

  it('shows an error and retries the filter options', async () => {
    getFilterOptions
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(options)

    renderSearch()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('button', { name: 'Nasi Campur' })).toBeInTheDocument()
    expect(getFilterOptions).toHaveBeenCalledTimes(2)
  })
})
