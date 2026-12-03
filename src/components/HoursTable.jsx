import { useId, useState } from 'react'
import { detailStatusText, longTime, malaysiaClock, openStatus } from '../lib/hours.js'
import '../styles/index.css'
import './HoursTable.css'

// The list always starts on Monday, whatever the locale.
const DAYS = [
  [1, 'Monday'],
  [2, 'Tuesday'],
  [3, 'Wednesday'],
  [4, 'Thursday'],
  [5, 'Friday'],
  [6, 'Saturday'],
  [0, 'Sunday'],
]

function slotText(slot) {
  if (slot.opens === '00:00' && slot.closes === '00:00') return 'Open 24 hours'
  return `${longTime(slot.opens)} – ${longTime(slot.closes)}`
}

function ChevronIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

/**
 * The operating-hours row and its 7-day list. The row is the toggle: it starts collapsed
 * and opens the list below it. Days without slots read "Closed".
 */
export default function HoursTable({ hours = [], now = new Date(), className = '' }) {
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const status = openStatus(hours, now)
  const todayDay = malaysiaClock(now).day
  const isOpen = status.state === 'open' || status.state === 'open24'

  return (
    <div className={`hours-table ${className}`.trim()}>
      <button
        type="button"
        className="hours-table__toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="hours-table__label-container" >
          <span className="hours-table__label-row">
            <span className="hours-table__label">Operating Hours</span>
            <span className="hours-table__status">
              {status.state !== 'unknown' && (
                <span
                  className={`hours-table__dot ${isOpen ? 'hours-table__dot--open' : 'hours-table__dot--closed'}`}
                  aria-hidden="true"
                />

              )}
            </span>
          </span>
          <span className="hours-table__status-text">{detailStatusText(status)}</span>

        </span>
        <span className={`hours-table__chevron${open ? ' hours-table__chevron--open' : ''}`} aria-hidden="true">
          <ChevronIcon />
        </span>

      </button>

      <div className="hours-table__panel" id={panelId} hidden={!open}>
        <dl className="hours-table__list" aria-label="Operating hours">
          {DAYS.map(([day, name]) => {
            const slots = hours
              .filter((slot) => slot.day === day)
              .sort((a, b) => a.opens.localeCompare(b.opens))
            const today = day === todayDay
            return (
              <div
                key={day}
                className={`hours-table__row${today ? ' hours-table__row--today' : ''}`}
              >
                <dt className="hours-table__day">
                  {name}
                  {today && <span className="sr-only"> (today)</span>}
                </dt>
                {slots.length ? (
                  slots.map((slot) => (
                    <dd key={slot.opens} className="hours-table__slot">{slotText(slot)}</dd>
                  ))
                ) : (
                  <dd className="hours-table__slot hours-table__slot--closed">Closed</dd>
                )}
              </div>
            )
          })}
        </dl>
      </div>
    </div>
  )
}
