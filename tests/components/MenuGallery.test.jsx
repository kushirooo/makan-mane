import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import MenuGallery from '../../src/components/MenuGallery.jsx'

const IMAGES = [
  { id: 1, image_path: 'restaurants/1/menu-1.webp', sort_order: 1 },
  { id: 2, image_path: 'restaurants/1/menu-2.webp', sort_order: 2 },
  { id: 3, image_path: 'restaurants/1/menu-3.webp', sort_order: 3 },
]

function openViewer(index = 0) {
  const view = render(<MenuGallery images={IMAGES} name="Restoran Rafi" />)

  const thumbnails = screen.getAllByRole('button', { name: /Open menu photo/ })
  const thumbnail = thumbnails[index]
  thumbnail.focus()
  fireEvent.click(thumbnail)

  return { ...view, thumbnails, thumbnail, dialog: screen.getByRole('dialog') }
}

afterEach(() => {
  document.body.style.overflow = ''
})

describe('MenuGallery', () => {
  it('shows one thumbnail for each menu image', () => {
    render(<MenuGallery images={IMAGES} name="Restoran Rafi" />)

    expect(screen.getAllByRole('button', { name: /Open menu photo/ })).toHaveLength(3)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders nothing without images', () => {
    const { container } = render(<MenuGallery images={[]} name="Restoran Rafi" />)

    expect(container).toBeEmptyDOMElement()
  })

  it('opens a modal viewer and moves focus into it', () => {
    const { dialog } = openViewer()

    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    expect(within(dialog).getByText('1 / 3')).toBeInTheDocument()
  })

  it('closes with Escape and restores focus to the thumbnail', () => {
    const { thumbnail } = openViewer()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(thumbnail).toHaveFocus()
  })

  it('locks body scroll while open and restores it after closing', () => {
    document.body.style.overflow = 'scroll'

    openViewer()

    expect(document.body.style.overflow).toBe('hidden')

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(document.body.style.overflow).toBe('scroll')
  })

  it('makes the page behind inert and hidden while open', () => {
    const { container } = openViewer()

    expect(container).toHaveAttribute('inert')
    expect(container).toHaveAttribute('aria-hidden', 'true')

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(container).not.toHaveAttribute('inert')
    expect(container).not.toHaveAttribute('aria-hidden')
  })

  it('steps between images with the previous and next buttons', () => {
    openViewer()

    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }))
    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.getByAltText('Menu photo 2 of 3')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }))
    expect(screen.getByText('3 / 3')).toBeInTheDocument()
    expect(screen.getByAltText('Menu photo 3 of 3')).toBeInTheDocument()
  })

  it('steps between images with a horizontal swipe', () => {
    openViewer()
    const image = screen.getByAltText('Menu photo 1 of 3')

    fireEvent.touchStart(image, { touches: [{ clientX: 300 }] })
    fireEvent.touchEnd(image, { changedTouches: [{ clientX: 100 }] })

    expect(screen.getByText('2 / 3')).toBeInTheDocument()
    expect(screen.getByAltText('Menu photo 2 of 3')).toBeInTheDocument()
  })

  it('does not change photo on a swipe while zoomed, but the arrows still work', () => {
    openViewer()
    const image = screen.getByAltText('Menu photo 1 of 3')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    fireEvent.touchStart(image, { touches: [{ clientX: 300 }] })
    fireEvent.touchEnd(image, { changedTouches: [{ clientX: 100 }] })

    expect(screen.getByText('1 / 3')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }))

    expect(screen.getByText('2 / 3')).toBeInTheDocument()
  })

  it('zooms with the plus and minus buttons and resets per image', () => {
    openViewer()
    const image = () => screen.getByAltText('Menu photo 1 of 3')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(image()).toHaveStyle('width: 150%')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(image()).toHaveStyle('width: 200%')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(image()).toHaveStyle('width: 150%')

    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }))
    expect(image()).toHaveStyle('width: 100%')
  })

  it('marks the zoom buttons as disabled at their limits without dropping focus', () => {
    openViewer()
    const zoomOut = screen.getByRole('button', { name: 'Zoom out' })
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })

    expect(zoomOut).toHaveAttribute('aria-disabled', 'true')
    expect(zoomIn).toHaveAttribute('aria-disabled', 'false')

    for (let step = 0; step < 4; step += 1) fireEvent.click(zoomIn)

    expect(zoomIn).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByAltText('Menu photo 1 of 3')).toHaveStyle('width: 300%')

    fireEvent.click(zoomIn)
    expect(screen.getByAltText('Menu photo 1 of 3')).toHaveStyle('width: 300%')

    zoomIn.focus()
    fireEvent.keyDown(document, { key: 'Tab' })

    expect(document.querySelector('[role="dialog"]')).toContainElement(document.activeElement)
  })

  it('pulls focus back into the dialog when Tab starts outside it', () => {
    const { thumbnail } = openViewer()

    thumbnail.focus()
    fireEvent.keyDown(document, { key: 'Tab' })

    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('zooms on a double tap', () => {
    openViewer()
    const image = screen.getByAltText('Menu photo 1 of 3')

    fireEvent.doubleClick(image)
    expect(image).toHaveStyle('width: 200%')

    fireEvent.doubleClick(image)
    expect(image).toHaveStyle('width: 100%')
  })

  it('keeps Tab inside the dialog and wraps at the end', () => {
    const { dialog } = openViewer()
    const buttons = within(dialog).getAllByRole('button')
    const last = buttons.at(-1)

    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })

    expect(buttons[0]).toHaveFocus()
  })

  it('wraps backwards from the first control to the last', () => {
    const { dialog } = openViewer()
    const buttons = within(dialog).getAllByRole('button')

    buttons[0].focus()
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })

    expect(buttons.at(-1)).toHaveFocus()
  })
})
