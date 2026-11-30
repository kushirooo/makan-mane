import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import RatingPill from '../../src/components/RatingPill.jsx'
import WalkPill from '../../src/components/WalkPill.jsx'

describe('RatingPill', () => {
  it('shows the average with one decimal and a star', () => {
    const { container } = render(<RatingPill rating={4.5} reviewCount={12} />)

    expect(screen.getByText('4.5')).toBeInTheDocument()
    expect(container.querySelector('.rating-pill')).toBeInTheDocument()
    expect(container.querySelector('svg')).toBeInTheDocument()
  })

  it('rounds to one decimal', () => {
    render(<RatingPill rating={4.56} reviewCount={3} />)

    expect(screen.getByText('4.6')).toBeInTheDocument()
  })

  it('shows New when there are no approved reviews', () => {
    render(<RatingPill rating={null} reviewCount={0} />)

    expect(screen.getByText('New')).toBeInTheDocument()
  })

  it('shows New when the review count is missing', () => {
    render(<RatingPill rating={4.5} />)

    expect(screen.getByText('New')).toBeInTheDocument()
  })
})

describe('WalkPill', () => {
  it('shows the walking minutes', () => {
    render(<WalkPill minutes={5} />)

    expect(screen.getByText('5 min')).toBeInTheDocument()
  })

  it('renders nothing when the walking time is null or undefined', () => {
    const { container, rerender } = render(<WalkPill minutes={null} />)
    expect(container).toBeEmptyDOMElement()

    rerender(<WalkPill minutes={undefined} />)
    expect(container).toBeEmptyDOMElement()
  })
})
