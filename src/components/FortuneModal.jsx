import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { useFortune } from '../hooks/useFortune.js'
import { imageUrl } from '../lib/queries.js'
import '../styles/index.css'
import Button from './Button.jsx'
import Chip from './Chip.jsx'
import { priceSigns } from './format.js'
import FortuneCylinder from './FortuneCylinder.jsx'
import { HeartIcon } from './icons.jsx'
import RatingPill from './RatingPill.jsx'
import WalkPill from './WalkPill.jsx'
import './FortuneModal.css'

const PILLS = [
  { name: 'saved', label: 'Saved', icon: true },
  { name: 'budget', label: '$ • < RM10' },
  { name: 'campus', label: 'Campus' },
  { name: 'outside', label: 'Outside' },
]

function CloseIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function ResultCard({ restaurant, onOpen }) {
  const [failedPath, setFailedPath] = useState(null)
  const src = imageUrl(restaurant.cover_image_path)
  const placeholder = !src || failedPath === restaurant.cover_image_path

  return (
    <Link to={`/restaurant/${restaurant.id}`} className="fortune-result" onClick={onOpen}>
      <span className="fortune-result__photo">
        {placeholder ? (
          <span className="fortune-result__placeholder" aria-hidden="true" />
        ) : (
          <img
            className="fortune-result__image"
            src={src}
            alt=""
            onError={() => setFailedPath(restaurant.cover_image_path)}
          />
        )}
      </span>
      <div className="fortune-result__body">
        <h3 className="fortune-result__title">{restaurant.name}</h3>
        <div className="fortune-result__pills">
          <RatingPill rating={restaurant.rating_avg} reviewCount={restaurant.review_count} />
          <WalkPill minutes={restaurant.walking_minutes} />
        </div>
        <span className="fortune-result__price">{priceSigns(restaurant.price_level)}</span>
      </div>
    </Link>
  )
}

/** The open dialog. It is mounted only while open, so every opening starts from scratch. */
function FortuneDialog({ onClose }) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const cylinderRef = useRef(null)
  const pressStart = useRef(null)
  const { filters, toggle, roll, rollId, reduced, status, restaurant } = useFortune()
  const rolling = status === 'rolling'

  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Same pattern as the menu viewer: focus moves in, Tab stays in, the page behind is
  // inert and hidden, the body does not scroll, and focus goes back to the opener.
  useEffect(() => {
    const dialog = dialogRef.current
    const backdrop = dialog.parentElement
    const previous = document.activeElement
    const focusable = () => [...dialog.querySelectorAll('button, a[href]')].filter((element) => !element.disabled)
    const previousOverflow = document.body.style.overflow
    const hiddenSiblings = [...document.body.children]
      .filter((element) => element !== backdrop)
      .map((element) => ({
        element,
        inert: element.hasAttribute('inert'),
        ariaHidden: element.getAttribute('aria-hidden'),
      }))

    document.body.style.overflow = 'hidden'
    for (const { element } of hiddenSiblings) {
      element.setAttribute('inert', '')
      element.setAttribute('aria-hidden', 'true')
    }

    focusable()[0]?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (!dialog.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      for (const { element, inert, ariaHidden } of hiddenSiblings) {
        if (!inert) element.removeAttribute('inert')
        if (ariaHidden === null) element.removeAttribute('aria-hidden')
        else element.setAttribute('aria-hidden', ariaHidden)
      }
      document.body.style.overflow = previousOverflow
      previous?.focus?.()
    }
  }, [])

  // Retry unmounts as soon as the roll starts, so focus moves to the cylinder first.
  function retry() {
    roll()
    cylinderRef.current?.focus()
  }

  let outcome = null
  if (status === 'match' && restaurant) {
    outcome = <ResultCard restaurant={restaurant} onOpen={onClose} />
  } else if (status === 'no_match') {
    outcome = <p className="fortune-modal__message">No match. Try other filters.</p>
  } else if (status === 'no_saved') {
    outcome = <p className="fortune-modal__message">Save a place first.</p>
  } else if (status === 'error') {
    outcome = (
      <>
        <p className="fortune-modal__message">Can&apos;t roll right now.</p>
        <Button onClick={retry}>Retry</Button>
      </>
    )
  }

  return (
    <div
      className="fortune-modal__backdrop"
      onPointerDown={(event) => {
        pressStart.current = event.target
      }}
      onClick={(event) => {
        // A press that began inside the card and drifted out onto the backdrop is not a tap on it.
        const started = pressStart.current
        pressStart.current = null
        if (event.target === event.currentTarget && (started === null || started === event.currentTarget)) onClose()
      }}
    >
      <div
        className="fortune-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fortune-modal-title"
        ref={dialogRef}
      >
        <h2 className="sr-only" id="fortune-modal-title">Fortune cylinder</h2>

        <button type="button" className="fortune-modal__close" aria-label="Close" onClick={onClose}>
          <span className="fortune-modal__close-visual"><CloseIcon /></span>
        </button>

        <FortuneCylinder
          rollId={rollId}
          reduced={reduced}
          disabled={rolling || status === 'match'}
          buttonRef={cylinderRef}
          onRoll={roll}
        >
          <div className="fortune-modal__outcome" role="status" aria-live="polite">
            {outcome ?? <p className="fortune-cylinder__label">Tap the Cylinder</p>}
          </div>
        </FortuneCylinder>

        <div className="fortune-modal__pills" role="group" aria-label="Filters">
          {PILLS.map(({ name, label, icon }) => (
            <Chip
              key={name}
              selected={filters[name]}
              disabled={rolling || status === 'match'}
              className="fortune-modal__pill"
              onClick={() => toggle(name)}
            >
              {icon && <HeartIcon size={16} className="fortune-modal__heart" />}
              {label}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function FortuneModal({ open, onClose }) {
  if (!open) return null
  return createPortal(<FortuneDialog onClose={onClose} />, document.body)
}
