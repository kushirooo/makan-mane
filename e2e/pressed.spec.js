import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 393, height: 852 } })

/**
 * Holds the control down, reads its computed style while :active applies, then releases
 * away from the control so the tap does not also fire its action.
 */
async function press(page, locator) {
  await locator.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  const box = await locator.boundingBox()
  expect(box, 'the control should be laid out').not.toBeNull()

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  const style = await locator.evaluate((element) => {
    const computed = getComputedStyle(element)
    return {
      transform: computed.transform,
      boxShadow: computed.boxShadow,
      backgroundColor: computed.backgroundColor,
      opacity: computed.opacity,
    }
  })
  await page.mouse.move(2, 2)
  await page.mouse.up()

  return style
}

test.beforeEach(async ({ page }) => {
  await page.goto('/dev/components')
  await expect(page.getByRole('heading', { level: 1, name: 'Components' })).toBeVisible()
})

test('a primary button sinks into its shadow while held', async ({ page }) => {
  const style = await press(page, page.locator('.button--primary').first())

  expect(style.transform).toBe('matrix(1, 0, 0, 1, 2, 2)')
  expect(style.boxShadow).toBe('rgb(122, 15, 20) 1px 1px 0px 0px')
})

test('a restaurant card sinks into its shadow while held', async ({ page }) => {
  const style = await press(page, page.locator('.restaurant-card').first())

  expect(style.transform).toBe('matrix(1, 0, 0, 1, 2, 2)')
  expect(style.boxShadow).toBe('rgb(122, 15, 20) 1px 1px 0px 0px')
})

test('a flat chip darkens instead of moving', async ({ page }) => {
  const chip = page.getByRole('button', { name: 'Tomyam' })
  const resting = await chip.evaluate((element) => getComputedStyle(element).backgroundColor)
  const style = await press(page, chip)

  expect(style.transform).toBe('none')
  expect(style.backgroundColor).not.toBe(resting)
})

test('a selected chip sinks into its small shadow while held', async ({ page }) => {
  const style = await press(page, page.getByRole('button', { name: 'Nasi Campur' }))

  expect(style.transform).toBe('matrix(1, 0, 0, 1, 2, 2)')
  expect(style.boxShadow).toBe('none')
})

test('the nav tab and the dice button dim while held', async ({ page }) => {
  const tab = await press(page, page.getByRole('link', { name: 'Saved' }))
  expect(Number(tab.opacity)).toBeLessThan(1)

  const dice = await press(page, page.getByRole('button', { name: 'Roll for a place' }))
  expect(Number(dice.opacity)).toBeLessThan(1)
})
