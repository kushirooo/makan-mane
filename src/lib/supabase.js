// The app's Supabase client. Uses only the anon key.
// Vite replaces import.meta.env at build time in the browser. The Node test scripts run
// this same file, where import.meta.env does not exist, so the variables can also come
// from the environment there.
import { createClient } from '@supabase/supabase-js';

const env = import.meta.env ?? globalThis.process?.env ?? {};

export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
