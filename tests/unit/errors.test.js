import { beforeEach, describe, expect, it, vi } from 'vitest'

// Stand in for the Supabase client so the public query functions can be driven
// through every error shape the server can return.
const db = vi.hoisted(() => ({ error: null }))

vi.mock('../../src/lib/supabase.js', () => {
  const query = () => {
    const api = {
      select: () => api,
      insert: () => Promise.resolve({ data: null, error: db.error }),
      eq: () => api,
      order: () => api,
      limit: () => api,
      range: () => api,
      maybeSingle: () => Promise.resolve({ data: null, error: db.error }),
    }
    return api
  }
  return { supabase: { from: () => query() } }
})

import { ApiError, addReview, fail, getReviewStats } from '../../src/lib/queries.js'

const kind = (error, options) => {
  const mapped = fail(error, options)
  expect(mapped).toBeInstanceOf(ApiError)
  return mapped.kind
}

beforeEach(() => {
  db.error = null
})

describe('fail', () => {
  it('treats the empty code of a failed fetch as a network error', () => {
    expect(kind({ code: '', message: 'TypeError: fetch failed' })).toBe('network')
  })

  it('treats a missing code as a server error, not a network error', () => {
    expect(kind({ message: '<html>502 Bad Gateway</html>', status: 502 })).toBe('server')
    expect(kind({ message: 'something odd happened' })).toBe('server')
  })

  it('treats a check or not-null violation as invalid', () => {
    expect(kind({ code: '23514', status: 400 })).toBe('invalid')
    expect(kind({ code: '23502', status: 400 })).toBe('invalid')
  })

  it('treats 42501 as invalid only when writing', () => {
    expect(kind({ code: '42501', status: 401 }, { writing: true })).toBe('invalid')
    expect(kind({ code: '42501', status: 401 })).toBe('server')
  })

  it('treats an auth, column, or rpc error as server', () => {
    for (const code of ['PGRST301', '42703', 'PGRST202', 'PGRST002']) {
      expect(kind({ code, status: 500 })).toBe('server')
    }
  })
})

describe('query functions', () => {
  it('maps a refused review insert to invalid', async () => {
    db.error = { code: '42501', status: 401, message: 'new row violates row-level security policy' }
    await expect(addReview({ restaurantId: 2, username: 'Ali', rating: 4, body: 'Sedap' }))
      .rejects.toMatchObject({ name: 'ApiError', kind: 'invalid' })
  })

  it('maps 42501 on a read to server', async () => {
    db.error = { code: '42501', status: 401, message: 'permission denied' }
    await expect(getReviewStats(2)).rejects.toMatchObject({ name: 'ApiError', kind: 'server' })
  })

  it('maps a server response without a code to server', async () => {
    db.error = { message: '<html>Bad gateway</html>', status: 502 }
    await expect(getReviewStats(2)).rejects.toMatchObject({ name: 'ApiError', kind: 'server' })
  })
})
