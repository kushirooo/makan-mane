import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FortuneCylinder from '../../src/components/FortuneCylinder.jsx'

const lottie = vi.hoisted(() => ({ seek: vi.fn(), play: vi.fn(), props: null, ready: true }))

vi.mock('lottie-react', async () => {
  const { useEffect } = await import('react')
  function Lottie(props) {
    lottie.props = props
    const { lottieRef, subscriptions } = props
    useEffect(() => {
      if (lottieRef) lottieRef.current = lottie
      if (lottie.ready) subscriptions?.ready?.()
    }, [lottieRef, subscriptions])
    return <span data-testid="lottie" />
  }
  return { Lottie }
})

beforeEach(() => {
  lottie.seek.mockReset()
  lottie.play.mockReset()
  lottie.props = null
  lottie.ready = true
})

describe('FortuneCylinder', () => {
  it('is a button named for its action, with the label under it', () => {
    render(<FortuneCylinder rollId={0} onRoll={() => {}} />)

    expect(screen.getByRole('button', { name: 'Tap the cylinder to roll' })).toBeInTheDocument()
    expect(screen.getByText('Tap the Cylinder')).toBeInTheDocument()
  })

  it('plays the file once, and only when told to', () => {
    render(<FortuneCylinder rollId={0} onRoll={() => {}} />)

    expect(lottie.props.loop).toBe(false)
    expect(lottie.props.autoplay).toBe(false)
    expect(lottie.props.src).toEqual(expect.objectContaining({ w: 512, h: 512, fr: 60 }))
    expect(lottie.play).not.toHaveBeenCalled()
  })

  it('calls onRoll on a tap', () => {
    const onRoll = vi.fn()
    render(<FortuneCylinder rollId={0} onRoll={onRoll} />)

    fireEvent.click(screen.getByRole('button', { name: 'Tap the cylinder to roll' }))

    expect(onRoll).toHaveBeenCalledTimes(1)
  })

  it('ignores taps while disabled, and says so', () => {
    const onRoll = vi.fn()
    render(<FortuneCylinder rollId={1} disabled onRoll={onRoll} />)
    const button = screen.getByRole('button', { name: 'Tap the cylinder to roll' })

    fireEvent.click(button)

    expect(onRoll).not.toHaveBeenCalled()
    expect(button).toHaveAttribute('aria-disabled', 'true')
  })

  it('restarts from the first frame each time the roll number changes', () => {
    const { rerender } = render(<FortuneCylinder rollId={0} onRoll={() => {}} />)

    rerender(<FortuneCylinder rollId={1} onRoll={() => {}} />)
    expect(lottie.seek).toHaveBeenLastCalledWith({ frame: 0 })
    expect(lottie.play).toHaveBeenCalledTimes(1)

    rerender(<FortuneCylinder rollId={2} onRoll={() => {}} />)
    expect(lottie.play).toHaveBeenCalledTimes(2)
  })

  it('shows the final frame instead of playing when motion is reduced', () => {
    const { rerender } = render(<FortuneCylinder rollId={0} reduced onRoll={() => {}} />)

    rerender(<FortuneCylinder rollId={1} reduced onRoll={() => {}} />)

    expect(lottie.seek).toHaveBeenLastCalledWith({ frame: 71 })
    expect(lottie.play).not.toHaveBeenCalled()
  })

  it('waits for the animation to load before starting it', () => {
    lottie.ready = false
    const { rerender } = render(<FortuneCylinder rollId={0} onRoll={() => {}} />)

    rerender(<FortuneCylinder rollId={1} onRoll={() => {}} />)
    expect(lottie.play).not.toHaveBeenCalled()

    lottie.props.subscriptions.ready()
    expect(lottie.play).toHaveBeenCalledTimes(1)
  })

  it('shows its own content in place of the label when given', () => {
    render(<FortuneCylinder rollId={0} onRoll={() => {}}><p>Elsewhere</p></FortuneCylinder>)

    expect(screen.getByText('Elsewhere')).toBeInTheDocument()
    expect(screen.queryByText('Tap the Cylinder')).not.toBeInTheDocument()
  })
})
