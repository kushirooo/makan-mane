// A client pointed at a port nothing listens on, so a request fails at the network layer.
// Nothing is sent, so this works the same against Docker or a local Supabase stack.
import { createClient } from '@supabase/supabase-js'

export const offline = createClient('http://127.0.0.1:1', 'offline-key', {
  auth: { persistSession: false, autoRefreshToken: false },
})
