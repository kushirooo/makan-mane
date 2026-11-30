import { execFileSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

const THANKS = 'Thanks. Your review appears after we check it.'
const seededNames = ['Hafiz', 'Anonymous', 'Aina']

/** The local stack's address and service role key, read once. Null when it cannot be read. */
let local
function serviceRole() {
  if (local === undefined) {
    try {
      const output = execFileSync('npx', ['supabase', 'status', '-o', 'env'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      })
      const values = Object.fromEntries(
        [...output.matchAll(/^(\w+)="?([^"\n]*)"?$/gm)].map(([, key, value]) => [key, value]),
      )
      local = values.API_URL && values.SERVICE_ROLE_KEY
        ? { url: values.API_URL, key: values.SERVICE_ROLE_KEY }
        : null
    } catch {
      local = null
    }
  }
  return local
}

async function rowsFor(username) {
  const stack = serviceRole()
  if (!stack) return null
  const response = await fetch(
    `${stack.url}/rest/v1/reviews?username=eq.${encodeURIComponent(username)}&select=id,rating,body,is_approved,restaurant_id`,
    { headers: { apikey: stack.key, Authorization: `Bearer ${stack.key}` } },
  )
  return response.json()
}

async function removeRows(username) {
  const stack = serviceRole()
  if (!stack) return
  await fetch(`${stack.url}/rest/v1/reviews?username=eq.${encodeURIComponent(username)}`, {
    method: 'DELETE',
    headers: { apikey: stack.key, Authorization: `Bearer ${stack.key}` },
  })
}

/** A name nobody else uses, so a test can find and delete exactly its own rows. It fits the 30-character limit. */
function uniqueName(label) {
  return `e2e-${label}-${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`
}

function watchReviewRequests(page) {
  const seen = { posts: 0, reads: 0 }
  page.on('request', (request) => {
    const url = request.url()
    if (!url.includes('/rest/v1/reviews') && !url.includes('/rest/v1/restaurant_review_stats')) return
    if (request.method() === 'POST') seen.posts += 1
    if (request.method() === 'GET') seen.reads += 1
  })
  return seen
}

async function openForm(page) {
  await page.goto('/restaurant/1/reviews/new')
  await expect(page.getByRole('heading', { level: 1, name: 'Add a Review' })).toBeVisible()
}

test('the reviews screen shows the breakdown and the cards of a seeded place', async ({ page }) => {
  await page.goto('/restaurant/1/reviews')

  await expect(page.getByRole('heading', { level: 1, name: 'Reviews' })).toBeVisible()
  await expect(page.getByText('4.3', { exact: true })).toBeVisible()
  await expect(page.getByText('3 reviews')).toBeVisible()

  const rows = page.getByRole('list', { name: 'Rating breakdown' }).getByRole('listitem')
  await expect(rows).toHaveCount(5)
  await expect(rows.nth(0)).toContainText('5 stars')
  await expect(rows.nth(0)).toContainText('33%')
  await expect(rows.nth(0)).toContainText('(1)')
  await expect(rows.nth(1)).toContainText('67%')
  await expect(rows.nth(1)).toContainText('(2)')
  await expect(rows.nth(4)).toContainText('1 star')
  await expect(rows.nth(4)).toContainText('0%')

  const cards = page.getByRole('list', { name: 'Reviews' }).getByRole('listitem')
  await expect(cards).toHaveCount(3)
  // Newest first, dates in Malaysia time, and a missing name reads Anonymous.
  await expect(cards.nth(0)).toContainText('Hafiz')
  await expect(cards.nth(0)).toContainText('22/11/2026')
  await expect(cards.nth(1)).toContainText('Anonymous')
  await expect(cards.nth(1)).toContainText('Port yang tenang.')
  await expect(cards.nth(1)).toContainText('21/11/2026')
  await expect(cards.nth(2)).toContainText('Aina')
  await expect(cards.nth(2)).toContainText('20/11/2026')
  // A review waiting for approval is not shown.
  await expect(page.getByText('Pending')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Load more' })).toHaveCount(0)

  // Text stays at 12px or more, and the tab bar belongs to Home and Saved.
  const smallest = await page.evaluate(() => Math.min(
    ...[...document.querySelectorAll('.reviews *')]
      .filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()))
      .map((element) => parseFloat(getComputedStyle(element).fontSize)),
  ))
  expect(smallest).toBeGreaterThanOrEqual(12)
  await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0)
})

test('the Add a Review button stays at the bottom and opens the form', async ({ page }) => {
  await page.goto('/restaurant/1/reviews')

  const add = page.getByRole('link', { name: 'Add a Review' })
  await expect(add).toHaveAttribute('href', '/restaurant/1/reviews/new')
  const box = await add.boundingBox()
  expect(box.height).toBeGreaterThanOrEqual(44)
  expect(box.y + box.height).toBeLessThanOrEqual(852)
  expect(box.y + box.height).toBeGreaterThan(852 - 40)

  await add.click()

  await expect(page).toHaveURL(/\/restaurant\/1\/reviews\/new$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Add a Review' })).toBeVisible()
})

test('Back returns to the restaurant after a direct visit and to the last page otherwise', async ({ page }) => {
  await page.goto('/restaurant/1/reviews')
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page).toHaveURL(/\/restaurant\/1$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Sample Place 01' })).toBeVisible()

  await page.getByRole('link', { name: 'See more... reviews' }).click()
  await expect(page).toHaveURL(/\/restaurant\/1\/reviews$/)
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page).toHaveURL(/\/restaurant\/1$/)
})

test('Send stays disabled until a rating is picked, and the stars are easy to hit', async ({ page }) => {
  await openForm(page)

  const send = page.getByRole('button', { name: 'Send' })
  await expect(send).toBeDisabled()
  await page.getByRole('textbox', { name: /Name/ }).fill('Ali')
  await page.getByRole('textbox', { name: /Review/ }).fill('Sedap')
  await expect(send).toBeDisabled()

  for (const label of ['1 star', '2 stars', '3 stars', '4 stars', '5 stars']) {
    const box = await page.getByRole('radio', { name: label }).boundingBox()
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }

  await page.getByRole('radio', { name: '3 stars' }).click()
  await expect(page.getByRole('radio', { name: '3 stars' })).toHaveAttribute('aria-checked', 'true')
  await expect(send).toBeEnabled()
})

test('the stars work from the keyboard', async ({ page }) => {
  await openForm(page)

  await page.getByRole('radio', { name: '1 star' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: '3 stars' })).toHaveAttribute('aria-checked', 'true')
  await expect(page.getByRole('radio', { name: '3 stars' })).toBeFocused()

  await page.keyboard.press('End')
  await expect(page.getByRole('radio', { name: '5 stars' })).toHaveAttribute('aria-checked', 'true')

  await page.keyboard.press('Tab')
  await expect(page.getByRole('textbox', { name: /Name/ })).toBeFocused()
})

test('the name and the review stop at their limits and show counters', async ({ page }) => {
  await openForm(page)

  const name = page.getByRole('textbox', { name: /Name/ })
  await name.fill('😀'.repeat(40))
  await expect(page.getByText('30/30')).toBeVisible()
  expect([...(await name.inputValue())]).toHaveLength(30)

  const text = page.getByRole('textbox', { name: /Review/ })
  await text.fill('x'.repeat(600))
  await expect(page.getByText('500/500')).toBeVisible()
})

test('a sent review is stored, hidden, and nothing is refetched', async ({ page }) => {
  const username = uniqueName('send')
  const seen = watchReviewRequests(page)
  try {
    await page.goto('/restaurant/1/reviews')
    await expect(page.getByRole('list', { name: 'Reviews' }).getByRole('listitem')).toHaveCount(3)

    await page.getByRole('link', { name: 'Add a Review' }).click()
    await page.getByRole('radio', { name: '4 stars' }).click()
    await page.getByRole('textbox', { name: /Name/ }).fill(username)
    await page.getByRole('textbox', { name: /Review/ }).fill('Sedap, nanti approve.')

    seen.posts = 0
    seen.reads = 0
    await page.getByRole('button', { name: 'Send' }).click()

    await expect(page.getByText(THANKS)).toBeVisible()
    // The new review is neither shown nor read back, and no list is requested again.
    await expect(page.getByText('Sedap, nanti approve.')).toHaveCount(0)
    await expect(page.getByText(username)).toHaveCount(0)
    expect(seen.posts).toBe(1)
    expect(seen.reads).toBe(0)

    // The form hands over to the restaurant.
    await expect(page).toHaveURL(/\/restaurant\/1$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Sample Place 01' })).toBeVisible()

    // The visible reviews are unchanged: the new one waits for approval.
    await page.goto('/restaurant/1/reviews')
    await expect(page.getByRole('list', { name: 'Reviews' }).getByRole('listitem')).toHaveCount(3)
    await expect(page.getByText('3 reviews')).toBeVisible()
    await expect(page.getByText(username)).toHaveCount(0)
    expect(await page.getByRole('list', { name: 'Reviews' }).innerText()).not.toContain('nanti approve')
    for (const seeded of seededNames) expect(await page.getByRole('list', { name: 'Reviews' }).innerText()).toContain(seeded)

    const rows = await rowsFor(username)
    if (rows) {
      expect(rows).toHaveLength(1)
      expect(rows[0]).toMatchObject({ rating: 4, body: 'Sedap, nanti approve.', restaurant_id: 1, is_approved: false })
    }
  } finally {
    await removeRows(username)
  }
})

test('a double click sends one review', async ({ page }) => {
  const username = uniqueName('double')
  let posts = 0
  // Hold the answer back, so the second click lands while the first is still sending.
  await page.route('**/rest/v1/reviews', async (route) => {
    if (route.request().method() === 'POST') {
      posts += 1
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
    await route.continue()
  })
  try {
    await openForm(page)
    await page.getByRole('radio', { name: '5 stars' }).click()
    await page.getByRole('textbox', { name: /Name/ }).fill(username)

    await page.getByRole('button', { name: 'Send' }).dblclick()

    await expect(page.getByText(THANKS)).toBeVisible()
    expect(posts).toBe(1)
    const rows = await rowsFor(username)
    if (rows) expect(rows).toHaveLength(1)
  } finally {
    await removeRows(username)
  }
})

test('a failed send keeps the input and Retry sends it again', async ({ page }) => {
  const username = uniqueName('retry')
  let posts = 0
  await page.route('**/rest/v1/reviews', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    posts += 1
    if (posts === 1) return route.abort('failed')
    return route.continue()
  })
  try {
    await openForm(page)
    await page.getByRole('radio', { name: '2 stars' }).click()
    await page.getByRole('textbox', { name: /Name/ }).fill(username)
    await page.getByRole('textbox', { name: /Review/ }).fill('Biasa sahaja')
    await page.getByRole('button', { name: 'Send' }).click()

    await expect(page.getByRole('alert')).toContainText('Check your connection and try again.')
    await expect(page.getByRole('textbox', { name: /Name/ })).toHaveValue(username)
    await expect(page.getByRole('textbox', { name: /Review/ })).toHaveValue('Biasa sahaja')
    await expect(page.getByRole('radio', { name: '2 stars' })).toHaveAttribute('aria-checked', 'true')
    const before = await rowsFor(username)
    if (before) expect(before).toHaveLength(0)

    await page.getByRole('button', { name: 'Retry' }).click()

    await expect(page.getByText(THANKS)).toBeVisible()
    expect(posts).toBe(2)
    const after = await rowsFor(username)
    if (after) expect(after).toHaveLength(1)
  } finally {
    await removeRows(username)
  }
})

test('a place that does not exist shows the not-available state', async ({ page }) => {
  await page.goto('/restaurant/99999/reviews')

  await expect(page.getByText("This place isn't available.")).toBeVisible()
  await expect(page.getByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/')
  await expect(page.getByRole('link', { name: 'Add a Review' })).toHaveCount(0)
})

test('an id that is not a number sends no request', async ({ page }) => {
  const seen = watchReviewRequests(page)
  let restRequests = 0
  page.on('request', (request) => {
    if (request.url().includes('/rest/v1/')) restRequests += 1
  })

  await page.goto('/restaurant/abc/reviews')
  await expect(page.getByText("This place isn't available.")).toBeVisible()
  await page.goto('/restaurant/abc/reviews/new')
  await expect(page.getByText("This place isn't available.")).toBeVisible()

  expect(restRequests).toBe(0)
  expect(seen.posts).toBe(0)
})
