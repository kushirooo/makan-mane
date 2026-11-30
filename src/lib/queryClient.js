import { QueryClient } from '@tanstack/react-query';

// Reads are not retried by the query client: supabase-js already retries a failed GET
// three times, so a second layer only delays the error by about half a minute. Writes are
// not retried either, because a repeat could post the same review twice or reroll fortune.
// Five minutes matches how fresh the data behind these screens needs to be.
export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 5 * 60 * 1000 } },
});
