import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Vitest runs from the project root; a URL built here would be jsdom's, not Node's.
const FILE = resolve(globalThis.process.cwd(), 'src/assets/fortune-cylinder.json')

const PALETTE = {
  maroon: '#7A0F14',
  yellow: '#FFC93C',
  white: '#FBFBFB',
  cream: '#FFF3D6',
  orange: '#FF6200',
  green: '#34A853',
}
const TOLERANCE = 0.002

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const PALETTE_RGB = Object.values(PALETTE).map(hexToRgb)

const isNumArray = (v, min) => Array.isArray(v) && v.length >= min && v.every((n) => typeof n === 'number')

// Collects every color triplet used by shape fills and strokes, gradient stops,
// solid layers, effect color controls, and any other `c`/`sc` style color field.
function collectColors(root) {
  const found = []
  const addAnimated = (prop, where) => {
    if (!prop) return
    const k = prop.k
    if (isNumArray(k, 3)) {
      found.push({ rgb: k.slice(0, 3), where })
    } else if (Array.isArray(k)) {
      k.forEach((kf) => {
        for (const key of ['s', 'e']) {
          if (isNumArray(kf?.[key], 3)) found.push({ rgb: kf[key].slice(0, 3), where })
        }
      })
    }
  }
  const addGradient = (g, where) => {
    const count = g?.p ?? 0
    const addStops = (flat) => {
      for (let i = 0; i < count; i += 1) {
        found.push({ rgb: flat.slice(i * 4 + 1, i * 4 + 4), where })
      }
    }
    if (isNumArray(g?.k?.k, 4)) addStops(g.k.k)
    else if (Array.isArray(g?.k?.k)) {
      g.k.k.forEach((kf) => {
        if (isNumArray(kf.s, 4)) addStops(kf.s)
        if (isNumArray(kf.e, 4)) addStops(kf.e)
      })
    }
  }
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk)
    if (!node || typeof node !== 'object') return
    if ((node.ty === 'fl' || node.ty === 'st') && node.c) addAnimated(node.c, node.ty)
    if ((node.ty === 'gf' || node.ty === 'gs') && node.g) addGradient(node.g, node.ty)
    if (typeof node.sc === 'string') found.push({ rgb: hexToRgb(node.sc), where: 'sc' })
    if (node.ty === 2 && node.v) addAnimated(node.v, 'effect')
    Object.values(node).forEach(walk)
  }
  walk(root)
  return found
}

describe('fortune cylinder animation', () => {
  const raw = readFileSync(FILE, 'utf8')
  const data = JSON.parse(raw)

  it('is valid Lottie JSON', () => {
    for (const key of ['v', 'fr', 'ip', 'op', 'w', 'h', 'layers']) {
      expect(data).toHaveProperty(key)
    }
    expect(typeof data.v).toBe('string')
    expect(Array.isArray(data.layers)).toBe(true)
    expect(data.layers.length).toBeGreaterThan(0)
    expect(data.op).toBeGreaterThan(data.ip)
    expect(data.fr).toBeGreaterThan(0)
  })

  it('is 512 by 512 at 60 fps and 1.2 seconds long', () => {
    expect(data.w).toBe(512)
    expect(data.h).toBe(512)
    expect(data.fr).toBe(60)
    expect((data.op - data.ip) / data.fr).toBeCloseTo(1.2, 5)
  })

  it('uses only palette colors', () => {
    const colors = collectColors(data)
    expect(colors.length).toBeGreaterThan(0)
    const stray = colors.filter(({ rgb }) =>
      !PALETTE_RGB.some((p) => p.every((v, i) => Math.abs(v - rgb[i]) <= TOLERANCE)),
    )
    expect(stray).toEqual([])
  })

  it('keeps the orange used for the question mark', () => {
    const orange = hexToRgb(PALETTE.orange)
    const hasOrange = collectColors(data).some(({ rgb }) =>
      orange.every((v, i) => Math.abs(v - rgb[i]) <= TOLERANCE),
    )
    expect(hasOrange).toBe(true)
  })

  it('is smaller than 100 KB', () => {
    expect(statSync(FILE).size).toBeLessThan(100 * 1024)
  })

  it('is minified', () => {
    expect(raw).toBe(JSON.stringify(data))
  })
})
