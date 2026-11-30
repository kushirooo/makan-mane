#!/usr/bin/env node
// Renders the app icon in headless Chromium and writes the PNGs used by the manifest,
// the favicon and the iOS home screen. Run with: npm run icons
import { mkdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fontPath = resolve(root, 'node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2')

const MAROON = '#7A0F14'
const YELLOW = '#FFC93C'
const ORANGE = '#FF6200'
const CREAM = '#FFF3D6'

const fontData = (await readFile(fontPath)).toString('base64')

/**
 * The bubble artwork. `inset` shrinks it towards the centre; the maskable icon uses it to
 * keep the whole bubble and its shadow inside the central 80% safe zone.
 */
function iconSvg(inset = 1) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="${CREAM}" />
  <g
    transform="translate(256 256) scale(${inset}) translate(-263 -253)"
    style="filter: drop-shadow(14px 14px 0 ${MAROON})"
  >
    <rect x="48" y="92" width="416" height="248" rx="48" fill="${YELLOW}" stroke="${MAROON}" stroke-width="12" />
    <path d="M126 338 L94 410 L208 338 Z" fill="${YELLOW}" />
    <path d="M126 340 L94 410 L208 340" fill="none" stroke="${MAROON}" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" />
    <text x="256" y="254" text-anchor="middle" font-family="Inter" font-size="112" font-weight="700" letter-spacing="-2" fill="${MAROON}">mane<tspan fill="${ORANGE}">?</tspan></text>
  </g>
</svg>`
}

function html(svg) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      @font-face {
        font-family: 'Inter';
        font-style: normal;
        font-weight: 700;
        font-display: block;
        src: url(data:font/woff2;base64,${fontData}) format('woff2');
      }
      html,
      body {
        width: 100%;
        height: 100%;
        margin: 0;
        background: ${CREAM};
      }
      svg {
        display: block;
        width: 100%;
        height: 100%;
      }
    </style>
  </head>
  <body>${svg}</body>
</html>`
}

function pngSize(buffer) {
  if (buffer.length < 24 || buffer.toString('ascii', 1, 4) !== 'PNG') {
    throw new Error('not a PNG')
  }
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) }
}

const targets = [
  { path: 'public/icons/icon-192.png', size: 192, inset: 1 },
  { path: 'public/icons/icon-512.png', size: 512, inset: 1 },
  { path: 'public/icons/icon-maskable-512.png', size: 512, inset: 0.72 },
  { path: 'public/favicon.png', size: 64, inset: 1 },
  { path: 'public/apple-touch-icon.png', size: 180, inset: 1 },
]

await mkdir(resolve(root, 'public/icons'), { recursive: true })

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 })

  for (const target of targets) {
    const output = resolve(root, target.path)
    await page.setViewportSize({ width: target.size, height: target.size })
    await page.setContent(html(iconSvg(target.inset)), { waitUntil: 'load' })
    await page.evaluate(async () => {
      await document.fonts.load('700 112px Inter')
      await document.fonts.ready
    })
    await page.screenshot({ path: output, type: 'png' })

    const { width, height } = pngSize(await readFile(output))
    if (width !== target.size || height !== target.size) {
      throw new Error(`${target.path} is ${width}x${height}, expected ${target.size}x${target.size}`)
    }
    console.log(`${target.path} ${width}x${height}`)
  }
} finally {
  await browser.close()
}
