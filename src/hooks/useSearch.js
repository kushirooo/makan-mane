import { useInfiniteQuery } from '@tanstack/react-query'
import { searchRestaurants } from '../lib/queries.js'

const PARAM = { text: 'q', food: 'food', location: 'loc', price: 'price' }

/** Ids are positive whole numbers. Junk and duplicates in a URL are dropped. */
function parseIds(value) {
  if (!value) return []
  const ids = value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number)
    .filter((id) => id > 0)
  return [...new Set(ids)]
}

function serializeIds(ids) {
  return [...new Set(ids)]
    .filter((id) => Number.isInteger(id) && id > 0)
    .join(',')
}

/**
 * Reads the Results filters from URL parameters. Missing or empty values mean no filter,
 * and the text arrives trimmed but otherwise exactly as typed, so `%` and `_` survive for
 * the query to escape.
 */
export function parseSearchParams(input) {
  const params = input instanceof URLSearchParams ? input : new URLSearchParams(input ?? '')
  return {
    text: (params.get(PARAM.text) ?? '').trim(),
    foodTypeIds: parseIds(params.get(PARAM.food)),
    locationIds: parseIds(params.get(PARAM.location)),
    priceLevels: parseIds(params.get(PARAM.price)),
  }
}

/** Turns filters into a query string. Empty groups are left out. */
export function buildSearchParams({
  text = '',
  foodTypeIds = [],
  locationIds = [],
  priceLevels = [],
} = {}) {
  const parts = []
  const trimmed = String(text ?? '').trim()
  if (trimmed) parts.push(`${PARAM.text}=${encodeURIComponent(trimmed)}`)
  const food = serializeIds(foodTypeIds)
  if (food) parts.push(`${PARAM.food}=${food}`)
  const location = serializeIds(locationIds)
  if (location) parts.push(`${PARAM.location}=${location}`)
  const price = serializeIds(priceLevels)
  if (price) parts.push(`${PARAM.price}=${price}`)
  return parts.join('&')
}

/** Results pages, 20 at a time, following the nextPage the query returns. */
export function useSearchResults(filters) {
  return useInfiniteQuery({
    queryKey: ['search', filters],
    queryFn: ({ pageParam }) => searchRestaurants({ ...filters, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextPage,
  })
}
