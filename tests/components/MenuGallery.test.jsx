import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import MenuGallery from '../../src/components/MenuGallery.jsx'

const IMAGES = [
  { id: 1, image_path: 'restaurants/1/menu-1.webp', sort_order: 1 },
  { id: 2, image_path: 'restaurants/1/menu-2.webp', sort_order: 2 },
  { id: 3, image_path: 'restaurants/1/menu-3.webp', sort_order: 3 },
]

function openViewer(index = 0) {
  render(<MenuGallery images={IMAGES} name="Restoran Rafi" />)

  const thumbnails = screen.getAllByRole('button', { name: /Open menu photo/ })
  const thumbnail = thumbnails[index]
  thumbnail.focus()
  fireEvent.click(thumbnail)

  return { thumbnails, thumbnail, dialog: screen.getByRole('dialog') }
}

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

  it('zooms with the plus and minus buttons and resets per image', () => {
    openViewer()
    const image = () => screen.getByAltText('Menu photo 1 of 3')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(image()).toHaveStyle('transform: scale(1.5)')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(image()).toHaveStyle('transform: scale(2)')

    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(image()).toHaveStyle('transform: scale(1.5)')

    fireEvent.click(screen.getByRole('button', { name: 'Next photo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }))
    expect(image()).toHaveStyle('transform: scale(1)')
  })

  it('zooms on a double tap', () => {
    openViewer()
    const image = screen.getByAltText('Menu photo 1 of 3')

    fireEvent.doubleClick(image)
    expect(image).toHaveStyle('transform: scale(2)')

    fireEvent.doubleClick(image)
    expect(image).toHaveStyle('transform: scale(1)')
  })

  it('keeps Tab inside the dialog and wraps at the end', () => {
    const { dialog } = openViewer()
    const buttons = within(dialog).getAllByRole('button')
    const last = buttons.at(-1)

    last.focus()
    fireEvent.keyDown(document, { key: 'Tab' })

    expect(buttons[0]).toHaveFocus()
  })
})
