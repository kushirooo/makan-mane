import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const sectionTitles = [
  'Nak Dekat² Jer',
  'Dalam Jelah',
  'Luar pon bolehhh',
  'Port lepak',
  'Elaun Baru Masuk?',
  'Study and Coffee',
  'Murah² Pls',
]

test('home shows the seeded sections in order', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('img', { name: 'MANE?' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Search restaurants: Ada idea tak?' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(sectionTitles)
})

test('a home card opens its restaurant detail route', async ({ page }) => {
  await page.goto('/')

  const firstSection = page.getByRole('region', { name: 'Nak Dekat² Jer' })
  const card = firstSection.getByRole('link', { name: /Sample Place 01/ })

  await expect(card).toHaveAttribute('href', '/restaurant/1')
  await card.click()

  await expect(page).toHaveURL(/\/restaurant\/\d+$/)
})

test('the home search bar opens the search screen', async ({ page }) => {
  await page.goto('/')

  await page.getByRole('button', { name: 'Search restaurants: Ada idea tak?' }).click()

  await expect(page).toHaveURL(/\/search$/)
})

test('cards in a row have the same height whether or not they have hours', async ({ page }) => {
  await page.goto('/')
  const cards = page.locator('.home__row').first().locator('.restaurant-card')
  await expect(cards.first()).toBeVisible()
  const heights = await cards.evaluateAll((nodes) => nodes.map((n) => Math.round(n.getBoundingClientRect().height)))
  expect(heights.length).toBeGreaterThan(1)
  expect(new Set(heights).size).toBe(1)
})
