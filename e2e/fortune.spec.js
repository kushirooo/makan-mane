import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const RPC = '/rpc/random_restaurant'
const isRoll = (request) => request.method() === 'POST' && request.url().includes(RPC)

// Seeded places: 1, 2, 8, 12 and 16 cost under RM10; 13, 14 and 19 are outside the campus.
const CAMPUS = ['kolej', 'fakulti', 'arked']

async function openFortune(page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Roll for a place' }).click()
  const dialog = page.getByRole('dialog', { name: 'Fortune cylinder' })
  await expect(dialog).toBeVisible()
  return dialog
}

/** Taps the cylinder and returns the body of the request it sends. */
async function roll(page, dialog) {
  const sent = page.waitForRequest(isRoll)
  await dialog.getByRole('button', { name: 'Tap the cylinder to roll' }).click()
  return (await sent).postDataJSON()
}

test('the nav bar dice opens the popup, and Escape closes it and returns focus', async ({ page }) => {
  await page.goto('/')
  const opener = page.getByRole('button', { name: 'Roll for a place' })
  await opener.click()

  const dialog = page.getByRole('dialog', { name: 'Fortune cylinder' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Tap the Cylinder')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Tap the cylinder to roll' }).locator('svg').first()).toBeVisible()

  await page.keyboard.press('Escape')

  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('the popup closes from the Close button and from the backdrop', async ({ page }) => {
  const dialog = await openFortune(page)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toHaveCount(0)

  await page.getByRole('button', { name: 'Roll for a place' }).click()
  await expect(dialog).toBeVisible()
  await page.mouse.click(5, 5)
  await expect(dialog).toHaveCount(0)
})

test('Tab stays inside the popup', async ({ page }) => {
  const dialog = await openFortune(page)

  for (let press = 0; press < 8; press += 1) {
    await page.keyboard.press('Tab')
    await expect(dialog.locator(':focus')).toHaveCount(1)
  }
})

test('a roll shows a seeded place no sooner than 1.0 s, and the card opens its detail route', async ({ page }) => {
  const dialog = await openFortune(page)
  const card = dialog.getByRole('link', { name: /Sample Place/ })

  const startedAt = Date.now()
  const body = await roll(page, dialog)
  expect(body).toEqual({})

  await page.waitForTimeout(600)
  await expect(card).toHaveCount(0)

  await expect(card).toBeVisible()
  expect(Date.now() - startedAt).toBeGreaterThanOrEqual(990)

  const href = await card.getAttribute('href')
  expect(href).toMatch(/^\/restaurant\/\d+$/)
  await card.click()

  await expect(page).toHaveURL(new RegExp(`${href}$`))
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('Saved with an empty saved list says to save a place first and sends no request', async ({ page }) => {
  const requests = []
  page.on('request', (request) => {
    if (isRoll(request)) requests.push(request)
  })
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: 'Saved' }).click()
  await dialog.getByRole('button', { name: 'Tap the cylinder to roll' }).click()

  await expect(dialog.getByText('Save a place first.')).toBeVisible()
  await page.waitForTimeout(1500)
  expect(requests).toHaveLength(0)
})

test('Saved rolls only from the saved places', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('mane.saved', JSON.stringify([8])))
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: 'Saved' }).click()
  const body = await roll(page, dialog)

  expect(body).toEqual({ p_ids: [8] })
  await expect(dialog.getByRole('link', { name: /Sample Place 08/ })).toBeVisible()
})

test('the price pill sends price level 1 and returns a cheap place', async ({ page }) => {
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: '$ • < RM10' }).click()
  await expect(dialog.getByRole('button', { name: '$ • < RM10' })).toHaveAttribute('aria-pressed', 'true')
  const body = await roll(page, dialog)

  expect(body).toEqual({ p_max_price: 1 })
  await expect(dialog.getByRole('link', { name: /Sample Place/ })).toBeVisible()
})

test('Campus sends the college, faculty and arked groups', async ({ page }) => {
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: 'Campus' }).click()
  const body = await roll(page, dialog)

  expect(body).toEqual({ p_location_groups: CAMPUS })
})

test('Outside sends the out-of-campus group', async ({ page }) => {
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: 'Outside' }).click()
  const body = await roll(page, dialog)

  expect(body).toEqual({ p_location_groups: ['luar'] })
  await expect(dialog.getByRole('link', { name: /Sample Place 1[349]/ })).toBeVisible()
})

test('Campus and Outside together send no location filter', async ({ page }) => {
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: 'Campus' }).click()
  await dialog.getByRole('button', { name: 'Outside' }).click()
  const body = await roll(page, dialog)

  expect(body).toEqual({})
})

test('all pills combine: price and Outside have no seeded match', async ({ page }) => {
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: '$ • < RM10' }).click()
  await dialog.getByRole('button', { name: 'Outside' }).click()
  const body = await roll(page, dialog)

  expect(body).toEqual({ p_max_price: 1, p_location_groups: ['luar'] })
  await expect(dialog.getByText('No match. Try other filters.')).toBeVisible()
})

test('a failed request shows an error with Retry, and Retry rolls again', async ({ page }) => {
  await page.route(`**${RPC}`, (route) => route.abort('connectionrefused'))
  const dialog = await openFortune(page)

  await dialog.getByRole('button', { name: 'Tap the cylinder to roll' }).click()
  await expect(dialog.getByText("Can't roll right now.")).toBeVisible()

  await page.unroute(`**${RPC}`)
  await dialog.getByRole('button', { name: 'Retry' }).click()

  await expect(dialog.getByRole('link', { name: /Sample Place/ })).toBeVisible()
})

test('with reduced motion the result shows without the 1.0 s wait', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const dialog = await openFortune(page)

  const startedAt = Date.now()
  await roll(page, dialog)

  await expect(dialog.getByRole('link', { name: /Sample Place/ })).toBeVisible()
  expect(Date.now() - startedAt).toBeLessThan(900)
})

test('the controls are at least 44 px and the text is at least 12 px', async ({ page }) => {
  const dialog = await openFortune(page)

  for (const button of await dialog.getByRole('button').all()) {
    const box = await button.boundingBox()
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }

  const smallest = await dialog.evaluate((element) => Math.min(
    ...[...element.querySelectorAll('*')]
      .filter((node) => [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim()))
      .map((node) => parseFloat(getComputedStyle(node).fontSize)),
  ))
  expect(smallest).toBeGreaterThanOrEqual(12)
})

test('the cylinder does not overlap the close button, so the close button always wins a tap', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Roll for a place' }).click()
  const close = await page.getByRole('button', { name: 'Close' }).boundingBox()
  const cylinder = await page.getByRole('button', { name: /Tap the cylinder/i }).boundingBox()
  expect(close.y + close.height).toBeLessThanOrEqual(cylinder.y)
})
