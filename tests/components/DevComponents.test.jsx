import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import DevComponents from '../../src/pages/DevComponents.jsx'

describe('DevComponents', () => {
  it('renders every component group inside a router', () => {
    render(
      <MemoryRouter initialEntries={['/dev/components']}>
        <DevComponents />
      </MemoryRouter>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Components' })).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: 'MANE?' }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Restoran/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('searchbox').length).toBeGreaterThan(0)
    expect(screen.getAllByRole('button', { name: /Search/ }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('status', { name: /Loading/ }).length).toBeGreaterThan(0)
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong.')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Home' })).toBeInTheDocument()
  })
})
