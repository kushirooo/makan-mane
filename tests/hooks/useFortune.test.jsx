import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useFortune } from '../../src/hooks/useFortune.js'
import { rollFortune } from '../../src/lib/queries.js'

vi.mock('../../src/lib/queries.js', () => ({ rollFortune: vi.fn() }))

const PLACE = { id: 7, name: 'Restoran Tujuh' }

/** A rollFortune that answers after `delay` ms of fake time. */
function answerAfter(delay, outcome = { status: 'match', restaurant: PLACE }) {
  rollFortune.mockImplementation(() => new Promise((resolve) => {
    setTimeout(() => resolve(outcome), delay)
  }))
}

async function advance(ms) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

function reduceMotion(matches) {
  window.matchMedia = vi.fn().mockReturnValue({ matches })
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  rollFortune.mockReset()
})

afterEach(() => {
  vi.useRealTimers()
  delete window.matchMedia
})

describe('useFortune result timing', () => {
  it('holds a response that arrives at 0.3 s until 1.0 s', async () => {
    answerAfter(300)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    expect(result.current.status).toBe('rolling')
    expect(rollFortune).toHaveBeenCalledTimes(1)

    await advance(300)
    expect(result.current.status).toBe('rolling')

    await advance(699)
    expect(result.current.status).toBe('rolling')

    await advance(1)
    expect(result.current.status).toBe('match')
    expect(result.current.restaurant).toEqual(PLACE)
  })

  it('shows a response that arrives at 1.6 s at 1.6 s', async () => {
    answerAfter(1600)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())

    await advance(1000)
    expect(result.current.status).toBe('rolling')

    await advance(599)
    expect(result.current.status).toBe('rolling')

    await advance(1)
    expect(result.current.status).toBe('match')
  })

  it('also holds a no-match answer until 1.0 s', async () => {
    answerAfter(100, { status: 'no_match' })
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    await advance(999)
    expect(result.current.status).toBe('rolling')

    await advance(1)
    expect(result.current.status).toBe('no_match')
  })

  it('holds a failure until 1.0 s, and a retry waits for the animation again', async () => {
    rollFortune.mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    await advance(999)
    expect(result.current.status).toBe('rolling')

    await advance(1)
    expect(result.current.status).toBe('error')

    answerAfter(0)
    act(() => result.current.roll())
    expect(result.current.status).toBe('rolling')
    expect(rollFortune).toHaveBeenCalledTimes(2)

    await advance(999)
    expect(result.current.status).toBe('rolling')
    await advance(1)
    expect(result.current.status).toBe('match')
  })

  it('counts every started roll so the animation can restart', async () => {
    answerAfter(0, { status: 'no_match' })
    const { result } = renderHook(() => useFortune())
    expect(result.current.rollId).toBe(0)

    act(() => result.current.roll())
    expect(result.current.rollId).toBe(1)
    await advance(1000)

    act(() => result.current.roll())
    expect(result.current.rollId).toBe(2)
  })
})

describe('useFortune requests', () => {
  it('ignores taps while a roll is in flight', async () => {
    answerAfter(500)
    const { result } = renderHook(() => useFortune())

    act(() => {
      result.current.roll()
      result.current.roll()
    })
    await advance(200)
    act(() => result.current.roll())

    expect(rollFortune).toHaveBeenCalledTimes(1)
    await advance(800)
    expect(result.current.status).toBe('match')
  })

  it('stops rolling once a match is shown', async () => {
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    await advance(1000)
    act(() => result.current.roll())

    expect(rollFortune).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('match')
  })

  it('sends no filters by default', async () => {
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())

    expect(rollFortune).toHaveBeenCalledWith({
      saved: false,
      savedIds: [],
      budget: false,
      campus: false,
      outside: false,
    })
  })

  it('sends the saved ids when Saved is on', async () => {
    localStorage.setItem('mane.saved', JSON.stringify([3, 1]))
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.toggle('saved'))
    act(() => result.current.roll())

    expect(rollFortune).toHaveBeenCalledWith({
      saved: true,
      savedIds: [3, 1],
      budget: false,
      campus: false,
      outside: false,
    })
  })

  it('does not roll, and says so, when Saved is on and nothing is saved', async () => {
    const { result } = renderHook(() => useFortune())

    act(() => result.current.toggle('saved'))
    act(() => result.current.roll())

    expect(rollFortune).not.toHaveBeenCalled()
    expect(result.current.status).toBe('no_saved')
    expect(result.current.rollId).toBe(0)

    act(() => result.current.toggle('saved'))
    expect(result.current.status).toBe('idle')
  })

  it('sends the budget pill as budget', () => {
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.toggle('budget'))
    act(() => result.current.roll())

    expect(rollFortune).toHaveBeenCalledWith(expect.objectContaining({ budget: true, campus: false, outside: false }))
  })

  it.each([
    ['Campus only', ['campus'], { campus: true, outside: false }],
    ['Outside only', ['outside'], { campus: false, outside: true }],
    ['Campus and Outside both on', ['campus', 'outside'], { campus: false, outside: false }],
    ['Campus and Outside both off', [], { campus: false, outside: false }],
  ])('%s sends %j', (_name, pills, expected) => {
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    for (const pill of pills) act(() => result.current.toggle(pill))
    act(() => result.current.roll())

    expect(rollFortune).toHaveBeenCalledWith(expect.objectContaining(expected))
  })

  it('toggles a pill on and off', () => {
    const { result } = renderHook(() => useFortune())

    act(() => result.current.toggle('campus'))
    expect(result.current.filters.campus).toBe(true)

    act(() => result.current.toggle('campus'))
    expect(result.current.filters.campus).toBe(false)
  })

  it('keeps the pills as they are while a roll is in flight', async () => {
    answerAfter(500)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    act(() => result.current.toggle('budget'))

    expect(result.current.filters.budget).toBe(false)
  })

  it('clears a no-match message when a pill changes', async () => {
    answerAfter(0, { status: 'no_match' })
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    await advance(1000)
    expect(result.current.status).toBe('no_match')

    act(() => result.current.toggle('budget'))
    expect(result.current.status).toBe('idle')
  })

  it('treats any thrown error as a failed roll', async () => {
    rollFortune.mockRejectedValue(Object.assign(new Error('boom'), { kind: 'server' }))
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    await advance(1000)

    expect(result.current.status).toBe('error')
  })

  it('does not update after it is unmounted', async () => {
    answerAfter(300)
    const { result, unmount } = renderHook(() => useFortune())

    act(() => result.current.roll())
    unmount()

    await advance(2000)
    expect(rollFortune).toHaveBeenCalledTimes(1)
  })
})

describe('useFortune with reduced motion', () => {
  it('waits for the response only and tells the animation to skip', async () => {
    reduceMotion(true)
    answerAfter(300)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    expect(result.current.reduced).toBe(true)

    await advance(299)
    expect(result.current.status).toBe('rolling')

    await advance(1)
    expect(result.current.status).toBe('match')
  })

  it('shows an instant response straight away', async () => {
    reduceMotion(true)
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())
    await advance(0)

    expect(result.current.status).toBe('match')
  })

  it('plays the animation when the setting is off', () => {
    reduceMotion(false)
    answerAfter(0)
    const { result } = renderHook(() => useFortune())

    act(() => result.current.roll())

    expect(result.current.reduced).toBe(false)
  })
})
