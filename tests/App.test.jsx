import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../src/App.jsx'

describe('App', () => {
  it('renders the app name and tagline', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'MANE?' })).toBeInTheDocument()
    expect(
      screen.getByText('Where to eat near UTM, decided in seconds.'),
    ).toBeInTheDocument()
  })
})
