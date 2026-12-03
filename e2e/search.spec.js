import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const searchBox = (page) => page.getByRole('searchbox', { name: 'Search restaurants' })
const submit = (page) => page.getByRole('button', { name: 'Search', exact: true })
const cards = (page) => page.getByRole('list', { name: 'Results' }).getByRole('link')

test('a chip and typed text find results, and the URL survives a reload', async ({ page }) => {
  await page.goto('/search')

  await page.getByRole('button', { name: 'Nasi Campur' }).click()
  await searchBox(page).fill('sample place 01')
  await submit(page).click()

  await expect(page).toHaveURL(/\/results\?q=sample(%20|\+)place(%20|\+)01&food=1$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('sample place 01')
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page).first()).toContainText('Sample Place 01')

  await page.reload()

  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page).first()).toContainText('Sample Place 01')

  await page.goBack()

  await expect(page).toHaveURL(/\/search\?q=sample(%20|\+)place(%20|\+)01&food=1$/)
  await expect(searchBox(page)).toHaveValue('sample place 01')
  await expect(page.getByRole('button', { name: 'Nasi Campur' })).toHaveAttribute('aria-pressed', 'true')
})

test('Enter in the search input submits the form', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('Sample Place 02')
  await searchBox(page).press('Enter')

  await expect(page).toHaveURL(/\/results\?q=Sample(%20|\+)Place(%20|\+)02$/)
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page).first()).toContainText('Sample Place 02')
})

test('Reset clears the text and every chip', async ({ page }) => {
  await page.goto('/search')

  const chip = page.getByRole('button', { name: 'Tomyam' })
  await chip.click()
  await searchBox(page).fill('ayam')
  await expect(chip).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Reset' }).click()

  await expect(searchBox(page)).toHaveValue('')
  await expect(chip).toHaveAttribute('aria-pressed', 'false')
  await expect(page).toHaveURL(/\/search$/)
})

test('a nonsense search shows the empty message', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('zzzz nothing here')
  await submit(page).click()

  await expect(page.getByText('No places match.')).toBeVisible()
})

test('percent in the text matches as typed instead of matching everything', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('%')
  await submit(page).click()

  await expect(page).toHaveURL(/\/results\?q=%25$/)
  await expect(page.getByText('No places match.')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Results' })).toHaveCount(0)
})

test('underscore in the text matches as typed instead of matching one character', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('Sample_Place')
  await submit(page).click()

  await expect(page.getByText('No places match.')).toBeVisible()
})

test('asterisk in the text matches as typed instead of matching everything', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('*')
  await submit(page).click()

  await expect(page.getByText('No places match.')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Results' })).toHaveCount(0)
})

test('an asterisk inside the text matches as typed', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('Sample*01')
  await submit(page).click()

  await expect(page.getByText('No places match.')).toBeVisible()
})

test('an all-results search shows every seeded place and no Load more button', async ({ page }) => {
  await page.goto('/results')

  await expect(page.getByRole('heading', { level: 1, name: 'All places' })).toBeVisible()
  await expect(cards(page)).toHaveCount(19)
  await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0)
})

test('a deep link with no history returns to the search screen', async ({ page }) => {
  await page.goto('/results?q=Sample%20Place%2001')

  await expect(cards(page)).toHaveCount(1)

  await page.getByRole('button', { name: 'Back' }).click()

  await expect(page).toHaveURL(/\/search$/)
  await expect(searchBox(page)).toBeVisible()
})

test('the back arrow returns Home after a deep-linked search was replaced', async ({ page }) => {
  await page.goto('/search')

  await searchBox(page).fill('Sample Place 01')
  await searchBox(page).press('Enter')
  await expect(cards(page)).toHaveCount(1)

  await page.goBack()

  await expect(page).toHaveURL(/\/search\?q=Sample(%20|\+)Place(%20|\+)01$/)

  await page.getByRole('button', { name: 'Back' }).click()

  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByRole('img', { name: 'MANE?' })).toBeVisible()
})

test('tapping the search text opens the filter screen with the same filters', async ({ page }) => {
  await page.goto('/results?q=Sample%20Place%2001')

  await expect(cards(page)).toHaveCount(1)

  await page.getByRole('heading', { level: 1 }).getByRole('link').click()

  await expect(page).toHaveURL(/\/search\?q=Sample%20Place%2001$/)
  await expect(searchBox(page)).toHaveValue('Sample Place 01')
})

test('the Arked chips come after Faculty, and picking one returns only places tagged with it', async ({ page }) => {
  await page.goto('/search')

  const titles = page.getByRole('heading', { level: 3 })
  await expect(titles).toHaveText(['College', 'Faculty', 'Arked', 'Out of Campus'])

  await page.getByRole('button', { name: 'Arked Meranti' }).click()
  await submit(page).click()

  await expect(page).toHaveURL(/\/results\?loc=\d+$/)
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page).first()).toContainText('Sample Place 15')
})

test('a college chip also finds a place whose main location is an arked', async ({ page }) => {
  await page.goto('/search')

  await page.getByRole('button', { name: 'KTF', exact: true }).click()
  await submit(page).click()

  await expect(cards(page)).toHaveCount(2)
  await expect(cards(page).filter({ hasText: 'Sample Place 06' })).toHaveCount(1)
  await expect(cards(page).filter({ hasText: 'Sample Place 15' })).toHaveCount(1)
})

test('two chips in one location group match places with either tag', async ({ page }) => {
  await page.goto('/search')

  await page.getByRole('button', { name: 'Arked Angkasa' }).click()
  await page.getByRole('button', { name: 'Arked Merbau' }).click()
  await submit(page).click()

  await expect(cards(page)).toHaveCount(2)
  await expect(cards(page).filter({ hasText: 'Sample Place 04' })).toHaveCount(1)
  await expect(cards(page).filter({ hasText: 'Sample Place 17' })).toHaveCount(1)
})
