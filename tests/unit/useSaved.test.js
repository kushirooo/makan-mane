import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSaved } from '../../src/hooks/useSaved.js'

const KEY = 'mane.saved'
const stored = () => JSON.parse(localStorage.getItem(KEY))

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useSaved', () => {
  it('starts empty when nothing is stored', () => {
    const { result } = renderHook(() => useSaved())
    expect(result.current.ids).toEqual([])
    expect(result.current.isSaved(1)).toBe(false)
  })

  it('reads an existing list', () => {
    localStorage.setItem(KEY, JSON.stringify([12, 3, 7]))
    const { result } = renderHook(() => useSaved())
    expect(result.current.ids).toEqual([12, 3, 7])
    expect(result.current.isSaved(3)).toBe(true)
  })

  it('treats corrupt JSON as empty', () => {
    localStorage.setItem(KEY, '[12, 3')
    const { result } = renderHook(() => useSaved())
    expect(result.current.ids).toEqual([])
  })

  it('treats anything that is not an array of numbers as empty', () => {
    for (const value of ['{"a":1}', '"12"', 'null', '["12"]', '[1,"2"]', '{}', 'true']) {
      localStorage.setItem(KEY, value)
      const { result, unmount } = renderHook(() => useSaved())
      expect(result.current.ids, value).toEqual([])
      unmount()
    }
  })

  it('survives storage that throws on read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    const { result } = renderHook(() => useSaved())
    expect(result.current.ids).toEqual([])
    expect(result.current.isSaved(1)).toBe(false)
  })

  it('survives storage that throws on write', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    const { result } = renderHook(() => useSaved())
    expect(() => act(() => result.current.toggle(1))).not.toThrow()
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('puts a newly saved id first and toggles it off again', () => {
    const { result } = renderHook(() => useSaved())

    act(() => result.current.toggle(3))
    expect(result.current.ids).toEqual([3])

    act(() => result.current.toggle(7))
    expect(result.current.ids).toEqual([7, 3])
    expect(stored()).toEqual([7, 3])

    act(() => result.current.toggle(3))
    expect(result.current.ids).toEqual([7])
    expect(result.current.isSaved(3)).toBe(false)
    expect(stored()).toEqual([7])
  })

  it('keeps two hooks in the same tab in sync', () => {
    const first = renderHook(() => useSaved())
    const second = renderHook(() => useSaved())

    act(() => first.result.current.toggle(5))
    expect(second.result.current.ids).toEqual([5])
    expect(second.result.current.isSaved(5)).toBe(true)

    act(() => second.result.current.toggle(5))
    expect(first.result.current.ids).toEqual([])
  })

  it('follows the storage event from another tab', () => {
    const { result } = renderHook(() => useSaved())

    act(() => {
      localStorage.setItem(KEY, JSON.stringify([9, 4]))
      window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: '[9,4]' }))
    })
    expect(result.current.ids).toEqual([9, 4])
  })

  it('ignores a storage event for another key', () => {
    const { result } = renderHook(() => useSaved())

    act(() => {
      localStorage.setItem('other', '[9]')
      window.dispatchEvent(new StorageEvent('storage', { key: 'other', newValue: '[9]' }))
    })
    expect(result.current.ids).toEqual([])
  })

  it('removes several ids at once', () => {
    localStorage.setItem(KEY, JSON.stringify([12, 3, 7]))
    const { result } = renderHook(() => useSaved())

    act(() => result.current.remove([3, 99]))
    expect(result.current.ids).toEqual([12, 7])
    expect(stored()).toEqual([12, 7])
  })

  it('removes a single id given as a number', () => {
    localStorage.setItem(KEY, JSON.stringify([12, 3, 7]))
    const { result } = renderHook(() => useSaved())

    act(() => result.current.remove(3))
    expect(result.current.ids).toEqual([12, 7])
    expect(stored()).toEqual([12, 7])
  })

  it('accepts a route param string id without wiping the list', () => {
    localStorage.setItem(KEY, JSON.stringify([12, 3, 7]))
    const { result } = renderHook(() => useSaved())

    expect(result.current.isSaved('3')).toBe(true)

    act(() => result.current.toggle('3'))
    expect(result.current.ids).toEqual([12, 7])
    expect(stored()).toEqual([12, 7])

    act(() => result.current.toggle('9'))
    expect(result.current.ids).toEqual([9, 12, 7])
    expect(stored()).toEqual([9, 12, 7])
  })

  it('ignores ids that are not finite numbers', () => {
    const { result } = renderHook(() => useSaved())

    act(() => result.current.toggle(NaN))
    act(() => result.current.toggle('not-a-number'))
    act(() => result.current.toggle(undefined))
    act(() => result.current.toggle(null))
    for (const odd of ['3.5', '1e2', '0x10', '-4', '0']) act(() => result.current.toggle(odd))
    act(() => result.current.remove([NaN, 'not-a-number']))

    expect(result.current.ids).toEqual([])
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('re-reads when another tab clears the whole store (key null)', () => {
    localStorage.setItem(KEY, JSON.stringify([9, 4]))
    const { result } = renderHook(() => useSaved())
    expect(result.current.ids).toEqual([9, 4])

    act(() => {
      localStorage.clear()
      window.dispatchEvent(new StorageEvent('storage', { key: null }))
    })
    expect(result.current.ids).toEqual([])
  })
})
