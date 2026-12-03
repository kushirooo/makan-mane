import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=1.559,103.638'
const wazeUrl = 'https://waze.com/ul?ll=1.559,103.638&navigate=yes'

async function openSeededPlace(page) {
  await page.goto('/restaurant/1')
  await expect(page.getByRole('heading', { level: 1, name: 'Sample Place 01' })).toBeVisible()
}

test('the detail page shows the seeded place', async ({ page }) => {
  await openSeededPlace(page)

  await expect(page.getByText('$ • < RM10')).toBeVisible()
  await expect(page.getByText('Halal • Vegetarian')).toBeVisible()
  await expect(page.getByText('Nasi Campur • Ayam Gepuk')).toBeVisible()
  await expect(page.getByText('Kolej Datin Seri Endon')).toBeVisible()
  await expect(page.getByText('Jalan Contoh 01, Skudai, Johor')).toBeVisible()
  await expect(page.getByText('Info checked 20/11/2026')).toBeVisible()
  await expect(page.getByText('Aina')).toBeVisible()

  // The tab bar belongs to Home and Saved only.
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})

test('the Maps and Waze buttons point at the coordinates', async ({ page }) => {
  await openSeededPlace(page)

  await expect(page.getByRole('link', { name: 'Google Maps' })).toHaveAttribute('href', mapsUrl)
  await expect(page.getByRole('link', { name: 'Waze' })).toHaveAttribute('href', wazeUrl)
})

test('the hours table starts collapsed and opens on tap', async ({ page }) => {
  await openSeededPlace(page)

  const toggle = page.getByRole('button', { name: /Operating Hours/ })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(page.locator('.hours-table__day', { hasText: 'Monday' })).toBeHidden()

  await toggle.click()

  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const day = (name) => page.locator('.hours-table__row', { has: page.locator('.hours-table__day', { hasText: name }) })
  await expect(day('Monday')).toBeVisible()
  await expect(day('Sunday')).toBeVisible()
  await expect(day('Monday').locator('.hours-table__slot')).toHaveText(['11:00 am – 3:00 pm', '6:00 pm – 10:00 pm'])
  await expect(day('Sunday')).toContainText('Closed')
  await expect(page.locator('.hours-table table')).toHaveCount(0)
})

test('saving the place fills the heart and persists across a reload', async ({ page }) => {
  await openSeededPlace(page)

  const save = page.getByRole('button', { name: 'Save' })
  await expect(save).toHaveAttribute('aria-pressed', 'false')

  await save.click()

  const saved = page.getByRole('button', { name: 'Remove from saved' })
  await expect(saved).toHaveAttribute('aria-pressed', 'true')
  await expect(saved.locator('svg')).toHaveClass(/detail-save__icon--filled/)
  await expect
    .poll(() => page.evaluate(() => JSON.parse(window.localStorage.getItem('mane.saved'))))
    .toEqual([1])

  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Sample Place 01' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove from saved' })).toHaveAttribute('aria-pressed', 'true')
})

test('the menu viewer zooms, pans, and keeps focus inside', async ({ page }) => {
  // The seed points at image files that are not shipped, so serve one pixel here to make
  // the zoomed image have a real size to pan around.
  await page.route('**/storage/v1/object/public/images/**', (route) => route.fulfill({
    status: 200,
    contentType: 'image/png',
    body: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  }))

  await openSeededPlace(page)

  await page.getByRole('button', { name: 'Open menu photo 1' }).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  expect(await page.evaluate(() => document.getElementById('root').hasAttribute('inert'))).toBe(true)

  const zoomIn = page.getByRole('button', { name: 'Zoom in' })
  for (let step = 0; step < 4; step += 1) await zoomIn.click()
  await expect(zoomIn).toHaveAttribute('aria-disabled', 'true')

  const pane = page.locator('.menu-gallery__pane')
  const sizes = await pane.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }))
  expect(sizes.scrollWidth).toBeGreaterThan(sizes.clientWidth)

  await zoomIn.focus()
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => document.querySelector('[role="dialog"]').contains(document.activeElement))).toBe(true)

  await page.keyboard.press('Escape')

  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Open menu photo 1' })).toBeFocused()
  expect(await page.evaluate(() => document.getElementById('root').hasAttribute('inert'))).toBe(false)
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('')
})

test('a missing place shows the unavailable state and a link to Home', async ({ page }) => {
  await page.goto('/restaurant/99999')

  await expect(page.getByText("This place isn't available.")).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/')

  await page.getByRole('link', { name: 'Go to Home' }).click()

  await expect(page).toHaveURL(/\/$/)
})
