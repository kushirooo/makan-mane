import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Button from '../../src/components/Button.jsx'

describe('Button', () => {
  it('renders the primary variant by default', () => {
    render(<Button>Search →</Button>)

    const button = screen.getByRole('button', { name: 'Search →' })
    expect(button).toHaveClass('button', 'button--primary')
    expect(button).toHaveAttribute('type', 'button')
  })

  it('renders the secondary variant', () => {
    render(<Button variant="secondary">Reset</Button>)

    expect(screen.getByRole('button', { name: 'Reset' })).toHaveClass('button', 'button--secondary')
  })

  it('calls onClick when tapped', () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Add a Review</Button>)

    fireEvent.click(screen.getByRole('button', { name: 'Add a Review' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('does not call onClick while disabled', () => {
    const onClick = vi.fn()
    render(<Button disabled onClick={onClick}>Send</Button>)

    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(onClick).not.toHaveBeenCalled()
  })
})
