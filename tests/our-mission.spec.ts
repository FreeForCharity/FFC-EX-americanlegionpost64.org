import { expect, test, type Locator } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const missionPath = '/who-we-are/our-mission/'
const canonical = `https://americanlegionpost64.org${missionPath}`

// A focused link can be in the viewport but covered by the fixed header or cookie notice.
async function expectVisibleFocus(link: Locator) {
  await expect(link).toBeFocused()
  await expect
    .poll(() =>
      link.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect()
        const outline = getComputedStyle(el)
        return (
          el.matches(':focus-visible') &&
          outline.outlineStyle !== 'none' &&
          parseFloat(outline.outlineWidth) > 0 &&
          el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        )
      })
    )
    .toBe(true)
}

test('the original mission URL works directly and supports keyboard navigation', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const response = await page.goto(mount + missionPath)
  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { level: 1, name: 'Our Mission', exact: true })
  ).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical)
  await expect(page.getByRole('banner')).toHaveCount(1)
  await expect(page.getByRole('region', { name: 'Cookie consent notice' })).toBeVisible()

  await page.keyboard.press('Tab')
  await expectVisibleFocus(page.getByRole('link', { name: 'Skip to main content' }))
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await page.keyboard.press('Tab')
  const main = page.getByRole('main')
  await expectVisibleFocus(main.locator('a[href^="tel:"]').first())
  await page.keyboard.press('Tab')
  await expectVisibleFocus(main.locator('a[href^="mailto:"]').first())
  const back = main.locator('a[href="' + mount + '/who-we-are/"]').first()
  for (let i = 0; i < 6 && !(await back.evaluate((el) => el === document.activeElement)); i++)
    await page.keyboard.press('Tab')
  await expectVisibleFocus(back)
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Who We Are', exact: true })
  ).toBeVisible()
})

test('landscape focus stays between the header and the first-visit notice', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 320 })
  await page.goto(mount + missionPath)
  const notice = page.getByRole('region', { name: 'Cookie consent notice' })
  await expect(notice).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const main = page.getByRole('main')
  await expectVisibleFocus(main.locator('a[href^="tel:"]').first())
  await page.keyboard.press('Tab')
  await expectVisibleFocus(main.locator('a[href^="mailto:"]').first())
  await page.keyboard.press('Tab')
  await expectVisibleFocus(main.locator('a[href*="linkedin.com"]').first())
  for (const name of ['Decline All', 'Customize', 'Accept All']) {
    await expect(notice.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
  }
})

test('About and both sitemaps expose the mission page on a small screen', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto(mount + '/about/')
  await expect(page.getByRole('region', { name: 'Cookie consent notice' })).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expectVisibleFocus(page.getByRole('link', { name: 'How we carry out our mission' }))
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Our Mission', exact: true })
  ).toBeVisible()
  await page.getByRole('button', { name: 'Decline All' }).click()
  const main = page.getByRole('main')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await page.goto(mount + '/about/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'About American Legion Post 64' })
  ).toBeVisible()

  await page.goto(mount + '/sitemap/')
  await expect(main.getByRole('link', { name: 'Our Mission', exact: true })).toHaveAttribute(
    'href',
    mount + missionPath
  )
  const xml = await request.get(mount + '/sitemap.xml')
  expect(await xml.text()).toContain(`<loc>${canonical}</loc>`)
})
