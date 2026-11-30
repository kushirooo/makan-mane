import { describe, expect, it } from 'vitest'
import {
  cardStatusText,
  detailStatusText,
  longTime,
  malaysiaClock,
  openStatus,
  shortTime,
} from '../../src/lib/hours.js'

const at = iso => new Date(iso) // every time below is Malaysia time unless it ends in Z
const lunchDinner = [
  { day: 5, opens: '11:00', closes: '15:00' },
  { day: 5, opens: '18:00', closes: '02:00' },
]

/** Shorthand for calling openStatus with a fixed instant. */
const status = (hours, iso) => openStatus(hours, at(iso))

describe('malaysiaClock', () => {
  it('reads the clock in Malaysia whatever the phone time zone is', () => {
    expect(malaysiaClock(at('2026-11-27T04:00:00Z'))).toEqual({ day: 5, minute: 12 * 60 })
    expect(malaysiaClock(at('2026-11-27T23:00:00+08:00'))).toEqual({ day: 5, minute: 23 * 60 })
  })
})

describe('openStatus', () => {
  it('has no status when no hours are entered', () => {
    expect(status([], '2026-11-27T12:00:00+08:00')).toEqual({ state: 'unknown' })
    expect(status(undefined, '2026-11-27T12:00:00+08:00')).toEqual({ state: 'unknown' })
  })

  it('uses the slot the clock falls inside', () => {
    expect(status(lunchDinner, '2026-11-27T12:00:00+08:00')).toEqual({ state: 'open', closes: '15:00' })
    expect(status(lunchDinner, '2026-11-27T16:00:00+08:00')).toEqual({ state: 'opens_later', opens: '18:00' })
    expect(status(lunchDinner, '2026-11-27T09:00:00+08:00')).toEqual({ state: 'opens_later', opens: '11:00' })
    expect(status(lunchDinner, '2026-11-27T23:00:00+08:00')).toEqual({ state: 'open', closes: '02:00' })
  })

  it('counts a slot that ends after midnight for the day it starts', () => {
    expect(status(lunchDinner, '2026-11-28T01:00:00+08:00')).toEqual({ state: 'open', closes: '02:00' })
    expect(status(lunchDinner, '2026-11-28T02:00:00+08:00')).toEqual({ state: 'closed' })
  })

  it('is closed for the rest of the day when no slot is left', () => {
    expect(status(lunchDinner, '2026-11-26T12:00:00+08:00')).toEqual({ state: 'closed' })
  })

  it('reads a UTC instant as Malaysia time', () => {
    expect(status(lunchDinner, '2026-11-27T04:00:00Z')).toEqual({ state: 'open', closes: '15:00' })
  })

  it('treats a whole-day slot as open 24 hours', () => {
    const allDay = [{ day: 0, opens: '00:00', closes: '00:00' }]
    expect(status(allDay, '2026-11-29T23:59:00+08:00')).toEqual({ state: 'open24' })
    expect(status(allDay, '2026-11-30T00:00:00+08:00')).toEqual({ state: 'closed' })
  })

  it('is open 24 hours when a late slot runs into a 24-hour day', () => {
    // Saturday 18:00-02:00 runs into Sunday, which is open 00:00-00:00.
    const hours = [
      { day: 6, opens: '18:00', closes: '02:00' },
      { day: 0, opens: '00:00', closes: '00:00' },
    ]
    expect(status(hours, '2026-11-29T01:00:00+08:00')).toEqual({ state: 'open24' })
  })

  it('merges back-to-back slots', () => {
    const split = [
      { day: 1, opens: '11:00', closes: '15:00' },
      { day: 1, opens: '15:00', closes: '22:30' },
    ]
    expect(status(split, '2026-11-30T12:00:00+08:00')).toEqual({ state: 'open', closes: '22:30' })
  })
})

describe('time labels', () => {
  it('formats a long time for the detail page', () => {
    expect(longTime('22:00')).toBe('10:00 pm')
    expect(longTime('00:30')).toBe('12:30 am')
  })

  it('formats a short time for cards', () => {
    expect(shortTime('22:00')).toBe('10 PM')
    expect(shortTime('12:00')).toBe('12 PM')
    expect(shortTime('18:30')).toBe('6:30 PM')
  })

  it('turns a status into detail page text', () => {
    expect(detailStatusText({ state: 'open', closes: '22:00' })).toBe('Open until - 10:00 pm')
    expect(detailStatusText({ state: 'open', closes: '00:30' })).toBe('Open until - 12:30 am')
    expect(detailStatusText({ state: 'open24' })).toBe('Open 24 hours')
    expect(detailStatusText({ state: 'opens_later', opens: '18:00' })).toBe('Opens at 6:00 pm')
    expect(detailStatusText({ state: 'closed' })).toBe('Closed')
    expect(detailStatusText({ state: 'unknown' })).toBe('Hours not available')
  })

  it('turns a status into card text, hiding the unknown state', () => {
    expect(cardStatusText({ state: 'open', closes: '22:00' })).toBe('Open • Closes 10 PM')
    expect(cardStatusText({ state: 'open', closes: '12:00' })).toBe('Open • Closes 12 PM')
    expect(cardStatusText({ state: 'open24' })).toBe('Open 24 hours')
    expect(cardStatusText({ state: 'opens_later', opens: '18:30' })).toBe('Closed • Opens 6:30 PM')
    expect(cardStatusText({ state: 'closed' })).toBe('Closed')
    expect(cardStatusText({ state: 'unknown' })).toBeNull()
  })
})
