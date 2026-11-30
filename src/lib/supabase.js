// The app's Supabase client. Uses only the anon key.
// Vite replaces import.meta.env at build time in the browser. The Node test scripts run
// this same file, where import.meta.env does not exist, so the variables can also come
// from the environment there.
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env ?? globalThis.process?.env ?? {};
const url = env.VITE_SUPABASE_URL;
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const configured = Boolean(url) && Boolean(anonKey);

if (!configured) {
  // createClient throws on a missing URL or key, which would blank the whole app. Build it
  // from a placeholder instead, so the first request fails like an offline one and the
  // screens show their normal error state.
  console.warn(
    '[supabase] VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set. '
      + 'Using a placeholder client until both are added to .env and the dev server is restarted.',
  );
}

export const supabase = createClient(
  configured ? url : 'http://localhost:0',
  configured ? anonKey : 'missing-anon-key',
);
