import { beforeEach, describe, expect, it, vi } from 'vitest'

// Record what the library sends instead of calling a server.
const calls = vi.hoisted(() => ({ list: [], rpc: [] }))

vi.mock('../../src/lib/supabase.js', () => {
  const query = (table) => {
    const api = new Proxy({}, {
      get: (_, method) => {
        if (method === 'then') return (resolve) => resolve({ data: [], error: null })
        if (method === 'maybeSingle') return () => Promise.resolve({ data: null, error: null })
        return (...args) => {
          calls.list.push({ table, method, args })
          return api
        }
      },
    })
    return api
  }
  return {
    supabase: {
      from: (table) => query(table),
      rpc: (name, params) => {
        calls.rpc.push({ name, params })
        return Promise.resolve({ data: [], error: null })
      },
    },
  }
})

import { getRestaurant, rollFortune, searchRestaurants } from '../../src/lib/queries.js'

const used = (method) => calls.list.filter((call) => call.method === method).map((call) => call.args)

beforeEach(() => {
  calls.list = []
  calls.rpc = []
})

describe('searchRestaurants location filter', () => {
  it('matches any of the place tags with an array overlap, not the main location', async () => {
    await searchRestaurants({ locationIds: [4, 7] })

    expect(used('overlaps')).toEqual([['location_ids', [4, 7]]])
    expect(used('in').filter(([column]) => column === 'location_id')).toEqual([])
  })

  it('adds no location filter when no chip is picked', async () => {
    await searchRestaurants({ foodTypeIds: [2], priceLevels: [1, 2] })

    expect(used('overlaps')).toEqual([['food_type_ids', [2]]])
    expect(used('in')).toEqual([['price_level', [1, 2]]])
  })

  it('asks for the new tag columns on every card', async () => {
    await searchRestaurants()

    const [columns] = used('select')[0]
    expect(columns).toContain('location_ids')
    expect(columns).toContain('location_groups')
    expect(columns).toContain('location_id, location_group')
  })
})

describe('rollFortune location groups', () => {
  it('sends college, faculty and arked for Campus', async () => {
    await rollFortune({ campus: true })

    expect(calls.rpc).toEqual([{ name: 'random_restaurant', params: { p_location_groups: ['kolej', 'fakulti', 'arked'] } }])
  })

  it('sends only out of campus for Outside', async () => {
    await rollFortune({ outside: true })

    expect(calls.rpc[0].params).toEqual({ p_location_groups: ['luar'] })
  })

  it('sends no group filter when both or neither is picked', async () => {
    await rollFortune({ campus: true, outside: true })
    await rollFortune()

    expect(calls.rpc.map((call) => call.params)).toEqual([{}, {}])
  })
})

describe('getRestaurant main location', () => {
  it('embeds the main location through its own foreign key, not the tag table', async () => {
    await getRestaurant(1)

    const [columns] = used('select').find(([text]) => text.includes('location:locations'))
    expect(columns).toContain('location:locations!restaurants_location_id_fkey (id, code, name, location_group)')
  })
})
