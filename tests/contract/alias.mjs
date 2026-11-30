// Docker mode only: when src/lib/queries.js imports its own supabase.js, load the local
// test client in tests/contract/supabase.js instead. The Supabase run uses the app client
// directly, with VITE_SUPABASE_* set from the running stack, and does not use this file.
import { registerHooks } from 'node:module'

const app = new URL('../../src/lib/supabase.js', import.meta.url).href
const shim = new URL('./supabase.js', import.meta.url).href

registerHooks({
  resolve(specifier, context, next) {
    const result = next(specifier, context)
    return result.url === app ? { ...result, url: shim } : result
  },
})
