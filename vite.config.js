import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** The installable app identity. Also read by the manifest unit test. */
export const pwaManifest = {
  name: 'MANE?',
  short_name: 'MANE?',
  description: 'Where to eat near UTM, decided in seconds.',
  theme_color: '#7A0F14',
  background_color: '#FBFBFB',
  display: 'standalone',
  start_url: '/',
  scope: '/',
  lang: 'en',
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    {
      src: '/icons/icon-maskable-512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
}

/**
 * Precache the built app files only. No runtime caching is configured, so Supabase REST
 * and Storage requests always go to the network; the denylist keeps them out of the
 * navigation fallback as well.
 */
export const pwaWorkbox = {
  globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest,woff,woff2}'],
  navigateFallback: 'index.html',
  navigateFallbackDenylist: [/^\/rest\/v1\//, /^\/storage\/v1\//],
  runtimeCaching: [],
  cleanupOutdatedCaches: true,
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: false },
      manifest: pwaManifest,
      workbox: pwaWorkbox,
    }),
  ],
  optimizeDeps: {
    // The fortune popup, and with it lottie-react, is lazy. Pre-bundling it stops a cold
    // Vite cache from re-optimising and reloading the page in the middle of a test run.
    include: ['lottie-react'],
  },
})
