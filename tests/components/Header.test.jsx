import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Header from '../../src/components/Header.jsx'

describe('Header', () => {
  it('shows the brand logo in a centred banner', () => {
    render(<Header />)

    const header = screen.getByRole('banner')
    expect(header).toHaveClass('app-header')
    expect(within(header).getByRole('img', { name: 'MANE?' })).toBeInTheDocument()
  })
})
