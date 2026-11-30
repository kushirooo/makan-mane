import { describe, expect, it } from 'vitest'
import { buildSearchParams, parseSearchParams } from '../../src/hooks/useSearch.js'

const EMPTY = { text: '', foodTypeIds: [], locationIds: [], priceLevels: [] }

describe('parseSearchParams', () => {
  it('reads every filter group and trims the text', () => {
    expect(parseSearchParams('?q=%20ayam%20&food=1,2&loc=3,4&price=2')).toEqual({
      text: 'ayam',
      foodTypeIds: [1, 2],
      locationIds: [3, 4],
      priceLevels: [2],
    })
  })

  it('treats missing and empty values as no filter', () => {
    expect(parseSearchParams('')).toEqual(EMPTY)
    expect(parseSearchParams('?q=&food=&loc=&price=')).toEqual(EMPTY)
    expect(parseSearchParams(undefined)).toEqual(EMPTY)
  })

  it('accepts a URLSearchParams instance', () => {
    const params = new URLSearchParams('q=tomyam&price=1')

    expect(parseSearchParams(params)).toEqual({
      text: 'tomyam',
      foodTypeIds: [],
      locationIds: [],
      priceLevels: [1],
    })
  })

  it('keeps percent and underscore in the text as typed', () => {
    expect(parseSearchParams('?q=100%25_off').text).toBe('100%_off')
    expect(parseSearchParams('?q=nasi_lemak').text).toBe('nasi_lemak')
  })

  it('ignores values that are not positive whole numbers and removes duplicates', () => {
    expect(parseSearchParams('?food=1,x,2,-1,1.5,1').foodTypeIds).toEqual([1, 2])
  })
})

describe('buildSearchParams', () => {
  it('writes the filters in a stable order and trims the text', () => {
    expect(buildSearchParams({
      text: '  nasi  ',
      foodTypeIds: [1, 2],
      locationIds: [3],
      priceLevels: [2],
    })).toBe('q=nasi&food=1,2&loc=3&price=2')
  })

  it('omits empty groups', () => {
    expect(buildSearchParams()).toBe('')
    expect(buildSearchParams({ text: '   ' })).toBe('')
    expect(buildSearchParams({ foodTypeIds: [1] })).toBe('food=1')
    expect(buildSearchParams({ locationIds: [2], priceLevels: [3] })).toBe('loc=2&price=3')
  })

  it('round-trips percent and underscore as typed text', () => {
    const query = buildSearchParams({ text: '100%_off' })

    expect(query).toBe('q=100%25_off')
    expect(parseSearchParams(query).text).toBe('100%_off')
  })

  it('round-trips text with spaces and punctuation', () => {
    const text = 'Nasi & Ayam (2)'
    const query = buildSearchParams({ text })

    expect(parseSearchParams(query).text).toBe(text)
  })
})
