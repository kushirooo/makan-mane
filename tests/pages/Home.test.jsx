import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import Home from '../../src/pages/Home.jsx'
import { getHome } from '../../src/lib/queries.js'

// Keep the real helpers so the cards can build image addresses, and stub only the call
// Home makes. No test here reaches the network.
vi.mock('../../src/lib/queries.js', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, getHome: vi.fn() }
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

function section(id, title, restaurants) {
  return { id, title, restaurants }
}

const sections = [
  section(1, 'Nak Dekat² Jer', [card(1, 'Restoran Satu'), card(2, 'Restoran Dua')]),
  section(2, 'Dalam Jelah', [card(3, 'Restoran Tiga')]),
]

function renderHome() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<p>Search screen</p>} />
          <Route path="/restaurant/:id" element={<p>Restaurant detail</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  getHome.mockReset()
})

describe('Home sections', () => {
  it('shows the sections in the order they are returned', async () => {
    getHome.mockResolvedValue(sections)

    renderHome()

    const headings = await screen.findAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Nak Dekat² Jer',
      'Dalam Jelah',
    ])

    const first = within(screen.getByRole('region', { name: 'Nak Dekat² Jer' }))
    expect(first.getByText('Restoran Satu')).toBeInTheDocument()
    expect(first.getByText('Restoran Dua')).toBeInTheDocument()

    const second = within(screen.getByRole('region', { name: 'Dalam Jelah' }))
    expect(second.getByText('Restoran Tiga')).toBeInTheDocument()
  })

  it('hides a section that has no places', async () => {
    getHome.mockResolvedValue([
      section(1, 'Nak Dekat² Jer', [card(1, 'Restoran Satu')]),
      section(2, 'Kosong', []),
      section(3, 'Murah² Pls', [card(2, 'Restoran Dua')]),
    ])

    renderHome()

    const headings = await screen.findAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Nak Dekat² Jer',
      'Murah² Pls',
    ])
    expect(screen.queryByText('Kosong')).not.toBeInTheDocument()
  })

  it('shows the empty state when every section is empty', async () => {
    getHome.mockResolvedValue([section(1, 'Kosong', [])])

    renderHome()

    expect(await screen.findByText('No places to show yet.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })
})

describe('Home states', () => {
  it('shows card skeletons while the sections load', () => {
    getHome.mockReturnValue(new Promise(() => {}))

    renderHome()

    expect(screen.getByRole('img', { name: 'MANE?' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ada idea tak\?/ })).toBeInTheDocument()
    expect(screen.getAllByRole('status', { name: 'Loading places' }).length).toBeGreaterThan(0)
  })

  it('shows an error and retries the query', async () => {
    getHome
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(sections)

    renderHome()

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('Restoran Satu')).toBeInTheDocument()
    expect(getHome).toHaveBeenCalledTimes(2)
  })
})

describe('Home navigation', () => {
  it('links each card to its restaurant detail route', async () => {
    getHome.mockResolvedValue([section(1, 'Nak Dekat² Jer', [card(7, 'Restoran Tujuh')])])

    renderHome()

    const link = await screen.findByRole('link', { name: /Restoran Tujuh/ })
    expect(link).toHaveAttribute('href', '/restaurant/7')

    fireEvent.click(link)

    expect(await screen.findByText('Restaurant detail')).toBeInTheDocument()
  })

  it('opens the search screen from the search bar', async () => {
    getHome.mockResolvedValue(sections)

    renderHome()

    fireEvent.click(screen.getByRole('button', { name: /Ada idea tak\?/ }))

    expect(await screen.findByText('Search screen')).toBeInTheDocument()
  })
})

describe('Home credit', () => {
  it('credits OpenStreetMap at the bottom of the page, in every state', async () => {
    getHome.mockResolvedValue(sections)

    renderHome()

    const link = screen.getByRole('link', { name: /OpenStreetMap contributors/ })
    expect(link).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link.closest('footer')).toBeInTheDocument()
    await screen.findByText('Nak Dekat² Jer')
    expect(link).toBeVisible()
  })
})
