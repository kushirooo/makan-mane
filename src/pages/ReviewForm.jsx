import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '../components/Button.jsx'
import ErrorState from '../components/ErrorState.jsx'
import StarInput from '../components/StarInput.jsx'
import { addReview } from '../lib/queries.js'
import '../styles/index.css'
import './ReviewForm.css'

const NAME_LIMIT = 30
const TEXT_LIMIT = 500
// How long the thanks message stays before the screen returns to the restaurant.
const THANKS_MS = 2500

const MESSAGES = {
  network: 'Check your connection and try again.',
  invalid: 'Something in the form is not valid.',
  server: 'Something went wrong. Try again.',
}

/** Cuts text to a number of characters (code points), so an emoji counts as one. */
function limit(value, max) {
  const characters = [...value]
  return characters.length > max ? characters.slice(0, max).join('') : value
}

function BackIcon() {
  return (
    <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 5 8 12l7 7" />
    </svg>
  )
}

function Unavailable() {
  return (
    <main className="review-form-state">
      <h1 className="review-form-state__title">This place isn&apos;t available.</h1>
      <Link className="review-form-state__link" to="/">Go to Home</Link>
    </main>
  )
}

/** The anonymous Add a Review form. A sent review is never read back or shown. */
export default function ReviewForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [rating, setRating] = useState(null)
  const [username, setUsername] = useState('')
  const [body, setBody] = useState('')
  // Set the moment a send starts, so a second tap in the same instant cannot send again.
  const inFlight = useRef(false)

  const numericId = useMemo(() => {
    if (typeof id !== 'string' || !/^\d+$/.test(id)) return null
    const value = Number(id)
    return Number.isSafeInteger(value) ? value : null
  }, [id])

  // 'idle' | 'sending' | 'sent' | 'failed'. A failed send keeps every field as typed.
  const [status, setStatus] = useState('idle')
  const [failure, setFailure] = useState(null)
  const isPending = status === 'sending'
  const isSuccess = status === 'sent'
  const isError = status === 'failed'

  // After the thanks, go back to the restaurant. The form entry is replaced, so Back does not return to it.
  useEffect(() => {
    if (!isSuccess) return undefined
    const timer = setTimeout(() => navigate(`/restaurant/${numericId}`, { replace: true }), THANKS_MS)
    return () => clearTimeout(timer)
  }, [isSuccess, navigate, numericId])

  const goBack = useCallback(() => {
    const index = window.history.state?.idx
    if (typeof index === 'number' && index > 0) navigate(-1)
    else navigate(`/restaurant/${numericId}/reviews`, { replace: true })
  }, [navigate, numericId])

  if (numericId === null) return <Unavailable />

  function send() {
    if (rating === null || inFlight.current || isSuccess) return
    inFlight.current = true
    setStatus('sending')
    setFailure(null)
    // The call starts now, in the tap itself, and is never retried by the app: a second
    // request would be a second review. Nothing is read back and no list is refetched.
    Promise.resolve(addReview({ restaurantId: numericId, username, rating, body })).then(
      () => setStatus('sent'),
      (error) => {
        setFailure(error)
        setStatus('failed')
      },
    ).finally(() => { inFlight.current = false })
  }

  function onSubmit(event) {
    event.preventDefault()
    send()
  }

  const nameLength = [...username].length
  const bodyLength = [...body].length

  return (
    <div className="review-form">
      <header className="review-form__header">
        <button type="button" className="review-form__back" onClick={goBack} aria-label="Back">
          <span className="review-form__back-box">
            <BackIcon />
          </span>
        </button>
        <h1 className="review-form__title">Add a Review</h1>
      </header>

      <main className="review-form__main">
        {isSuccess ? (
          <p className="review-form__thanks" role="status">
            Thanks. Your review appears after we check it.
          </p>
        ) : (
          <form className="review-form__form" onSubmit={onSubmit} noValidate>
            <div className="review-form__field">
              <span className="review-form__label" aria-hidden="true">Rating</span>
              <StarInput value={rating} onChange={setRating} disabled={isPending} label="Rating" />
            </div>

            <div className="review-form__field">
              <label className="review-form__label" htmlFor="review-name">Name (optional)</label>
              <input
                id="review-name"
                className="review-form__input"
                type="text"
                value={username}
                placeholder="Anonymous"
                autoComplete="off"
                disabled={isPending}
                onChange={(event) => setUsername(limit(event.target.value, NAME_LIMIT))}
              />
              <span className="review-form__counter">{`${nameLength}/${NAME_LIMIT}`}</span>
            </div>

            <div className="review-form__field">
              <label className="review-form__label" htmlFor="review-text">Review (optional)</label>
              <textarea
                id="review-text"
                className="review-form__input review-form__textarea"
                rows={5}
                value={body}
                placeholder="What did you think?"
                disabled={isPending}
                onChange={(event) => setBody(limit(event.target.value, TEXT_LIMIT))}
              />
              <span className="review-form__counter">{`${bodyLength}/${TEXT_LIMIT}`}</span>
            </div>

            {isError && (
              <ErrorState
                className="review-form__error"
                message={MESSAGES[failure?.kind] ?? MESSAGES.server}
                onRetry={send}
              />
            )}

            <Button
              type="submit"
              className="review-form__send"
              disabled={rating === null || isPending}
              aria-busy={isPending}
            >
              {isPending ? 'Sending...' : 'Send'}
            </Button>
          </form>
        )}
      </main>
    </div>
  )
}
