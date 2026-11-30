import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const savedList = () => window.localStorage.setItem('mane.saved', JSON.stringify([3, 1, 2]))
const savedWithMissing = () => window.localStorage.setItem('mane.saved', JSON.stringify([3, 999]))

test('saved places show in the saved order, newest first', async ({ page }) => {
  await page.addInitScript(savedList)
  await page.goto('/saved')

  await expect(page.getByRole('heading', { level: 1, name: 'Saved' })).toBeVisible()
  await expect(page.getByRole('searchbox', { name: 'Search restaurants' })).toBeVisible()

  const cards = page.getByRole('list', { name: 'Saved places' }).getByRole('link')
  await expect(cards).toHaveCount(3)
  await expect(cards.nth(0)).toContainText('Sample Place 03')
  await expect(cards.nth(1)).toContainText('Sample Place 01')
  await expect(cards.nth(2)).toContainText('Sample Place 02')
})

test('the search bar filters the saved places by name', async ({ page }) => {
  await page.addInitScript(savedList)
  await page.goto('/saved')

  const cards = page.getByRole('list', { name: 'Saved places' }).getByRole('link')
  await expect(cards).toHaveCount(3)

  await page.getByRole('searchbox', { name: 'Search restaurants' }).fill('Place 02')

  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toContainText('Sample Place 02')

  await page.getByRole('searchbox', { name: 'Search restaurants' }).fill('nothing matches this')

  await expect(page.getByText('No saved places match.')).toBeVisible()
})

test('a saved id the server no longer has is removed from localStorage', async ({ page }) => {
  await page.addInitScript(savedWithMissing)
  await page.goto('/saved')

  const cards = page.getByRole('list', { name: 'Saved places' }).getByRole('link')
  await expect(cards).toHaveCount(1)
  await expect(cards.first()).toContainText('Sample Place 03')

  await expect
    .poll(() => page.evaluate(() => JSON.parse(window.localStorage.getItem('mane.saved'))))
    .toEqual([3])
})

test('an empty saved list shows the empty state and links to Home', async ({ page }) => {
  await page.goto('/saved')

  await expect(page.getByText('No saved places yet.')).toBeVisible()
  await expect(page.getByRole('searchbox')).toHaveCount(0)

  await page.getByRole('link', { name: 'Go to Home' }).click()

  await expect(page).toHaveURL(/\/$/)
})
