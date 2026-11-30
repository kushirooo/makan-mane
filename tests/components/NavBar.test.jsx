import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import NavBar from '../../src/components/NavBar.jsx'

function renderNav(path, onFortune = vi.fn()) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <NavBar onFortune={onFortune} />
    </MemoryRouter>,
  )
}

describe('NavBar', () => {
  it('renders Home and Saved links and the fortune button', () => {
    renderNav('/')

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Saved' })).toHaveAttribute('href', '/saved')
    expect(screen.getByRole('button', { name: 'Roll for a place' })).toBeInTheDocument()
  })

  it('marks Home active on the home route', () => {
    renderNav('/')

    const home = screen.getByRole('link', { name: 'Home' })
    const saved = screen.getByRole('link', { name: 'Saved' })
    expect(home).toHaveAttribute('aria-current', 'page')
    expect(home).toHaveClass('nav-bar__tab--active')
    expect(saved).not.toHaveAttribute('aria-current')
    expect(saved).not.toHaveClass('nav-bar__tab--active')
  })

  it('marks Saved active on the saved route', () => {
    renderNav('/saved')

    const home = screen.getByRole('link', { name: 'Home' })
    const saved = screen.getByRole('link', { name: 'Saved' })
    expect(saved).toHaveAttribute('aria-current', 'page')
    expect(saved).toHaveClass('nav-bar__tab--active')
    expect(home).not.toHaveAttribute('aria-current')
  })

  it('calls onFortune when the centre button is tapped', () => {
    const onFortune = vi.fn()
    renderNav('/', onFortune)

    fireEvent.click(screen.getByRole('button', { name: 'Roll for a place' }))

    expect(onFortune).toHaveBeenCalledTimes(1)
  })
})
