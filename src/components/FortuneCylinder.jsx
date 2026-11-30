import { Lottie } from 'lottie-react'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import animation from '../assets/fortune-cylinder.json'
import '../styles/index.css'
import './FortuneCylinder.css'

const LAST_FRAME = animation.op - 1

/**
 * The cylinder: an animation that plays once per roll, inside a button, with the label
 * under it. A new `rollId` restarts the animation from the first frame; with `reduced`
 * it jumps to the last frame instead. `children` replace the label.
 */
export default function FortuneCylinder({ rollId = 0, reduced = false, disabled = false, onRoll, buttonRef, children }) {
  const handle = useRef(null)
  const ready = useRef(false)
  const pending = useRef(false)
  const reducedRef = useRef(reduced)

  const start = useCallback(() => {
    const player = handle.current
    if (!player) return
    if (reducedRef.current) {
      player.seek({ frame: LAST_FRAME })
      return
    }
    player.seek({ frame: 0 })
    player.play()
  }, [])

  const subscriptions = useMemo(() => ({
    ready: () => {
      ready.current = true
      if (pending.current) {
        pending.current = false
        start()
      }
    },
  }), [start])

  useEffect(() => {
    reducedRef.current = reduced
    if (rollId === 0) return
    if (ready.current) start()
    else pending.current = true
  }, [rollId, reduced, start])

  return (
    <div className="fortune-cylinder">
      <button
        type="button"
        className="fortune-cylinder__button"
        ref={buttonRef}
        aria-label="Tap the cylinder to roll"
        aria-disabled={disabled}
        onClick={() => {
          if (!disabled) onRoll?.()
        }}
      >
        <Lottie
          as="span"
          className="fortune-cylinder__animation"
          src={animation}
          loop={false}
          autoplay={false}
          lottieRef={handle}
          subscriptions={subscriptions}
        />
      </button>
      <div className="fortune-cylinder__below">
        {children ?? <p className="fortune-cylinder__label">Tap the Cylinder</p>}
      </div>
    </div>
  )
}
