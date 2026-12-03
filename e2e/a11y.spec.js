import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
const BLOCKING = new Set(['serious', 'critical'])

// The seed points at image files that are not shipped, so every storage image answers with
// one pixel. That keeps the image elements (and their alt text) in the tree for the scan.
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

test.beforeEach(async ({ page }) => {
  await page.route('**/storage/v1/object/public/images/**', (route) => route.fulfill({
    status: 200,
    contentType: 'image/png',
    body: PIXEL,
  }))
})

/** Waits for the webfonts, so contrast is measured on the text that is really painted. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
}

function summarize(violations) {
  return violations.map((violation) => {
    const nodes = violation.nodes.map((node) => {
      const target = node.target.join(' ')
      const detail = (node.failureSummary || node.html || '').split('\n')[0]
      return `    ${target} -> ${detail}`
    })
    return `  ${violation.id} [${violation.impact}] ${violation.help}\n${nodes.join('\n')}`
  }).join('\n')
}

/**
 * Runs axe with the requested tags and fails on serious or critical violations. Lighter
 * findings are attached to the report and printed, but do not fail the run.
 */
async function expectNoBlockingViolations(page, testInfo, { include } = {}) {
  await settle(page)
  let builder = new AxeBuilder({ page }).withTags(TAGS)
  if (include) builder = builder.include(include)
  const { violations } = await builder.analyze()

  const blocking = violations.filter((violation) => BLOCKING.has(violation.impact))
  const lighter = violations.filter((violation) => !BLOCKING.has(violation.impact))

  if (lighter.length > 0) {
    console.log(`[a11y] ${testInfo.title}: ${lighter.length} moderate/minor finding(s)\n${summarize(lighter)}`)
    await testInfo.attach('moderate-minor-violations', {
      contentType: 'application/json',
      body: JSON.stringify(lighter.map(({ id, impact, help, nodes }) => ({
        id,
        impact,
        help,
        targets: nodes.map((node) => node.target),
      })), null, 2),
    })
  }

  expect(blocking, `axe serious/critical violations on "${testInfo.title}":\n${summarize(blocking)}`).toEqual([])
}

const homeReady = async (page) => {
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
}

const detailReady = async (page) => {
  await expect(page.getByRole('heading', { level: 1, name: 'Sample Place 01' })).toBeVisible()
  await expect(page.getByText('Info checked 20/11/2026')).toBeVisible()
}

async function openFortune(page) {
  await page.goto('/')
  await homeReady(page)
  await page.getByRole('button', { name: 'Roll for a place' }).click()
  const dialog = page.getByRole('dialog', { name: 'Fortune cylinder' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Tap the cylinder to roll' })).toBeVisible()
  return dialog
}

async function openMenuViewer(page) {
  await page.goto('/restaurant/1')
  await detailReady(page)
  await page.getByRole('button', { name: 'Open menu photo 1' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('img', { name: 'Menu photo 1 of 2' })).toBeVisible()
  return dialog
}

test.describe('axe with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('Home', async ({ page }, testInfo) => {
    await page.goto('/')
    await homeReady(page)
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Search', async ({ page }, testInfo) => {
    await page.goto('/search')
    await expect(page.getByRole('heading', { name: 'Food Types' })).toBeVisible()
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Results', async ({ page }, testInfo) => {
    await page.goto('/results?q=sample')
    await expect(page.getByRole('heading', { level: 1, name: 'sample' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Results' }).getByRole('link').first()).toBeVisible()
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Detail', async ({ page }, testInfo) => {
    await page.goto('/restaurant/1')
    await detailReady(page)
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Detail with the hours table expanded', async ({ page }, testInfo) => {
    await page.goto('/restaurant/1')
    await detailReady(page)
    const toggle = page.getByRole('button', { name: /Operating Hours/ })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page.locator('.hours-table__day', { hasText: 'Sunday' })).toBeVisible()
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Reviews', async ({ page }, testInfo) => {
    await page.goto('/restaurant/1/reviews')
    await expect(page.getByRole('list', { name: 'Reviews' }).getByRole('listitem')).toHaveCount(3)
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Review form', async ({ page }, testInfo) => {
    await page.goto('/restaurant/1/reviews/new')
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible()
    // Pick a rating so the filled and checked star states are part of the scan.
    await page.getByRole('radio', { name: '4 stars' }).click()
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Saved', async ({ page }, testInfo) => {
    await page.addInitScript(() => window.localStorage.setItem('mane.saved', JSON.stringify([1, 2, 3])))
    await page.goto('/saved')
    await expect(page.getByRole('list', { name: 'Saved places' }).getByRole('link')).toHaveCount(3)
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Fortune popup', async ({ page }, testInfo) => {
    await openFortune(page)
    await expectNoBlockingViolations(page, testInfo, { include: '.fortune-modal' })
  })

  test('Menu viewer', async ({ page }, testInfo) => {
    await openMenuViewer(page)
    await expectNoBlockingViolations(page, testInfo, { include: '.menu-gallery__viewer' })
  })
})

test.describe('axe with motion enabled', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('Home', async ({ page }, testInfo) => {
    await page.goto('/')
    await homeReady(page)
    await expectNoBlockingViolations(page, testInfo)
  })

  test('Detail', async ({ page }, testInfo) => {
    await page.goto('/restaurant/1')
    await detailReady(page)
    await expectNoBlockingViolations(page, testInfo)
  })
})

/** Every visible link, button, input, textarea and radio must be at least 44 by 44 px. */
async function measureControls(root) {
  const controls = root.locator('a, button, input, textarea')
  const offenders = []
  const count = await controls.count()

  for (let index = 0; index < count; index += 1) {
    const control = controls.nth(index)
    if (!(await control.isVisible())) continue
    const box = await control.boundingBox()
    const description = await control.evaluate((node) => {
      const label = node.getAttribute('aria-label')
        || node.getAttribute('placeholder')
        || (node.textContent || '').trim().slice(0, 60)
        || node.tagName.toLowerCase()
      return `${node.tagName.toLowerCase()} "${label}"`
    })
    if (box === null) {
      offenders.push(`${description} is not laid out`)
      continue
    }
    if (box.width < 44 || box.height < 44) {
      offenders.push(`${description} is ${Math.round(box.width)}x${Math.round(box.height)}`)
    }
  }

  return offenders
}

/** The smallest font size of any element that paints its own text. */
async function smallestText(root) {
  return root.evaluate((element) => Math.min(
    Number.POSITIVE_INFINITY,
    ...[...element.querySelectorAll('*')]
      .filter((node) => getComputedStyle(node).display !== 'none'
        && getComputedStyle(node).visibility !== 'hidden'
        && node.getClientRects().length > 0)
      .filter((node) => [...node.childNodes].some(
        (child) => child.nodeType === Node.TEXT_NODE && child.textContent.trim() !== '',
      ))
      .map((node) => Number.parseFloat(getComputedStyle(node).fontSize)),
  ))
}

const SCREENS = [
  {
    name: 'Home',
    open: async (page) => {
      await page.goto('/')
      await homeReady(page)
    },
  },
  {
    name: 'Search',
    open: async (page) => {
      await page.goto('/search')
      await expect(page.getByRole('heading', { name: 'Food Types' })).toBeVisible()
    },
  },
  {
    name: 'Results',
    open: async (page) => {
      await page.goto('/results?q=sample')
      await expect(page.getByRole('list', { name: 'Results' }).getByRole('link').first()).toBeVisible()
    },
  },
  {
    name: 'Detail',
    open: async (page) => {
      await page.goto('/restaurant/1')
      await detailReady(page)
    },
  },
  {
    name: 'Detail, hours expanded',
    open: async (page) => {
      await page.goto('/restaurant/1')
      await detailReady(page)
      await page.getByRole('button', { name: /Operating Hours/ }).click()
      await expect(page.locator('.hours-table__day', { hasText: 'Sunday' })).toBeVisible()
    },
  },
  {
    name: 'Reviews',
    open: async (page) => {
      await page.goto('/restaurant/1/reviews')
      await expect(page.getByRole('list', { name: 'Reviews' }).getByRole('listitem')).toHaveCount(3)
    },
  },
  {
    name: 'Review form',
    open: async (page) => {
      await page.goto('/restaurant/1/reviews/new')
      await expect(page.getByRole('button', { name: 'Send' })).toBeVisible()
      await page.getByRole('radio', { name: '4 stars' }).click()
    },
  },
  {
    name: 'Saved',
    open: async (page) => {
      await page.goto('/saved')
      await expect(page.getByRole('list', { name: 'Saved places' }).getByRole('link')).toHaveCount(3)
    },
  },
  {
    name: 'Fortune popup',
    open: async (page) => {
      await openFortune(page)
    },
    scope: (page) => page.locator('.fortune-modal'),
  },
  {
    name: 'Menu viewer',
    open: async (page) => {
      await openMenuViewer(page)
    },
    scope: (page) => page.locator('.menu-gallery__viewer'),
  },
]

test.describe('tap targets and text size', () => {
  test.use({ reducedMotion: 'reduce' })

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('mane.saved', JSON.stringify([1, 2, 3])))
  })

  test('every screen meets the tap target and text size floors', async ({ page }) => {
    for (const screen of SCREENS) {
      await screen.open(page)
      const root = screen.scope ? screen.scope(page) : page.locator('body')

      const offenders = await measureControls(root)
      expect(offenders, `${screen.name} has controls under 44x44`).toEqual([])

      const smallest = await smallestText(root)
      expect(smallest, `${screen.name} has text under 12px`).toBeGreaterThanOrEqual(12)
    }
  })
})

/** Walks the keyboard tab order and checks the focus ring that :focus-visible paints. */
async function focusStops(page, max = 80) {
  await page.evaluate(() => {
    document.activeElement?.blur?.()
    window.__a11ySeen = new WeakSet()
  })
  const stops = []

  for (let press = 0; press < max; press += 1) {
    await page.keyboard.press('Tab')
    const stop = await page.evaluate(() => {
      const active = document.activeElement
      if (!active || active === document.body) return null
      const seen = window.__a11ySeen
      if (seen.has(active)) return null
      seen.add(active)

      const hasRing = (style) => style.outlineStyle !== 'none'
        && Number.parseFloat(style.outlineWidth) >= 2
      const style = getComputedStyle(active)
      const wrapper = active.closest('.search-bar')
      const label = active.getAttribute('aria-label')
        || active.getAttribute('placeholder')
        || (active.textContent || '').trim().slice(0, 50)
        || active.tagName.toLowerCase()

      return {
        name: `${active.tagName.toLowerCase()} "${label}"`,
        ring: hasRing(style),
        wrapperRing: wrapper ? hasRing(getComputedStyle(wrapper)) : false,
      }
    })
    if (!stop) break
    stops.push(stop)
  }

  return stops
}

test.describe('visible focus', () => {
  test.use({ reducedMotion: 'reduce' })

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('mane.saved', JSON.stringify([1, 2, 3])))
  })

  test('every keyboard focus stop shows a focus ring', async ({ page }) => {
    for (const screen of SCREENS) {
      await screen.open(page)
      const stops = await focusStops(page)
      expect(stops.length, `${screen.name} has no focus stops`).toBeGreaterThan(0)
      const missing = stops
        .filter((stop) => !stop.ring && !stop.wrapperRing)
        .map((stop) => stop.name)
      expect(missing, `${screen.name} has focus stops without a visible outline`).toEqual([])
    }
  })
})

test.describe('structure and images', () => {
  test.use({ reducedMotion: 'reduce' })

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem('mane.saved', JSON.stringify([1, 2, 3])))
  })

  test('every screen has one h1, one main and ordered headings', async ({ page }) => {
    for (const screen of SCREENS) {
      await screen.open(page)
      const structure = await page.evaluate(() => {
        const levels = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
          .map((heading) => Number(heading.tagName[1]))
        const jumps = []
        for (let index = 1; index < levels.length; index += 1) {
          if (levels[index] > levels[index - 1] + 1) {
            jumps.push(`${levels[index - 1]} -> ${levels[index]}`)
          }
        }
        return {
          h1: document.querySelectorAll('h1').length,
          main: document.querySelectorAll('main').length,
          jumps,
          missingAlt: [...document.querySelectorAll('img')].filter((image) => !image.hasAttribute('alt')).length,
        }
      })

      expect(structure.h1, `${screen.name} has one h1`).toBe(1)
      expect(structure.main, `${screen.name} has one main landmark`).toBe(1)
      expect(structure.jumps, `${screen.name} skips a heading level`).toEqual([])
      expect(structure.missingAlt, `${screen.name} has an image without alt`).toBe(0)
    }
  })

  test('menu photos carry descriptive alt text', async ({ page }) => {
    const dialog = await openMenuViewer(page)

    await expect(dialog.locator('.menu-gallery__image')).toHaveAttribute('alt', 'Menu photo 1 of 2')

    await dialog.getByRole('button', { name: 'Next photo' }).click()
    await expect(dialog.locator('.menu-gallery__image')).toHaveAttribute('alt', 'Menu photo 2 of 2')
  })
})

test.describe('reduced motion', () => {
  test('CSS transitions are disabled when the user asks for reduced motion', async ({ page }) => {
    await page.goto('/restaurant/1')
    await detailReady(page)

    const read = async (selector) => page.locator(selector).first().evaluate((element) => ({
      transition: getComputedStyle(element).transitionDuration,
      animation: getComputedStyle(element).animationDuration,
    }))
    const seconds = (value) => Math.max(...value.split(',').map((part) => {
      const trimmed = part.trim()
      return trimmed.endsWith('ms') ? Number.parseFloat(trimmed) / 1000 : Number.parseFloat(trimmed)
    }))

    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const moving = await read('.hours-table__chevron')
    expect(seconds(moving.transition)).toBeGreaterThan(0)

    // The zoomed image lives in the viewer, so open it before reading its transition.
    await page.getByRole('button', { name: 'Open menu photo 1' }).click()
    await expect(page.getByRole('dialog').getByRole('img', { name: 'Menu photo 1 of 2' })).toBeVisible()

    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)

    for (const selector of ['.hours-table__chevron', '.menu-gallery__image']) {
      const style = await read(selector)
      expect(seconds(style.transition), `${selector} transition`).toBeLessThanOrEqual(0.001)
      expect(seconds(style.animation), `${selector} animation`).toBeLessThanOrEqual(0.001)
    }
  })
})
