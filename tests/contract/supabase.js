// Docker mode only: talks to a local PostgREST at its root with no JWT, so it strips
// /rest/v1 and the key headers. The app uses src/lib/supabase.js; alias.mjs swaps this
// file in for the Docker run only.
/* global process */
import { createClient } from '@supabase/supabase-js'

const base = process.env.REST_URL ?? 'http://127.0.0.1:3901'

export const supabase = createClient(base, 'test-anon-key', {
  auth: { persistSession: false, autoRefreshToken: false },
  global: {
    fetch: (url, init = {}) => {
      const headers = new Headers(init.headers)
      headers.delete('authorization')
      headers.delete('apikey')
      return globalThis.fetch(String(url).replace('/rest/v1', ''), { ...init, headers })
    },
  },
})
