import { expect, test } from '@playwright/test'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const landing = basePath + '/who-we-are/'
const organization = landing + 'our-organization/'
const mission = landing + 'our-mission/'
const canonical = 'https://americanlegionpost64.org/who-we-are/'

test('Who We Are opens at the WordPress address and appears in both sitemaps', async ({
  page,
  request,
}) => {
  const response = await page.goto(landing)
  expect(response?.status()).toBe(200)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1, name: 'Who We Are' })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical)
  await expect(main.getByRole('link', { name: 'Our Mission' })).toHaveCount(2)
  await expect(main.getByRole('link', { name: 'Our Mission' }).first()).toHaveAttribute(
    'href',
    mission
  )
  await expect(main.getByRole('link', { name: 'Our Organization' })).toHaveAttribute(
    'href',
    organization
  )

  for (const from of ['/about/', '/sitemap/']) {
    await page.goto(basePath + from)
    const link = main.getByRole('link', { name: 'Who We Are', exact: true })
    await expect(link).toHaveAttribute('href', landing)
    await link.click()
    await expect(page).toHaveURL(landing)
  }
  const xml = await request.get(basePath + '/sitemap.xml')
  expect(xml.ok()).toBe(true)
  expect((await xml.text()).split('<loc>' + canonical + '</loc>')).toHaveLength(2)
})

test('the Who We Are menu keeps live widths and folds behind a button on phones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto(landing)
  const menu = page.getByRole('main').getByRole('navigation', { name: 'Who We Are:' })
  const contact = menu.getByRole('link', { name: 'Contact Us' })
  // Like Divi's menu, the list is never narrower than its longest word, so short
  // labels stay on one 80px line on narrow desktops.
  expect((await contact.boundingBox())?.height).toBeLessThan(100)

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(contact).toBeHidden()
  await menu.getByRole('button', { name: 'Open the Who We Are menu' }).click()
  await expect(menu.getByRole('button', { name: 'Close the Who We Are menu' })).toHaveAttribute(
    'aria-expanded',
    'true'
  )
  await expect(contact).toBeVisible()
})

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } })

  test('the Who We Are menu shows its links instead of a button', async ({ page }) => {
    await page.goto(landing)
    const menu = page.getByRole('main').getByRole('navigation', { name: 'Who We Are:' })
    await expect(menu.getByRole('link')).toHaveCount(5)
    await expect(menu.getByRole('link', { name: 'Our Partnerships' })).toBeVisible()
    await expect(menu.getByRole('button')).toBeHidden()
  })
})

test('the mobile menu connects the landing page, organization and mission', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(landing)
  await page.getByRole('button', { name: 'Decline All' }).click()
  const header = page.getByRole('banner')
  await header.getByRole('button', { name: 'Open menu' }).click()
  await header.getByRole('button', { name: 'Who We Are submenu' }).click()
  await header.getByRole('link', { name: 'Our organization' }).click()
  await expect(page).toHaveURL(organization)
  await page.getByRole('main').getByRole('link', { name: 'Who We Are', exact: true }).click()
  await expect(page).toHaveURL(landing)
  await header.getByRole('button', { name: 'Open menu' }).click()
  await expect(header.getByRole('link', { name: 'Who We Are' })).toHaveAttribute(
    'aria-current',
    'page'
  )
  await header.getByRole('button', { name: 'Who We Are submenu' }).click()
  await header.getByRole('link', { name: 'Our Mission' }).click()
  await expect(page).toHaveURL(mission)
  await expect(page.getByRole('heading', { level: 1, name: 'Our Mission' })).toBeVisible()
})

test('the skip link, work link, dialog and accordion support keyboard access', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.goto(landing)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'View Our Work' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#our-work')).toBeFocused()
  await page.keyboard.press('Tab')
  const learn = page.getByRole('link', { name: 'Learn More', exact: true })
  await expect(learn).toBeFocused()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Our Mission:' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused()
  await expect(dialog.getByRole('heading', { name: 'What We Do:' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(learn).toBeFocused()
  await expect(page).toHaveURL(landing)

  const summaries = page.locator('main summary')
  await expect(summaries).toHaveCount(5)
  await summaries.filter({ hasText: 'POW/MIA' }).focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'POW/MIA Empty Chair' })).toBeVisible()
  await expect(page.locator('details[open]')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('direct visits keep the original fragment spellings and the contact popup', async ({
  page,
}) => {
  for (const id of ['cotact_id', 'contact_id', 'Learn_More']) {
    await page.goto(landing + '#' + id)
    await page.reload()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    // No form or frame: the contact popup links to the Post's Zeffy contact form.
    await expect(page.locator('main form, main iframe')).toHaveCount(0)
    if (id === 'Learn_More') {
      await expect(dialog).toHaveAccessibleName('Our Mission:')
    } else {
      await expect(dialog).toHaveAccessibleName('Contact Us')
      await expect(
        dialog.locator(
          '[data-zeffy-form="contact"] a[href="https://www.zeffy.com/en-US/organizations/american-legion-23"]'
        )
      ).toHaveCount(1)
      // White text on the red panel: both links keep their underline.
      for (const link of await dialog.locator('[data-zeffy-form="contact"] a').all())
        await expect(link).toHaveCSS('text-decoration-line', 'underline')
      // The same 25px on the right as on the left.
      const gaps = await dialog.locator('[data-zeffy-form="contact"]').evaluate((form) => {
        const panel = form.parentElement!.parentElement!.getBoundingClientRect()
        const inner = form.getBoundingClientRect()
        return [inner.left - panel.left, panel.right - inner.right].map(Math.round)
      })
      expect(gaps).toEqual([25, 25])
      // The WordPress popup lists the VSO at (480) 234-0755 (checked 2026-12-17).
      await expect(dialog.getByRole('link', { name: '(480) 234-0755' })).toHaveAttribute(
        'href',
        'tel:+14802340755'
      )
    }
    await dialog.getByRole('button', { name: 'Close' }).click()
    await expect(page).toHaveURL(landing)
    await expect(dialog).toBeHidden()
  }
})

test('the Post menu stays available after scrolling on both restored pages', async ({ page }) => {
  for (const [width, height] of [
    [1440, 900],
    [480, 320],
  ]) {
    await page.setViewportSize({ width, height })
    for (const path of [landing, organization]) {
      await page.goto(path)
      const header = page.getByRole('banner')
      await expect(header).toBeVisible()
      await page.evaluate(() => window.scrollTo({ top: 1500, behavior: 'instant' }))
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000)
      await expect(header).toBeInViewport({ ratio: 1 })
      if (width === 480) {
        await header.getByRole('button', { name: 'Open menu' }).focus()
        await page.keyboard.press('Enter')
      }
      const toggle = header.getByRole('button', { name: 'Who We Are submenu' })
      await toggle.focus()
      await page.keyboard.press('Enter')
      await page.keyboard.press('Tab')
      const first = header.getByRole('link', { name: 'Our Mission' })
      await expect(first).toBeFocused()
      await expect
        .poll(() =>
          first.evaluate((element) => {
            const bounds = element.getBoundingClientRect()
            return element.contains(
              document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
            )
          })
        )
        .toBe(true)
      await page.keyboard.press('Escape')
      await expect(toggle).toBeFocused()
    }
  }
})
