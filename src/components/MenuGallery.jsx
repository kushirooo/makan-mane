import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { imageUrl } from '../lib/queries.js'
import '../styles/index.css'
import './MenuGallery.css'

const MIN_SCALE = 1
const MAX_SCALE = 3
const STEP = 0.5
const SWIPE_DISTANCE = 40

function CloseIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

function ArrowIcon({ direction }) {
  return (
    <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={direction === 'left' ? 'M15 5 8 12l7 7' : 'M9 5l7 7-7 7'} />
    </svg>
  )
}

/**
 * A row of menu thumbnails with a full-screen viewer on top. The viewer can be closed with
 * the Close button or Escape, steps between photos with the arrows or a swipe, and zooms
 * with the + and - buttons or a double tap. Focus moves into the viewer and returns to the
 * thumbnail that opened it.
 */
export default function MenuGallery({ images = [], name = 'Restaurant', className = '' }) {
  const [index, setIndex] = useState(null)
  const [scale, setScale] = useState(MIN_SCALE)
  const [failedPaths, setFailedPaths] = useState({})
  const dialogRef = useRef(null)
  const triggerRef = useRef(null)
  const touchStart = useRef(null)
  const open = index !== null

  const markFailed = useCallback((path) => {
    setFailedPaths((current) => (current[path] ? current : { ...current, [path]: true }))
  }, [])

  const close = useCallback(() => {
    setIndex(null)
    setScale(MIN_SCALE)
  }, [])

  const step = useCallback((delta) => {
    setScale(MIN_SCALE)
    setIndex((current) => (current === null ? current : (current + delta + images.length) % images.length))
  }, [images.length])

  const zoom = useCallback((delta) => {
    setScale((current) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, current + delta)))
  }, [])

  // Focus the first control when the viewer opens, keep Tab inside it, hide the page behind
  // it, and give focus back to whatever opened it when the viewer closes.
  useEffect(() => {
    if (!open) return

    const dialog = dialogRef.current
    const previous = triggerRef.current ?? document.activeElement
    const buttons = () => [...dialog.querySelectorAll('button')].filter((button) => !button.disabled)
    const previousOverflow = document.body.style.overflow
    const hiddenSiblings = [...document.body.children]
      .filter((element) => element !== dialog)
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

    buttons()[0]?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = buttons()
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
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
  }, [open, close])

  if (images.length === 0) return null

  const current = images[index]
  const currentSrc = imageUrl(current?.image_path)

  return (
    <>
      <ul className={`menu-gallery ${className}`.trim()} aria-label="Menu photos">
        {images.map((image, position) => {
          const src = imageUrl(image.image_path)
          return (
            <li className="menu-gallery__item" key={image.id ?? image.image_path ?? position}>
              <button
                type="button"
                className="menu-gallery__thumb"
                aria-label={`Open menu photo ${position + 1}`}
                onClick={(event) => {
                  triggerRef.current = event.currentTarget
                  setScale(MIN_SCALE)
                  setIndex(position)
                }}
              >
                {src && !failedPaths[image.image_path] ? (
                  <img
                    className="menu-gallery__thumb-image"
                    src={src}
                    alt=""
                    onError={() => markFailed(image.image_path)}
                  />
                ) : (
                  <span className="menu-gallery__thumb-placeholder" aria-hidden="true" />
                )}
              </button>
            </li>
          )
        })}
      </ul>

      {open && createPortal(
        <div
          className="menu-gallery__viewer"
          role="dialog"
          aria-modal="true"
          aria-label={`Menu photos for ${name}`}
          ref={dialogRef}
        >
          <div className="menu-gallery__topbar">
            <p className="menu-gallery__counter" aria-live="polite">
              {index + 1} / {images.length}
            </p>
            <button type="button" className="menu-gallery__control" aria-label="Close" onClick={close}>
              <span className="menu-gallery__control-visual">
                <CloseIcon />
              </span>
            </button>
          </div>

          <div className="menu-gallery__stage">
            <div className="menu-gallery__pane">
              {currentSrc && !failedPaths[current.image_path] ? (
                <img
                  className="menu-gallery__image"
                  src={currentSrc}
                  alt={`Menu photo ${index + 1} of ${images.length}`}
                  style={scale > MIN_SCALE
                    ? { width: `${scale * 100}%`, height: 'auto', maxHeight: 'none' }
                    : { width: '100%', height: '100%' }}
                  draggable="false"
                  onError={() => markFailed(current.image_path)}
                  onDoubleClick={() => setScale((value) => (value > MIN_SCALE ? MIN_SCALE : 2))}
                  onTouchStart={(event) => {
                    touchStart.current = event.touches?.[0]?.clientX ?? null
                  }}
                  onTouchEnd={(event) => {
                    const start = touchStart.current
                    const end = event.changedTouches?.[0]?.clientX
                    touchStart.current = null
                    if (scale > MIN_SCALE) return
                    if (start == null || end == null || Math.abs(end - start) < SWIPE_DISTANCE) return
                    step(end < start ? 1 : -1)
                  }}
                />
              ) : (
                <div
                  className="menu-gallery__image-placeholder"
                  role="img"
                  aria-label={`Menu photo ${index + 1} of ${images.length}`}
                />
              )}
            </div>

            <button
              type="button"
              className="menu-gallery__arrow menu-gallery__arrow--left"
              aria-label="Previous photo"
              onClick={() => step(-1)}
            >
              <span className="menu-gallery__control-visual">
                <ArrowIcon direction="left" />
              </span>
            </button>

            <button
              type="button"
              className="menu-gallery__arrow menu-gallery__arrow--right"
              aria-label="Next photo"
              onClick={() => step(1)}
            >
              <span className="menu-gallery__control-visual">
                <ArrowIcon direction="right" />
              </span>
            </button>
          </div>

          <div className="menu-gallery__zoom">
            <button
              type="button"
              className="menu-gallery__zoom-button"
              aria-label="Zoom out"
              aria-disabled={scale <= MIN_SCALE}
              onClick={() => zoom(-STEP)}
            >
              −
            </button>
            <button
              type="button"
              className="menu-gallery__zoom-button"
              aria-label="Zoom in"
              aria-disabled={scale >= MAX_SCALE}
              onClick={() => zoom(STEP)}
            >
              +
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
