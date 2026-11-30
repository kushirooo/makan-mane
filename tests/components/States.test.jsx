import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import EmptyState from '../../src/components/EmptyState.jsx'
import ErrorState from '../../src/components/ErrorState.jsx'
import Skeleton from '../../src/components/Skeleton.jsx'

describe('Skeleton', () => {
  it('renders the compact card skeleton with a status label', () => {
    render(<Skeleton />)

    const status = screen.getByRole('status', { name: 'Loading' })
    expect(status).toHaveClass('skeleton', 'skeleton--compact')
  })

  it('renders the grid card skeleton', () => {
    render(<Skeleton variant="grid" label="Loading saved places" />)

    expect(screen.getByRole('status', { name: 'Loading saved places' })).toHaveClass('skeleton--grid')
  })
})

describe('EmptyState', () => {
  it('shows a short message', () => {
    render(<EmptyState message="No places to show yet." />)

    expect(screen.getByRole('status')).toHaveTextContent('No places to show yet.')
  })
})

describe('ErrorState', () => {
  it('shows the message and retries', () => {
    const onRetry = vi.fn()
    render(<ErrorState message="Something went wrong." onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})
