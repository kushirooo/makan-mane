import { describe, expect, it } from 'vitest'
import { dietaryText, priceLabel, priceSigns } from '../../src/components/format.js'

describe('priceLabel', () => {
  it.each([
    [1, '$ • < RM10'],
    [2, '$$ • RM10 - RM20'],
    [3, '$$$ • RM20 - RM30'],
    [4, '$$$$ • > RM30'],
  ])('turns price level %i into %s', (level, label) => {
    expect(priceLabel(level)).toBe(label)
  })

  it('returns an empty string for a missing or unknown price level', () => {
    expect(priceLabel(null)).toBe('')
    expect(priceLabel(undefined)).toBe('')
    expect(priceLabel(0)).toBe('')
    expect(priceLabel(5)).toBe('')
  })
})

describe('priceSigns', () => {
  it.each([
    [1, '$'],
    [2, '$$'],
    [3, '$$$'],
    [4, '$$$$'],
  ])('turns price level %i into %s', (level, label) => {
    expect(priceSigns(level)).toBe(label)
  })

  it('returns an empty string for a missing or unknown price level', () => {
    expect(priceSigns(null)).toBe('')
    expect(priceSigns(7)).toBe('')
  })
})

describe('dietaryText', () => {
  it('joins the halal status with the vegetarian and vegan flags', () => {
    expect(dietaryText({ halal_status: 'halal', is_vegetarian: true, is_vegan: false })).toBe('Halal • Vegetarian')
    expect(dietaryText({ halal_status: 'halal', is_vegetarian: true, is_vegan: true })).toBe('Halal • Vegetarian • Vegan')
  })

  it('uses the short non-halal wording', () => {
    expect(dietaryText({ halal_status: 'non_halal', is_vegetarian: false, is_vegan: true })).toBe('Non-Halal • Vegan')
  })

  it('leaves out values that are not set', () => {
    expect(dietaryText({ halal_status: null, is_vegetarian: false, is_vegan: false })).toBe('')
    expect(dietaryText({ is_vegetarian: true })).toBe('Vegetarian')
    expect(dietaryText()).toBe('')
  })
})
