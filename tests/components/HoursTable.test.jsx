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

const row = (name) => screen.getByRole('row', { name: new RegExp(name) })

describe('HoursTable', () => {
  it('is collapsed by default and toggles with aria-expanded', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)

    const toggle = screen.getByRole('button', { name: /Operating Hours/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('table')).toBeInTheDocument()

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('lists Monday first through Sunday', () => {
    render(<HoursTable hours={HOURS} now={NOW} />)
    fireEvent.click(screen.getByRole('button', { name: /Operating Hours/ }))

    expect(screen.getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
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

    expect(within(row('Tuesday')).getByText('11:00 am – 3:00 pm, 6:00 pm – 10:00 pm')).toBeInTheDocument()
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
  })

  it('shows the open status and its dot', () => {
    const { container } = render(<HoursTable hours={HOURS} now={NOW} />)

    expect(screen.getByText('Open until - 5:00 pm')).toBeInTheDocument()
    expect(container.querySelector('.hours-table__dot--open')).toBeInTheDocument()
  })
})
