import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import SearchBar from '../../src/components/SearchBar.jsx'

describe('SearchBar', () => {
  it('works as a link-like button when onClick is given', () => {
    const onClick = vi.fn()
    render(<SearchBar onClick={onClick} />)

    const trigger = screen.getByRole('button', { name: 'Search restaurants: Ada idea tak?' })
    expect(trigger).toHaveClass('search-bar', 'search-bar--button')
    expect(trigger).toHaveTextContent('Ada idea tak?')

    fireEvent.click(trigger)

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('keeps the visible hint in the button accessible name', () => {
    render(<SearchBar onClick={vi.fn()} placeholder="Nak repeat mane?" ariaLabel="Search saved places" />)

    expect(
      screen.getByRole('button', { name: 'Search saved places: Nak repeat mane?' }),
    ).toBeInTheDocument()
  })

  it('passes extra props to the button mode', () => {
    render(<SearchBar onClick={vi.fn()} data-testid="search-trigger" disabled />)

    const trigger = screen.getByTestId('search-trigger')
    expect(trigger).toBeDisabled()
    expect(trigger).toHaveClass('search-bar--button')
  })

  it('renders an input when no onClick is given', () => {
    render(<SearchBar ariaLabel="Search saved places" />)

    const input = screen.getByRole('searchbox', { name: 'Search saved places' })
    expect(input).toHaveAttribute('placeholder', 'Ada idea tak?')
    expect(input).toHaveClass('search-bar__input')
  })

  it('reports typed text', () => {
    const onChange = vi.fn()
    render(<SearchBar onChange={onChange} ariaLabel="Search restaurants" />)

    const input = screen.getByRole('searchbox', { name: 'Search restaurants' })
    fireEvent.change(input, { target: { value: 'nasi' } })

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(input).toHaveValue('nasi')
  })

  it('uses a custom hint while keeping the accessible name', () => {
    render(<SearchBar placeholder="Nak repeat mane?" ariaLabel="Search saved places" />)

    expect(screen.getByRole('searchbox', { name: 'Search saved places' })).toHaveAttribute(
      'placeholder',
      'Nak repeat mane?',
    )
  })

  it('shows the focused state while the input has focus', () => {
    const { container } = render(<SearchBar ariaLabel="Search restaurants" />)
    const wrapper = container.querySelector('.search-bar')
    const input = screen.getByRole('searchbox', { name: 'Search restaurants' })

    expect(wrapper).not.toHaveClass('search-bar--focused')
    fireEvent.focus(input)
    expect(wrapper).toHaveClass('search-bar--focused')
    fireEvent.blur(input)
    expect(wrapper).not.toHaveClass('search-bar--focused')
  })

  it('renders the white variant', () => {
    const { container } = render(<SearchBar variant="white" ariaLabel="Search restaurants" />)

    expect(container.querySelector('.search-bar')).toHaveClass('search-bar--white')
  })
})
