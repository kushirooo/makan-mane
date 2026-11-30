import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Chip from '../../src/components/Chip.jsx'

describe('Chip', () => {
  it('renders the unselected state by default', () => {
    render(<Chip>Nasi Campur</Chip>)

    const chip = screen.getByRole('button', { name: 'Nasi Campur' })
    expect(chip).toHaveClass('chip')
    expect(chip).not.toHaveClass('chip--selected')
    expect(chip).toHaveAttribute('aria-pressed', 'false')
  })

  it('renders the selected state', () => {
    render(<Chip selected>Tomyam</Chip>)

    const chip = screen.getByRole('button', { name: 'Tomyam' })
    expect(chip).toHaveClass('chip', 'chip--selected')
    expect(chip).toHaveAttribute('aria-pressed', 'true')
  })

  it('calls onClick when tapped', () => {
    const onClick = vi.fn()
    render(<Chip onClick={onClick}>KTR</Chip>)

    fireEvent.click(screen.getByRole('button', { name: 'KTR' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
