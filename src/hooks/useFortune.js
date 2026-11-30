import { useCallback, useEffect, useRef, useState } from 'react'
import { rollFortune } from '../lib/queries.js'
import { useSaved } from './useSaved.js'

// A result never appears before the animation has reached this point.
export const MIN_ROLL_MS = 1000

const NO_FILTERS = { saved: false, budget: false, campus: false, outside: false }
// Messages that belong to the pills that were set when they appeared.
const STALE_ON_TOGGLE = new Set(['no_match', 'no_saved', 'error'])

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * State and request for the fortune popup.
 *
 * `status` is 'idle' | 'rolling' | 'match' | 'no_match' | 'no_saved' | 'error'. A roll sends
 * its request when it starts and settles when both the response has arrived and the
 * animation's 1.0 s mark has passed, whichever is later. With reduced motion there is no
 * animation to wait for. After a match the popup stays as it is; the user closes and
 * reopens it to roll again.
 */
export function useFortune() {
  const { ids } = useSaved()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [state, setState] = useState({ status: 'idle', restaurant: null })
  const [rollId, setRollId] = useState(0)
  const [reduced, setReduced] = useState(false)
  const locked = useRef(false)
  const mounted = useRef(true)
  const timer = useRef(null)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(timer.current)
    }
  }, [])

  const roll = useCallback(() => {
    if (locked.current) return

    if (filters.saved && ids.length === 0) {
      setState({ status: 'no_saved', restaurant: null })
      return
    }

    locked.current = true
    const reduce = prefersReducedMotion()
    setReduced(reduce)
    setRollId((current) => current + 1)
    setState({ status: 'rolling', restaurant: null })

    const gate = new Promise((resolve) => {
      timer.current = setTimeout(resolve, reduce ? 0 : MIN_ROLL_MS)
    })
    // Campus and Outside cancel each other out, so only one of them is ever sent as on.
    const request = rollFortune({
      saved: filters.saved,
      savedIds: ids,
      budget: filters.budget,
      campus: filters.campus && !filters.outside,
      outside: filters.outside && !filters.campus,
    }).catch(() => ({ status: 'error' }))

    Promise.all([request, gate]).then(([outcome]) => {
      if (!mounted.current) return
      if (outcome.status === 'match') {
        setState({ status: 'match', restaurant: outcome.restaurant })
        return
      }
      locked.current = false
      setState({ status: outcome.status, restaurant: null })
    })
  }, [filters, ids])

  const toggle = useCallback((name) => {
    if (locked.current || !(name in NO_FILTERS)) return
    setFilters((current) => ({ ...current, [name]: !current[name] }))
    setState((current) => (STALE_ON_TOGGLE.has(current.status) ? { status: 'idle', restaurant: null } : current))
  }, [])

  return { filters, toggle, roll, rollId, reduced, status: state.status, restaurant: state.restaurant }
}
