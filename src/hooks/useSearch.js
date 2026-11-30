import { useInfiniteQuery } from '@tanstack/react-query'
import { searchRestaurants } from '../lib/queries.js'

const PARAM = { text: 'q', food: 'food', location: 'loc', price: 'price' }
const MAX_IDS = 50
const MAX_TEXT = 100

function parseNumbers(value) {
  if (!value) return []
  const ids = value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number)
    .filter((id) => Number.isSafeInteger(id) && id > 0)
  return [...new Set(ids)]
}

/** A filter group keeps at most 50 ids, in URL order, with duplicates removed. */
function parseIds(value) {
  return parseNumbers(value).slice(0, MAX_IDS)
}

/** The text keeps its casing and punctuation; it is trimmed, then capped by code points. */
function parseText(value) {
  return [...String(value ?? '').trim()].slice(0, MAX_TEXT).join('')
}

/**
 * Reads the Results filters from URL parameters. Missing or empty values mean no filter,
 * and the text arrives trimmed but otherwise exactly as typed, so `%`, `_` and `*` survive
 * for the query to escape.
 */
export function parseSearchParams(input) {
  const params = input instanceof URLSearchParams ? input : new URLSearchParams(input ?? '')
  return {
    text: parseText(params.get(PARAM.text)),
    foodTypeIds: parseIds(params.get(PARAM.food)),
    locationIds: parseIds(params.get(PARAM.location)),
    priceLevels: parseNumbers(params.get(PARAM.price))
      .filter((level) => level >= 1 && level <= 4),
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

function serializeIds(ids) {
  return [...new Set(ids)]
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .join(',')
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
