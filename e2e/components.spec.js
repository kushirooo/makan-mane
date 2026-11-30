import { expect, test } from '@playwright/test'

// Every control in the component gallery must be at least 44 by 44 px, even when the
// artwork inside it is smaller. Text must never fall below 12 px.
test.use({ viewport: { width: 393, height: 852 } })

test('the component gallery meets the tap target and text size floors', async ({ page }) => {
  await page.goto('/dev/components')

  await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible()

  const controls = page.locator('a, button, [role="button"], input')
  const count = await controls.count()
  expect(count).toBeGreaterThan(0)

  for (let index = 0; index < count; index += 1) {
    const control = controls.nth(index)
    const box = await control.boundingBox()
    const description = await control.evaluate((node) => {
      const label =
        node.getAttribute('aria-label')
        || node.getAttribute('placeholder')
        || node.textContent.trim().slice(0, 60)
        || node.tagName.toLowerCase()
      return `${node.tagName.toLowerCase()} "${label}"`
    })

    expect(box, `${description} should be laid out`).not.toBeNull()
    expect(box.width, `${description} is narrower than 44px`).toBeGreaterThanOrEqual(44)
    expect(box.height, `${description} is shorter than 44px`).toBeGreaterThanOrEqual(44)
  }

  const tooSmall = await page.evaluate(() => {
    const offenders = []
    for (const element of document.querySelectorAll('body *')) {
      const style = getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden' || element.getClientRects().length === 0) {
        continue
      }
      const hasText = [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '',
      )
      if (!hasText) continue
      const size = Number.parseFloat(style.fontSize)
      if (size < 12) {
        offenders.push(`${element.tagName.toLowerCase()} "${element.textContent.trim().slice(0, 60)}" is ${size}px`)
      }
    }
    return offenders
  })

  expect(tooSmall).toEqual([])
})

test('the gallery uses the hard shadows, card radius and flat pills', async ({ page }) => {
  await page.goto('/dev/components')

  await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible()

  const styles = await page.evaluate(() => {
    const read = (selector) => {
      const element = document.querySelector(selector)
      if (!element) throw new Error(`Missing ${selector}`)
      const style = getComputedStyle(element)
      return {
        boxShadow: style.boxShadow,
        borderRadius: style.borderRadius,
        borderTopWidth: style.borderTopWidth,
        borderRightWidth: style.borderRightWidth,
        borderBottomWidth: style.borderBottomWidth,
        borderLeftWidth: style.borderLeftWidth,
      }
    }

    return {
      card: read('.restaurant-card'),
      searchBar: read('.search-bar'),
      primaryButton: read('.button--primary'),
      selectedChip: read('.chip--selected'),
      ratingPill: read('.rating-pill'),
      walkPill: read('.walk-pill'),
    }
  })

  expect(styles.card.borderRadius).toBe('12px')

  const maroonShadow = 'rgb(122, 15, 20) 3px 3px 0px 0px'
  expect(styles.searchBar.boxShadow).toBe(maroonShadow)
  expect(styles.primaryButton.boxShadow).toBe(maroonShadow)
  expect(styles.selectedChip.boxShadow).toBe('rgb(255, 201, 60) 1px 1px 0px 0px')

  for (const pill of [styles.ratingPill, styles.walkPill]) {
    expect(pill.boxShadow).toBe('none')
    expect(pill.borderTopWidth).toBe('0px')
    expect(pill.borderRightWidth).toBe('0px')
    expect(pill.borderBottomWidth).toBe('0px')
    expect(pill.borderLeftWidth).toBe('0px')
  }
})
