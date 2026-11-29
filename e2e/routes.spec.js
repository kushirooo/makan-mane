import { expect, test } from '@playwright/test'

test('a deep link loads the routed screen and survives a reload', async ({ page }) => {
  await page.goto('/restaurant/1')

  await expect(page.getByRole('heading', { level: 1, name: 'Restaurant detail' })).toBeVisible()

  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Restaurant detail' })).toBeVisible()
})

test('an unknown path shows the not-found placeholder', async ({ page }) => {
  await page.goto('/not-a-real-page')

  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
})
