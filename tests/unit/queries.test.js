import { describe, expect, it } from 'vitest'
import { ApiError, cleanReview, escapeLike, escapeRegex, imageUrl } from '../../src/lib/queries.js'

describe('escapeLike', () => {
  it('leaves text without wildcard characters alone', () => {
    expect(escapeLike('Nasi Campur')).toBe('Nasi Campur')
    expect(escapeLike('')).toBe('')
  })

  it('escapes backslash, percent, underscore and star', () => {
    expect(escapeLike('100%')).toBe('100\\%')
    expect(escapeLike('nasi_lemak')).toBe('nasi\\_lemak')
    expect(escapeLike('a\\b')).toBe('a\\\\b')
    expect(escapeLike('Sample*01')).toBe('Sample\\*01')
    expect(escapeLike('*')).toBe('\\*')
  })

  it('escapes every occurrence', () => {
    expect(escapeLike('%_\\*')).toBe('\\%\\_\\\\\\*')
    expect(escapeLike('50% off_')).toBe('50\\% off\\_')
    expect(escapeLike('*a*b*')).toBe('\\*a\\*b\\*')
  })
})

describe('escapeRegex', () => {
  it('escapes every Postgres regular expression special character', () => {
    expect(escapeRegex('Sample*01')).toBe('Sample\\*01')
    expect(escapeRegex('a.b(c)[d]{e}|f+?^$\\'))
      .toBe('a\\.b\\(c\\)\\[d\\]\\{e\\}\\|f\\+\\?\\^\\$\\\\')
  })

  it('leaves percent and underscore alone because a regex reads them literally', () => {
    expect(escapeRegex('100%_off')).toBe('100%_off')
  })
})

describe('cleanReview', () => {
  it('trims the fields and sends empty text as null', () => {
    expect(cleanReview({ restaurantId: 2, username: '  Ali  ', rating: 4, body: '  Sedap  ' })).toEqual({
      restaurant_id: 2,
      username: 'Ali',
      rating: 4,
      body: 'Sedap',
    })
    expect(cleanReview({ restaurantId: 2, username: '   ', rating: 3, body: '' })).toEqual({
      restaurant_id: 2,
      username: null,
      rating: 3,
      body: null,
    })
  })

  it('requires a whole rating from 1 to 5', () => {
    for (const rating of [0, 6, -1, 2.5, '4', null, undefined, NaN]) {
      expect(() => cleanReview({ restaurantId: 2, rating })).toThrow(ApiError)
    }
    for (const rating of [1, 2, 3, 4, 5]) {
      expect(cleanReview({ restaurantId: 2, rating }).rating).toBe(rating)
    }
  })

  it('rejects a name over 30 characters and accepts 30', () => {
    expect(cleanReview({ restaurantId: 2, rating: 4, username: 'x'.repeat(30) }).username).toHaveLength(30)
    expect(() => cleanReview({ restaurantId: 2, rating: 4, username: 'x'.repeat(31) })).toThrow(ApiError)
  })

  it('rejects a review over 500 characters and accepts 500', () => {
    expect(cleanReview({ restaurantId: 2, rating: 4, body: 'x'.repeat(500) }).body).toHaveLength(500)
    expect(() => cleanReview({ restaurantId: 5, rating: 4, body: 'x'.repeat(501) })).toThrow(ApiError)
  })

  it('counts characters, not UTF-16 units, so emoji fit the limit', () => {
    expect(cleanReview({ restaurantId: 2, rating: 4, username: '😀'.repeat(16) }).username)
      .toBe('😀'.repeat(16))
    expect(cleanReview({ restaurantId: 2, rating: 4, body: '😀'.repeat(300) }).body)
      .toBe('😀'.repeat(300))
  })

  it('rejects an emoji name over 30 characters', () => {
    try {
      cleanReview({ restaurantId: 2, rating: 4, username: '😀'.repeat(31) })
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.kind).toBe('invalid')
      return
    }
    throw new Error('cleanReview should have thrown')
  })

  it('treats a null name and body like empty text', () => {
    expect(cleanReview({ restaurantId: 2, username: null, rating: 4, body: null })).toEqual({
      restaurant_id: 2,
      username: null,
      rating: 4,
      body: null,
    })
  })

  it('reports invalid input with the invalid kind', () => {
    try {
      cleanReview({ restaurantId: 2, rating: 0 })
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError)
      expect(error.kind).toBe('invalid')
      return
    }
    throw new Error('cleanReview should have thrown')
  })
})

describe('imageUrl', () => {
  it('builds a public address from a stored path', () => {
    expect(imageUrl('restaurants/1/cover.webp')).toBe(
      `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/images/restaurants/1/cover.webp`,
    )
  })

  it('has no address for a missing path', () => {
    expect(imageUrl(null)).toBeNull()
    expect(imageUrl('')).toBeNull()
  })
})
