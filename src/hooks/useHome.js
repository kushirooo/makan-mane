import { useQuery } from '@tanstack/react-query'
import { getHome } from '../lib/queries.js'

/** Home sections from the collection view. Empty sections are already left out by the query. */
export function useHome() {
  return useQuery({
    queryKey: ['home'],
    queryFn: getHome,
  })
}
