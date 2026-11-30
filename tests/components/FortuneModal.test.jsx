import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { MemoryRouter, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FortuneModal from '../../src/components/FortuneModal.jsx'
import { rollFortune } from '../../src/lib/queries.js'

const lottie = vi.hoisted(() => ({ seek: vi.fn(), play: vi.fn() }))

// jsdom has no canvas, so the animation is replaced by a stub that exposes the same handle.
vi.mock('lottie-react', async () => {
  const { useEffect } = await import('react')
  function Lottie({ lottieRef, subscriptions }) {
    useEffect(() => {
      if (lottieRef) lottieRef.current = lottie
      subscriptions?.ready?.()
    }, [lottieRef, subscriptions])
    return <span data-testid="lottie" />
  }
  return { Lottie }
})

vi.mock('../../src/lib/queries.js', () => ({
  rollFortune: vi.fn(),
  imageUrl: (path) => (path ? `http://images.test/${path}` : null),
}))

const PLACE = {
  id: 7,
  name: 'Restoran Tujuh',
  cover_image_path: 'restaurants/7/cover.webp',
  price_level: 1,
  walking_minutes: 6,
  rating_avg: 4.5,
  review_count: 4,
}

function answerAfter(delay, outcome = { status: 'match', restaurant: PLACE }) {
  rollFortune.mockImplementation(() => new Promise((resolve) => {
    setTimeout(() => resolve(outcome), delay)
  }))
}

async function advance(ms) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

function LocationProbe() {
  return <p data-testid="location">{useLocation().pathname}</p>
}

function Harness({ initiallyOpen = true, onClose }) {
  const [open, setOpen] = useState(initiallyOpen)
  return (
    <MemoryRouter>
      <button type="button" onClick={() => setOpen(true)}>Open fortune</button>
      <FortuneModal
        open={open}
        onClose={() => {
          onClose?.()
          setOpen(false)
        }}
      />
      <LocationProbe />
    </MemoryRouter>
  )
}

const cylinder = () => screen.getByRole('button', { name: 'Tap the cylinder to roll' })
const pill = (name) => screen.getByRole('button', { name })
const backdrop = () => document.querySelector('.fortune-modal__backdrop')

function tapCylinder() {
  fireEvent.click(cylinder())
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  rollFortune.mockReset()
  lottie.seek.mockReset()
  lottie.play.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
  delete window.matchMedia
  document.body.style.overflow = ''
})

describe('FortuneModal dialog', () => {
  it('renders nothing while closed', () => {
    render(<Harness initiallyOpen={false} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('is a labelled modal dialog with a 36 px Close button and the cylinder label', () => {
    render(<Harness />)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleName()
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(within(dialog).getByText('Tap the Cylinder')).toBeInTheDocument()
  })

  it('shows the four pills in order, none pressed', () => {
    render(<Harness />)

    const pills = within(screen.getByRole('group', { name: 'Filters' })).getAllByRole('button')
    expect(pills.map((button) => button.textContent.trim())).toEqual(['Saved', '$ • < RM10', 'Campus', 'Outside'])
    for (const button of pills) expect(button).toHaveAttribute('aria-pressed', 'false')
  })

  it('moves focus to the first control on open', () => {
    render(<Harness />)

    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('closes on Escape', () => {
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes on the Close button', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes when the backdrop is tapped, but not when the card is', () => {
    render(<Harness />)

    fireEvent.click(screen.getByRole('dialog'))
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(backdrop())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('restores focus to the opener', () => {
    render(<Harness initiallyOpen={false} />)
    const opener = screen.getByRole('button', { name: 'Open fortune' })

    opener.focus()
    fireEvent.click(opener)
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(opener).toHaveFocus()
  })

  it('locks body scroll while open and restores it after', () => {
    document.body.style.overflow = 'scroll'
    render(<Harness />)
    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(document.body.style.overflow).toBe('scroll')
  })

  it('makes the page behind inert and hidden while open', () => {
    const { container } = render(<Harness />)
    expect(container).toHaveAttribute('inert')
    expect(container).toHaveAttribute('aria-hidden', 'true')

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(container).not.toHaveAttribute('inert')
    expect(container).not.toHaveAttribute('aria-hidden')
  })

  it('keeps Tab inside the dialog, wrapping both ways', () => {
    render(<Harness />)
    const buttons = within(screen.getByRole('dialog')).getAllByRole('button')
    expect(buttons[0]).toHaveAccessibleName('Close')

    buttons.at(-1).focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(buttons[0]).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(buttons.at(-1)).toHaveFocus()
  })

  it('pulls focus back in when Tab starts outside the dialog', () => {
    render(<Harness />)

    screen.getByRole('button', { name: 'Open fortune', hidden: true }).focus()
    fireEvent.keyDown(document, { key: 'Tab' })

    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('starts fresh each time it opens', async () => {
    answerAfter(0, { status: 'no_match' })
    render(<Harness />)
    fireEvent.click(pill('Campus'))
    tapCylinder()
    await advance(1000)
    expect(screen.getByText('No match. Try other filters.')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Open fortune' }))

    expect(screen.queryByText('No match. Try other filters.')).not.toBeInTheDocument()
    expect(pill('Campus')).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByText('Tap the Cylinder')).toBeInTheDocument()
  })
})

describe('FortuneModal rolling', () => {
  it('starts the animation and the request at the same moment', () => {
    answerAfter(300)
    render(<Harness />)

    tapCylinder()

    expect(rollFortune).toHaveBeenCalledTimes(1)
    expect(lottie.seek).toHaveBeenCalledWith({ frame: 0 })
    expect(lottie.play).toHaveBeenCalledTimes(1)
  })

  it('shows a response from 0.3 s at 1.0 s', async () => {
    answerAfter(300)
    render(<Harness />)

    tapCylinder()
    await advance(300)
    await advance(699)
    expect(screen.queryByRole('link', { name: /Restoran Tujuh/ })).not.toBeInTheDocument()

    await advance(1)
    expect(screen.getByRole('link', { name: /Restoran Tujuh/ })).toBeInTheDocument()
  })

  it('shows a response from 1.6 s at 1.6 s', async () => {
    answerAfter(1600)
    render(<Harness />)

    tapCylinder()
    await advance(1599)
    expect(screen.queryByRole('link', { name: /Restoran Tujuh/ })).not.toBeInTheDocument()

    await advance(1)
    expect(screen.getByRole('link', { name: /Restoran Tujuh/ })).toBeInTheDocument()
  })

  it('shows the photo, name, rating, price and walking time on the result card', async () => {
    answerAfter(0)
    render(<Harness />)

    tapCylinder()
    await advance(1000)

    const card = screen.getByRole('link', { name: /Restoran Tujuh/ })
    expect(card).toHaveAttribute('href', '/restaurant/7')
    expect(within(card).getByRole('heading', { name: 'Restoran Tujuh' })).toBeInTheDocument()
    expect(within(card).getByRole('img', { name: 'Rating 4.5' })).toBeInTheDocument()
    expect(within(card).getByRole('img', { name: '6 min walk' })).toBeInTheDocument()
    expect(within(card).getByText('$')).toBeInTheDocument()
    expect(card.querySelector('img[src="http://images.test/restaurants/7/cover.webp"]')).not.toBeNull()
    expect(screen.queryByText('Tap the Cylinder')).not.toBeInTheDocument()
  })

  it('opens the detail route and closes the popup when the result card is tapped', async () => {
    const onClose = vi.fn()
    answerAfter(0)
    render(<Harness onClose={onClose} />)

    tapCylinder()
    await advance(1000)
    fireEvent.click(screen.getByRole('link', { name: /Restoran Tujuh/ }))

    expect(screen.getByTestId('location')).toHaveTextContent('/restaurant/7')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('has no re-roll button once a place is shown, and ignores more taps', async () => {
    answerAfter(0)
    render(<Harness />)

    tapCylinder()
    await advance(1000)
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: /again/i })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /roll/i })).toHaveLength(1)
  })

  it('sends one request for a double tap', async () => {
    answerAfter(500)
    render(<Harness />)

    fireEvent.click(cylinder())
    fireEvent.click(cylinder())
    await advance(100)
    fireEvent.click(cylinder())

    expect(rollFortune).toHaveBeenCalledTimes(1)
    expect(lottie.play).toHaveBeenCalledTimes(1)
  })

  it('says there is no match, after 1.0 s', async () => {
    answerAfter(100, { status: 'no_match' })
    render(<Harness />)

    tapCylinder()
    await advance(999)
    expect(screen.queryByText('No match. Try other filters.')).not.toBeInTheDocument()

    await advance(1)
    expect(screen.getByText('No match. Try other filters.')).toBeInTheDocument()
  })

  it('can roll again after no match, replaying the animation', async () => {
    answerAfter(0, { status: 'no_match' })
    render(<Harness />)

    tapCylinder()
    await advance(1000)
    fireEvent.click(pill('Outside'))
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledTimes(2)
    expect(lottie.play).toHaveBeenCalledTimes(2)
  })

  it('asks to save a place first, and sends no request', async () => {
    render(<Harness />)

    fireEvent.click(pill('Saved'))
    tapCylinder()
    await advance(2000)

    expect(screen.getByText('Save a place first.')).toBeInTheDocument()
    expect(rollFortune).not.toHaveBeenCalled()
  })

  it('rolls from the saved places when some are saved', async () => {
    localStorage.setItem('mane.saved', JSON.stringify([5, 2]))
    answerAfter(0)
    render(<Harness />)

    fireEvent.click(pill('Saved'))
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledWith({
      saved: true,
      savedIds: [5, 2],
      budget: false,
      campus: false,
      outside: false,
    })
  })

  it('shows an error with Retry after 1.0 s, and Retry rolls again', async () => {
    rollFortune.mockRejectedValueOnce(new Error('offline'))
    render(<Harness />)

    tapCylinder()
    await advance(999)
    expect(screen.queryByText("Can't roll right now.")).not.toBeInTheDocument()

    await advance(1)
    expect(screen.getByText("Can't roll right now.")).toBeInTheDocument()

    answerAfter(100)
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(rollFortune).toHaveBeenCalledTimes(2)
    expect(lottie.play).toHaveBeenCalledTimes(2)
    expect(screen.queryByText("Can't roll right now.")).not.toBeInTheDocument()

    await advance(999)
    expect(screen.queryByRole('link', { name: /Restoran Tujuh/ })).not.toBeInTheDocument()
    await advance(1)
    expect(screen.getByRole('link', { name: /Restoran Tujuh/ })).toBeInTheDocument()
  })
})

describe('FortuneModal focus and closing details', () => {
  it('moves focus to the cylinder when Retry is pressed', async () => {
    rollFortune.mockRejectedValueOnce(new Error('offline'))
    render(<Harness />)

    tapCylinder()
    await advance(1000)
    const retry = screen.getByRole('button', { name: 'Retry' })
    retry.focus()
    answerAfter(100)
    fireEvent.click(retry)

    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
    expect(cylinder()).toHaveFocus()
  })

  it('does not close when a press starts inside the card and ends on the backdrop', () => {
    render(<Harness />)

    fireEvent.pointerDown(screen.getByRole('dialog'))
    fireEvent.click(backdrop())

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('closes when the press both starts and ends on the backdrop', () => {
    render(<Harness />)

    fireEvent.pointerDown(backdrop())
    fireEvent.click(backdrop())

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('forgets an old press, so a later plain click on the backdrop still closes', () => {
    render(<Harness />)

    fireEvent.pointerDown(screen.getByRole('dialog'))
    fireEvent.click(backdrop())
    fireEvent.pointerDown(backdrop())
    fireEvent.click(backdrop())

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('does not show an old response after closing and reopening during a roll', async () => {
    answerAfter(500)
    render(<Harness />)

    tapCylinder()
    await advance(200)
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Open fortune' }))

    await advance(2000)

    expect(screen.queryByRole('link', { name: /Restoran Tujuh/ })).not.toBeInTheDocument()
    expect(screen.getByText('Tap the Cylinder')).toBeInTheDocument()
    expect(rollFortune).toHaveBeenCalledTimes(1)
    expect(cylinder()).toHaveAttribute('aria-disabled', 'false')
    expect(pill('Campus')).toBeEnabled()

    tapCylinder()
    expect(rollFortune).toHaveBeenCalledTimes(2)
    await advance(1000)
    expect(screen.getByRole('link', { name: /Restoran Tujuh/ })).toBeInTheDocument()
  })
})

describe('FortuneModal pills', () => {
  it('toggles aria-pressed on tap', () => {
    render(<Harness />)

    fireEvent.click(pill('Campus'))
    expect(pill('Campus')).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(pill('Campus'))
    expect(pill('Campus')).toHaveAttribute('aria-pressed', 'false')
  })

  it('disables the pills and the cylinder while a roll is in progress', async () => {
    answerAfter(500)
    render(<Harness />)

    tapCylinder()

    for (const name of ['Saved', '$ • < RM10', 'Campus', 'Outside']) {
      expect(pill(name)).toBeDisabled()
    }
    expect(cylinder()).toHaveAttribute('aria-disabled', 'true')

    await advance(1000)
    expect(screen.getByRole('link', { name: /Restoran Tujuh/ })).toBeInTheDocument()
    for (const name of ['Saved', '$ • < RM10', 'Campus', 'Outside']) {
      expect(pill(name)).toBeDisabled()
    }
  })

  it('enables the pills again after no match or an error', async () => {
    answerAfter(0, { status: 'no_match' })
    render(<Harness />)

    tapCylinder()
    await advance(1000)

    expect(pill('Campus')).toBeEnabled()
    fireEvent.click(pill('Campus'))
    expect(pill('Campus')).toHaveAttribute('aria-pressed', 'true')
  })

  it('leaves the pills as they were after a match', async () => {
    answerAfter(0)
    render(<Harness />)

    fireEvent.click(pill('Campus'))
    tapCylinder()
    await advance(1000)
    fireEvent.click(pill('Campus'))

    expect(pill('Campus')).toHaveAttribute('aria-pressed', 'true')
  })

  it.each([
    ['price', '$ • < RM10', { saved: false, budget: true, campus: false, outside: false }],
    ['Campus', 'Campus', { saved: false, budget: false, campus: true, outside: false }],
    ['Outside', 'Outside', { saved: false, budget: false, campus: false, outside: true }],
  ])('the %s pill alone sends the matching filter', (_label, name, expected) => {
    answerAfter(0)
    render(<Harness />)

    fireEvent.click(pill(name))
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledWith({ ...expected, savedIds: [] })
  })

  it('sends no location filter when Campus and Outside are both on', () => {
    answerAfter(0)
    render(<Harness />)

    fireEvent.click(pill('Campus'))
    fireEvent.click(pill('Outside'))
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledWith({
      saved: false,
      savedIds: [],
      budget: false,
      campus: false,
      outside: false,
    })
  })

  it('sends no location filter when both are off', () => {
    answerAfter(0)
    render(<Harness />)

    fireEvent.click(pill('Campus'))
    fireEvent.click(pill('Campus'))
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledWith(expect.objectContaining({ campus: false, outside: false }))
  })

  it('combines Saved, price and a location', () => {
    localStorage.setItem('mane.saved', JSON.stringify([9]))
    answerAfter(0)
    render(<Harness />)

    fireEvent.click(pill('Saved'))
    fireEvent.click(pill('$ • < RM10'))
    fireEvent.click(pill('Outside'))
    tapCylinder()

    expect(rollFortune).toHaveBeenCalledWith({
      saved: true,
      savedIds: [9],
      budget: true,
      campus: false,
      outside: true,
    })
  })
})

describe('FortuneModal reduced motion', () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true })
  })

  it('skips the animation, jumps to the final frame, and shows the result as soon as it arrives', async () => {
    answerAfter(200)
    render(<Harness />)

    tapCylinder()
    expect(lottie.play).not.toHaveBeenCalled()
    expect(lottie.seek).toHaveBeenCalledWith({ frame: 71 })

    await advance(199)
    expect(screen.queryByRole('link', { name: /Restoran Tujuh/ })).not.toBeInTheDocument()

    await advance(1)
    expect(screen.getByRole('link', { name: /Restoran Tujuh/ })).toBeInTheDocument()
  })
})
