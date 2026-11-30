#!/usr/bin/env node
// Recolors a Lottie animation so that every color is the nearest brand palette color.
//
// Usage: node scripts/recolor-lottie.mjs <source.json> [output.json]
// The output defaults to src/assets/fortune-cylinder.json (minified).
//
// Colors are matched with the CIE Lab Euclidean distance (CIE76) under D65.
// Alpha and layer/shape opacity are never touched. Handled color fields:
// shape fills and strokes (static or keyframed), gradient stops, solid layers,
// color-control effects, and text document fill/stroke colors.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const PALETTE = [
  { name: 'Brand Maroon', hex: '#7A0F14' },
  { name: 'Brand Yellow', hex: '#FFC93C' },
  { name: 'Canvas White', hex: '#FBFBFB' },
  { name: 'Warm Cream', hex: '#FFF3D6' },
  { name: 'Accent Orange', hex: '#FF6200' },
  { name: 'Status Green', hex: '#34A853' },
]

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const rgbToHex = (rgb) =>
  '#' +
  rgb
    .map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()

// sRGB (0..1) to CIE Lab, D65 white point.
function toLab([r, g, b]) {
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const [lr, lg, lb] = [r, g, b].map(lin)
  const x = (0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb) / 0.95047
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb
  const z = (0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb) / 1.08883
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)
  const [fx, fy, fz] = [x, y, z].map(f)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

const deltaE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

const palette = PALETTE.map((p) => {
  const rgb = hexToRgb(p.hex)
  return { ...p, rgb, lab: toLab(rgb) }
})

// Result of every mapping, keyed by "source hex -> palette name".
const summary = new Map()

function nearest(rgb) {
  const lab = toLab(rgb)
  let best = palette[0]
  let bestDistance = Infinity
  for (const p of palette) {
    const d = deltaE(lab, p.lab)
    if (d < bestDistance) {
      best = p
      bestDistance = d
    }
  }
  return { color: best, distance: bestDistance }
}

function record(sourceRgb, color, distance, where) {
  const key = `${rgbToHex(sourceRgb)}|${color.name}`
  const entry = summary.get(key) ?? {
    source: rgbToHex(sourceRgb),
    target: color,
    count: 0,
    distance,
    where: new Set(),
  }
  entry.count += 1
  entry.where.add(where)
  summary.set(key, entry)
}

// Rewrites the first three numbers of `arr` in place; later entries (alpha) stay as they are.
function recolorTriplet(arr, where) {
  const { color, distance } = nearest(arr.slice(0, 3))
  record(arr.slice(0, 3), color, distance, where)
  const out = color.rgb.map((v) => Math.round(v * 1e4) / 1e4)
  arr[0] = out[0]
  arr[1] = out[1]
  arr[2] = out[2]
}

const isNumbers = (v, min) =>
  Array.isArray(v) && v.length >= min && v.every((n) => typeof n === 'number')

// A Lottie property is either static (`k` is a value) or keyframed (`k` is a list of keyframes
// with `s` start and, in older files, `e` end values).
function recolorProperty(prop, where) {
  if (!prop || typeof prop !== 'object') return
  if (isNumbers(prop.k, 3)) {
    recolorTriplet(prop.k, where)
  } else if (Array.isArray(prop.k)) {
    for (const kf of prop.k) {
      if (!kf || typeof kf !== 'object') continue
      if (isNumbers(kf.s, 3)) recolorTriplet(kf.s, where)
      if (isNumbers(kf.e, 3)) recolorTriplet(kf.e, where)
    }
  }
}

// Gradient stops are stored flat as [offset, r, g, b, ...] for `p` stops. Any alpha stops that
// follow are [offset, alpha] pairs and are left untouched.
function recolorGradient(g, where) {
  if (!g || typeof g !== 'object' || !g.k) return
  const stops = g.p ?? 0
  const fix = (flat) => {
    if (!isNumbers(flat, stops * 4)) return
    for (let i = 0; i < stops; i += 1) {
      const rgb = flat.slice(i * 4 + 1, i * 4 + 4)
      const { color, distance } = nearest(rgb)
      record(rgb, color, distance, where)
      color.rgb.forEach((v, j) => {
        flat[i * 4 + 1 + j] = Math.round(v * 1e4) / 1e4
      })
    }
  }
  const k = g.k.k
  if (isNumbers(k, 4)) fix(k)
  else if (Array.isArray(k)) {
    for (const kf of k) {
      if (kf && typeof kf === 'object') {
        fix(kf.s)
        fix(kf.e)
      }
    }
  }
}

function walk(node) {
  if (Array.isArray(node)) {
    node.forEach(walk)
    return
  }
  if (!node || typeof node !== 'object') return

  if ((node.ty === 'fl' || node.ty === 'st') && node.c) recolorProperty(node.c, node.ty === 'fl' ? 'fill' : 'stroke')
  if ((node.ty === 'gf' || node.ty === 'gs') && node.g) recolorGradient(node.g, 'gradient')
  // Solid layer color is a hex string.
  if (node.ty === 1 && typeof node.sc === 'string' && /^#[0-9a-fA-F]{6}$/.test(node.sc)) {
    const rgb = hexToRgb(node.sc)
    const { color, distance } = nearest(rgb)
    record(rgb, color, distance, 'solid layer')
    node.sc = color.hex.toLowerCase()
  }
  // Color-control effect values (effect parameter type 2).
  if (node.ty === 2 && node.v && typeof node.v === 'object' && 'k' in node.v) recolorProperty(node.v, 'effect')
  // Text documents carry fill (fc) and stroke (sc) colors per keyframe.
  if (node.fc && isNumbers(node.fc, 3)) recolorTriplet(node.fc, 'text')
  if (node.sc && isNumbers(node.sc, 3)) recolorTriplet(node.sc, 'text')

  Object.values(node).forEach(walk)
}

function main() {
  const [, , input, output] = process.argv
  if (!input) {
    console.error('Usage: node scripts/recolor-lottie.mjs <source.json> [output.json]')
    process.exit(1)
  }
  const target =
    output ??
    resolve(dirname(fileURLToPath(import.meta.url)), '../src/assets/fortune-cylinder.json')

  const data = JSON.parse(readFileSync(resolve(input), 'utf8'))
  walk(data)

  mkdirSync(dirname(resolve(target)), { recursive: true })
  const text = JSON.stringify(data)
  writeFileSync(target, text)

  const rows = [...summary.values()].sort((a, b) => b.count - a.count)
  console.log('Color mapping (source -> palette, uses, Lab distance, where):')
  for (const r of rows) {
    console.log(
      `  ${r.source} -> ${r.target.hex} ${r.target.name}  x${r.count}  dE=${r.distance.toFixed(1)}  [${[...r.where].join(', ')}]`,
    )
  }
  const total = rows.reduce((n, r) => n + r.count, 0)
  console.log(`Recolored ${total} color values (${rows.length} distinct mappings).`)
  console.log(`Wrote ${target} (${(Buffer.byteLength(text) / 1024).toFixed(1)} KB)`)
}

main()
