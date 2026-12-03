import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import HoursTable from '../../src/components/HoursTable.jsx'

// Friday 27 November 2026, 12:30 in Malaysia.
const NOW = new Date('2026-11-27T12:30:00+08:00')

const HOURS = [
  { day: 1, opens: '00:00', closes: '00:00' },
  { day: 2, opens: '11:00', closes: '15:00' },
  { day: 2, opens: '18:00', closes: '22:00' },
  { day: 5, opens: '09:00', closes: '17:00' },
]

// One line per day: the day term and its slots, grouped in a row.
const term = (name) => screen.getAllByRole('term').find((dt) => dt.firstChild.textContent === name)
const row = (name) => term(name).closest('.hours-table__row')

describe('HoursTable', () => {
  it('is collapsed by default and toggles with aria-expanded', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)

    const toggle = screen.getByRole('button', { name: /Operating Hours/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('term')).toHaveLength(0)

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByRole('term')).toHaveLength(7)

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryAllByRole('term')).toHaveLength(0)
  })

  it('lists Monday first through Sunday', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: /Operating Hours/ }))

    expect(screen.getAllByRole('term').map((cell) => cell.firstChild.textContent)).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ])
  })

  it('shows every slot in a day and Closed for a day without hours', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: /Operating Hours/ }))

    expect(within(row('Tuesday')).getAllByRole('definition').map((slot) => slot.textContent)).toEqual([
      '11:00 am – 3:00 pm',
      '6:00 pm – 10:00 pm',
    ])
    expect(within(row('Wednesday')).getByText('Closed')).toBeInTheDocument()
    expect(within(row('Sunday')).getByText('Closed')).toBeInTheDocument()
  })

  it('shows a whole-day slot as Open 24 hours', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: /Operating Hours/ }))

    expect(within(row('Monday')).getByText('Open 24 hours')).toBeInTheDocument()
  })

  it('highlights today in Malaysia time', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: /Operating Hours/ }))

    expect(row('Friday')).toHaveClass('hours-table__row--today')
    expect(row('Thursday')).not.toHaveClass('hours-table__row--today')
    expect(term('Friday')).toHaveTextContent('Friday (today)')
  })

  it('uses a description list, not a table', () => {
    const { container } = render(<HoursTable hours={HOURS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: /Operating Hours/ }))

    expect(container.querySelector('table')).not.toBeInTheDocument()
    expect(container.querySelector('dl.hours-table__list')).toHaveAttribute('aria-label', 'Operating hours')
  })

  it('shows the open status and its dot', () => {
    const { container } = render(<HoursTable hours={HOURS} now={NOW} />)

    expect(screen.getByText('Open until - 5:00 pm')).toBeInTheDocument()
    expect(container.querySelector('.hours-table__dot--open')).toBeInTheDocument()
  })
})
