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
  await expect(page.getByRole('rowheader', { name: 'Monday' })).toHaveCount(0)

  await toggle.click()

  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('rowheader', { name: 'Monday' })).toBeVisible()
  await expect(page.getByRole('rowheader', { name: 'Sunday' })).toBeVisible()
  await expect(page.getByRole('row', { name: /Monday/ })).toContainText('11:00 am – 3:00 pm, 6:00 pm – 10:00 pm')
  await expect(page.getByRole('row', { name: /Sunday/ })).toContainText('Closed')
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

test('a missing place shows the unavailable state and a link to Home', async ({ page }) => {
  await page.goto('/restaurant/99999')

  await expect(page.getByText("This place isn't available.")).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/')

  await page.getByRole('link', { name: 'Go to Home' }).click()

  await expect(page).toHaveURL(/\/$/)
})
