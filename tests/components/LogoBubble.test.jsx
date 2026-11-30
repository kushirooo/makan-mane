import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import LogoBubble from '../../src/components/LogoBubble.jsx'

describe('LogoBubble', () => {
  it('shows the lower-case word mark with an orange question mark', () => {
    render(<LogoBubble />)

    const logo = screen.getByRole('img', { name: 'MANE?' })
    expect(logo).toHaveTextContent('mane?')
    expect(logo.querySelector('.logo-bubble__mark')).toHaveTextContent('?')
  })

  it('passes extra class names through', () => {
    render(<LogoBubble className="extra" />)

    expect(screen.getByRole('img', { name: 'MANE?' })).toHaveClass('logo-bubble', 'extra')
  })
})
