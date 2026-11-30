import { describe, expect, it } from 'vitest'
import viteConfig, { pwaManifest, pwaWorkbox } from '../../vite.config.js'

describe('web app manifest', () => {
  it('describes an installable MANE? app', () => {
    expect(pwaManifest).toMatchObject({
      name: 'MANE?',
      short_name: 'MANE?',
      theme_color: '#7A0F14',
      background_color: '#FBFBFB',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      lang: 'en',
    })
  })

  it('lists the 192, 512 and maskable 512 icons', () => {
    const icons = pwaManifest.icons
    expect(icons).toHaveLength(3)

    const anywhere = icons.find((icon) => icon.sizes === '192x192')
    expect(anywhere).toMatchObject({ src: '/icons/icon-192.png', type: 'image/png' })
    expect(anywhere.purpose).toBe('any')

    const large = icons.find((icon) => icon.sizes === '512x512' && icon.purpose === 'any')
    expect(large).toMatchObject({ src: '/icons/icon-512.png', type: 'image/png' })

    const maskable = icons.find((icon) => icon.sizes === '512x512' && icon.purpose === 'maskable')
    expect(maskable).toMatchObject({ src: '/icons/icon-maskable-512.png', type: 'image/png' })
  })
})

describe('service worker', () => {
  it('serves the app shell from the precache and falls back to index.html', () => {
    expect(pwaWorkbox.navigateFallback).toBe('index.html')

    const patterns = pwaWorkbox.globPatterns.join(' ')
    for (const extension of ['js', 'css', 'html', 'png', 'svg', 'woff2']) {
      expect(patterns).toContain(extension)
    }
  })

  it('never lets a data request fall back to the app shell', () => {
    const denied = (path) => pwaWorkbox.navigateFallbackDenylist.some((pattern) => pattern.test(path))

    expect(denied('/rest/v1/restaurant_cards')).toBe(true)
    expect(denied('/storage/v1/object/public/images/cover.webp')).toBe(true)
    expect(denied('/restaurant/1')).toBe(false)
    expect(denied('/saved')).toBe(false)
  })

  it('does not runtime-cache data', () => {
    expect(pwaWorkbox.runtimeCaching).toEqual([])
  })
})

describe('development server', () => {
  it('pre-bundles the lazy animation player so a cold cache does not reload the page', () => {
    expect(viteConfig.optimizeDeps.include).toContain('lottie-react')
  })
})
