import { expect, test } from '@playwright/test'

const seededNames = Array.from(
  { length: 19 },
  (_, index) => `Sample Place ${String(index + 1).padStart(2, '0')}`,
)

test('home lists the 19 restaurant names from the local seed', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'MANE?' })).toBeVisible()

  const places = page.getByRole('listitem')
  await expect(places).toHaveCount(19)
  for (const name of seededNames) {
    await expect(places.filter({ hasText: name })).toBeVisible()
  }
})
