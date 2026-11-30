import { describe, expect, it } from 'vitest'
import { formatDate } from '../../src/components/detailFormat.js'

describe('formatDate', () => {
  it('shows a UTC instant as the Malaysia calendar date', () => {
    expect(formatDate('2026-11-26T20:00:00Z')).toBe('27/11/2026')
    expect(formatDate('2026-11-20T12:00:00Z')).toBe('20/11/2026')
  })

  it('keeps the date of a date-only value', () => {
    expect(formatDate('2026-11-20')).toBe('20/11/2026')
  })

  it('accepts a Date', () => {
    expect(formatDate(new Date('2026-01-02T03:04:05Z'))).toBe('02/01/2026')
  })

  it('pads the day and month to two digits', () => {
    expect(formatDate('2026-02-03T10:00:00Z')).toBe('03/02/2026')
  })

  it('returns an empty string for a missing or invalid value', () => {
    expect(formatDate(null)).toBe('')
    expect(formatDate(undefined)).toBe('')
    expect(formatDate('')).toBe('')
    expect(formatDate('not-a-date')).toBe('')
  })
})
