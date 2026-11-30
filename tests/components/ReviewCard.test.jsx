import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import ReviewCard from '../../src/components/ReviewCard.jsx'

const css = readFileSync('src/components/ReviewCard.css', 'utf8')

const review = {
  id: 1,
  username: 'Aina',
  rating: 4,
  body: 'Sedap dan murah.',
  created_at: '2026-11-26T20:00:00+00:00',
}

describe('ReviewCard', () => {
  it('shows the name, stars, text and date', () => {
    render(<ReviewCard review={review} />)

    expect(screen.getByText('Aina')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '4 out of 5 stars' })).toBeInTheDocument()
    expect(screen.getByText('Sedap dan murah.')).toBeInTheDocument()
    expect(screen.getByText('27/11/2026')).toBeInTheDocument()
  })

  it('shows the date in Malaysia time, not the viewer time zone', () => {
    // 20:00 UTC on 26 November is already the 27th in Kuala Lumpur.
    const { rerender } = render(<ReviewCard review={review} />)
    expect(screen.getByText('27/11/2026')).toBeInTheDocument()

    // 15:59 UTC is 23:59 the same day; 16:00 UTC is midnight of the next day.
    rerender(<ReviewCard review={{ ...review, created_at: '2026-12-31T15:59:00Z' }} />)
    expect(screen.getByText('31/12/2026')).toBeInTheDocument()
    rerender(<ReviewCard review={{ ...review, created_at: '2026-12-31T16:00:00Z' }} />)
    expect(screen.getByText('01/01/2027')).toBeInTheDocument()
  })

  it('shows Anonymous when there is no name', () => {
    render(<ReviewCard review={{ ...review, username: null }} />)

    expect(screen.getByText('Anonymous')).toBeInTheDocument()
  })

  it('leaves out the text when the review has none', () => {
    const { container } = render(<ReviewCard review={{ ...review, body: null }} />)

    expect(container.querySelector('.review-card__body')).toBeNull()
  })

  it('uses a cream card and a 12px black 45% timestamp', () => {
    render(<ReviewCard review={review} />)

    const date = screen.getByText('27/11/2026')
    expect(date.tagName).toBe('TIME')
    expect(date).toHaveAttribute('datetime', review.created_at)
    expect(css).toMatch(/\.review-card\s*\{[^}]*background:\s*var\(--cream\)/)
    expect(css).toMatch(/\.review-card__date\s*\{[^}]*color:\s*var\(--timestamp\)[^}]*font-size:\s*12px/)
  })
})
