import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    include: ['tests/**/*.test.{js,jsx}'],
    // tests/contract runs under node:test against Postgres and PostgREST (see run.sh),
    // so the jsdom runner must not pick those files up.
    exclude: [...configDefaults.exclude, 'tests/contract/**'],
    // The library builds its Supabase client on import. Unit tests never call the network,
    // but the module still needs a URL and a key to create the client.
    env: {
      VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
      VITE_SUPABASE_ANON_KEY: 'unit-test-anon-key',
    },
  },
})
