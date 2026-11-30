import { useRef } from 'react'
import '../styles/index.css'
import { StarIcon } from './icons.jsx'
import './StarInput.css'

const STARS = [1, 2, 3, 4, 5]
const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

/** Five tappable stars. `value` is 1 to 5, or null before a star is picked. */
export default function StarInput({ value = null, onChange, disabled = false, label = 'Rating' }) {
  const refs = useRef([])

  function choose(star) {
    onChange?.(star)
    refs.current[star - 1]?.focus()
  }

  function onKeyDown(event, star) {
    let next = null
    if (event.key in STEP) next = ((star - 1 + STEP[event.key] + 5) % 5) + 1
    else if (event.key === 'Home') next = 1
    else if (event.key === 'End') next = 5
    if (next === null) return
    event.preventDefault()
    choose(next)
  }

  // One star sits in the tab order: the chosen one, or the first while nothing is chosen.
  const tabStop = value ?? 1

  return (
    <div className="star-input" role="radiogroup" aria-label={label}>
      {STARS.map((star) => (
        <button
          key={star}
          ref={(node) => { refs.current[star - 1] = node }}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} star${star === 1 ? '' : 's'}`}
          className={`star-input__star${value !== null && star <= value ? ' star-input__star--filled' : ''}`}
          tabIndex={star === tabStop ? 0 : -1}
          disabled={disabled}
          onClick={() => choose(star)}
          onKeyDown={(event) => onKeyDown(event, star)}
        >
          <StarIcon size={32} />
        </button>
      ))}
    </div>
  )
}
