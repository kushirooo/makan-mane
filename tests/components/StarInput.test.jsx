import { fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import StarInput from '../../src/components/StarInput.jsx'

const css = readFileSync('src/components/StarInput.css', 'utf8')

function Controlled({ initial = null, onChange = () => {}, disabled = false }) {
  const [value, setValue] = useState(initial)
  return (
    <StarInput
      value={value}
      disabled={disabled}
      onChange={(next) => {
        onChange(next)
        setValue(next)
      }}
    />
  )
}

function radios() {
  return screen.getAllByRole('radio')
}

describe('StarInput', () => {
  it('is a radio group of five stars named 1 star to 5 stars', () => {
    render(<Controlled />)

    expect(screen.getByRole('radiogroup', { name: 'Rating' })).toBeInTheDocument()
    expect(radios().map((radio) => radio.getAttribute('aria-label'))).toEqual([
      '1 star',
      '2 stars',
      '3 stars',
      '4 stars',
      '5 stars',
    ])
    radios().forEach((radio) => expect(radio).toHaveAttribute('aria-checked', 'false'))
  })

  it('selects a star on tap and fills every star up to it', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.click(screen.getByRole('radio', { name: '4 stars' }))

    expect(onChange).toHaveBeenCalledWith(4)
    expect(screen.getByRole('radio', { name: '4 stars' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: '5 stars' })).toHaveAttribute('aria-checked', 'false')
    const filled = radios().map((radio) => radio.classList.contains('star-input__star--filled'))
    expect(filled).toEqual([true, true, true, true, false])
  })

  it('shows empty stars before a rating is picked', () => {
    render(<Controlled />)

    radios().forEach((radio) => expect(radio).not.toHaveClass('star-input__star--filled'))
  })

  it('keeps one star in the tab order', () => {
    const { unmount } = render(<Controlled />)
    expect(radios().map((radio) => radio.tabIndex)).toEqual([0, -1, -1, -1, -1])
    unmount()

    render(<Controlled initial={3} />)
    expect(radios().map((radio) => radio.tabIndex)).toEqual([-1, -1, 0, -1, -1])
  })

  it('moves and selects with the arrow keys, Home and End', () => {
    render(<Controlled />)

    radios()[0].focus()
    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' })
    expect(screen.getByRole('radio', { name: '2 stars' })).toHaveAttribute('aria-checked', 'true')
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '2 stars' }))

    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' })
    expect(screen.getByRole('radio', { name: '3 stars' })).toHaveAttribute('aria-checked', 'true')

    fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' })
    expect(screen.getByRole('radio', { name: '2 stars' })).toHaveAttribute('aria-checked', 'true')

    fireEvent.keyDown(document.activeElement, { key: 'End' })
    expect(screen.getByRole('radio', { name: '5 stars' })).toHaveAttribute('aria-checked', 'true')

    // Past the last star the choice wraps to the first, like a native radio group.
    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' })
    expect(screen.getByRole('radio', { name: '1 star' })).toHaveAttribute('aria-checked', 'true')

    fireEvent.keyDown(document.activeElement, { key: 'ArrowUp' })
    expect(screen.getByRole('radio', { name: '5 stars' })).toHaveAttribute('aria-checked', 'true')

    fireEvent.keyDown(document.activeElement, { key: 'Home' })
    expect(screen.getByRole('radio', { name: '1 star' })).toHaveAttribute('aria-checked', 'true')
  })

  it('leaves other keys alone', () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    radios()[0].focus()
    fireEvent.keyDown(document.activeElement, { key: 'a' })
    fireEvent.keyDown(document.activeElement, { key: 'Tab' })

    expect(onChange).not.toHaveBeenCalled()
  })

  it('does nothing while disabled', () => {
    const onChange = vi.fn()
    render(<Controlled disabled onChange={onChange} />)

    radios().forEach((radio) => expect(radio).toBeDisabled())
    fireEvent.click(radios()[2])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('gives every star a hit area of at least 44 by 44 pixels', () => {
    render(<Controlled />)

    radios().forEach((radio) => expect(radio).toHaveClass('star-input__star'))
    const rule = css.match(/\.star-input__star\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(rule).toMatch(/min-width:\s*44px/)
    expect(rule).toMatch(/min-height:\s*44px/)
  })
})
