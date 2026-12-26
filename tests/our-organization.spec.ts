import { expect, test } from '@playwright/test'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const organizationPath = basePath + '/who-we-are/our-organization/'
const canonical = 'https://americanlegionpost64.org/who-we-are/our-organization/'

test('the original organization URL opens directly and keeps the Stay Involved links in order', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 })
  const response = await page.goto(organizationPath)
  expect(response?.status()).toBe(200)
  await expect(page).toHaveTitle('Our Organization | Ahwatukee American Legion')
  await expect(page.getByRole('heading', { level: 1, name: 'Our Organization' })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical)
  await expect(page.getByRole('region', { name: 'Cookie consent notice' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)

  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  const main = page.getByRole('main')
  const calendar = main.getByRole('link', { name: 'Post Calendar' })
  await expect(calendar).toBeFocused()
  await expect(calendar).toHaveAttribute('target', '_blank')
  await page.keyboard.press('Tab')
  const newsletter = main.getByRole('link', { name: 'newsletter' })
  await expect(newsletter).toBeFocused()
  await expect(newsletter).toHaveAttribute('target', '_blank')
  await page.keyboard.press('Tab')
  const home = main.getByRole('link', { name: 'American Legion Post 64', exact: true })
  await expect(home).toBeFocused()
  await expect(home).toHaveAttribute('href', basePath + '/')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(basePath + '/')
})

test('About, History and both sitemaps list the organization page', async ({ page, request }) => {
  for (const path of ['/about/', '/history/', '/sitemap/']) {
    await page.goto(basePath + path)
    const link = page.getByRole('main').getByRole('link', { name: 'Our Organization' })
    await expect(link).toHaveAttribute('href', organizationPath)
    await link.click()
    await expect(page).toHaveURL(organizationPath)
  }
  const xml = await request.get(basePath + '/sitemap.xml')
  expect(await xml.text()).toContain(`<loc>${canonical}</loc>`)
})

test('the public organization copy, photos and service links survive the export', async ({
  page,
}) => {
  await page.goto(organizationPath)
  const main = page.getByRole('main')
  await expect(main).toContainText('founded in 1993')
  await expect(main.getByRole('link', { name: 'Who We Are', exact: true })).toHaveAttribute(
    'href',
    basePath + '/who-we-are/'
  )
  await expect(main).toContainText('Ahwatukee Recreation Center')
  await expect(main).toContainText('Guadalupe, AZ Post 124')
  await expect(main).toContainText('2024 Certificate of Achievement')
  await expect(main.getByRole('img', { name: /Gerald “Voodoo” Valle/ })).toHaveAttribute(
    'alt',
    /March 17, 2024/
  )
  await expect(main.getByRole('img', { name: /Brenda Smull/ })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Marines' })).toHaveAttribute('target', '_blank')
  await expect(main.getByRole('link', { name: 'Post Calendar' })).toHaveAttribute(
    'href',
    basePath + '/project/post-64-calendar/'
  )
  await expect(main.getByRole('link', { name: 'newsletter' })).toHaveAttribute(
    'href',
    basePath + '/newsroom/post-64s-monthly-newsletter/'
  )
  await expect(main.getByRole('link', { name: 'Space Force' })).toHaveAttribute(
    'href',
    'https://www.spaceforce.mil/'
  )
  const images = main.locator('img')
  // 13 page images plus the Be the One logo in WordPress's in-body footer copy.
  await expect(images).toHaveCount(14)
  await images.evaluateAll(async (elements) =>
    Promise.all(
      elements.map(async (element) => {
        const image = element as HTMLImageElement
        image.loading = 'eager'
        await image.decode()
        if (!image.naturalWidth || new URL(image.src).origin !== location.origin)
          throw Error(image.src)
      })
    )
  )
})

test('the five public award captions stay paired with their original photographs', async ({
  page,
}) => {
  await page.goto(organizationPath)
  const main = page.getByRole('main')
  for (const [photo, caption] of [
    ['commander-visit', '2025-2026 Department Commander Visit to Post 64 for Appreciation'],
    ['guadalupe-visit', '2025-2026 VSO/CHAPLAIN visit to speak with Post 64'],
    ['certificate', '2024 Certificate of Achievement'],
    [
      'member-award',
      '2024-2025 Certificates of Achievement to Leadership for Assistance In Prior Year Of Service',
    ],
    [
      'past-commander',
      '2023-2024 Certificates of Achievement to Leadership for Assistance In Prior Year Of Service',
    ],
  ]) {
    const award = main.locator('section').filter({ has: page.getByText(caption, { exact: true }) })
    await expect(award.getByRole('img')).toHaveAttribute(
      'src',
      basePath + `/Images/post-64/${photo}.webp`
    )
  }
})

test('History and the flag retirement story stay reachable through their own sections', async ({
  page,
}) => {
  await page.goto(organizationPath)
  const main = page.getByRole('main')
  await expect(
    main.locator('a[href$="/history/"], a[href$="/news/american-flag-retirement-boxes/"]')
  ).toHaveCount(0)
  await page.goto(basePath + '/news/')
  const story = main
    .getByRole('list', { name: 'News posts' })
    .getByRole('link', { name: 'American Flag Retirement Boxes', exact: true })
  await expect(story).toHaveAttribute('href', basePath + '/news/american-flag-retirement-boxes/')
  await story.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(basePath + '/news/american-flag-retirement-boxes/')
  await page.goto(basePath + '/history/')
  const organization = main.getByRole('link', { name: 'Our Organization' })
  await organization.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(organizationPath)
})

test('the WordPress menu works with a keyboard and returns focus on Escape', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(organizationPath)
  const header = page.getByRole('banner')
  const nav = header.getByRole('navigation')
  await expect(nav.locator('a')).toHaveCount(39)
  await expect(nav.getByRole('link')).toHaveCount(6)
  await expect(nav.locator('[aria-current="page"]')).toHaveAttribute('href', organizationPath)
  const expand = nav.getByRole('button', { name: 'Who We Are submenu' })
  await expand.focus()
  await page.keyboard.press('Enter')
  await expect(expand).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Tab')
  const mission = nav.getByRole('link', { name: 'Our Mission' })
  await expect(mission).toBeFocused()
  await expect(mission).toHaveAttribute('href', basePath + '/who-we-are/our-mission/')
  await page.keyboard.press('Escape')
  await expect(expand).toBeFocused()
  await expect(mission).toBeHidden()
  await header.getByRole('button', { name: 'Search', exact: true }).click()
  const search = page.getByRole('searchbox')
  await expect(search).toBeFocused()
  await search.fill('organization')
  await expect(
    page.getByRole('dialog').getByRole('link', { name: 'Our organization' })
  ).toHaveAttribute('href', organizationPath)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(header.getByRole('button', { name: 'Search', exact: true })).toBeFocused()
})

test('pointer movement keeps a keyboard-focused desktop submenu open', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(organizationPath)
  await expect(page.getByRole('region', { name: 'Cookie consent notice' })).toBeVisible()
  const header = page.getByRole('banner')
  const nav = header.getByRole('navigation')
  const who = nav.getByRole('link', { name: 'Who We Are', exact: true })
  const expand = nav.getByRole('button', { name: 'Who We Are submenu' })
  const mission = nav.getByRole('link', { name: 'Our Mission' })
  const outside = header.getByRole('button', { name: 'Search', exact: true })

  // A pointer-only visit still closes on exit.
  await who.hover()
  await expect(mission).toBeVisible()
  await outside.hover()
  await expect(expand).toHaveAttribute('aria-expanded', 'false')

  await expand.focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(mission).toBeFocused()
  await mission.hover()
  await outside.hover()
  await expect(expand).toHaveAttribute('aria-expanded', 'true')
  await expect(mission).toBeFocused()

  await nav.getByRole('link', { name: 'What We Do', exact: true }).hover()
  await expect(mission).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(nav.getByRole('link', { name: 'Our Leadership' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(expand).toBeFocused()
  await expect(mission).toBeHidden()
})

test('focused desktop links stay above the cookie notice on short screens', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 460 })
  await page.goto(organizationPath)
  const notice = page.getByRole('region', { name: 'Cookie consent notice' })
  await expect(notice).toBeVisible()
  const menus = page.getByRole('banner').getByRole('navigation').getByRole('button')
  await expect(menus).toHaveCount(6)
  for (const menu of await menus.all()) {
    await menu.focus()
    await page.keyboard.press('Enter')
    const panel = page.locator('#' + (await menu.getAttribute('aria-controls')))
    await expect(panel).toBeVisible()
    for (const link of await panel.getByRole('link').all()) {
      await page.keyboard.press('Tab')
      await expect(link).toBeFocused()
      await expect
        .poll(() =>
          link.evaluate((el) => {
            const rect = el.getBoundingClientRect()
            const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
            return el.matches(':focus-visible') && el.contains(hit)
          })
        )
        .toBe(true)
    }
    await page.keyboard.press('Escape')
    await expect(menu).toBeFocused()
  }
  await expect(notice).toBeVisible()
})

test('mobile menu opens Mission inside the same export and survives a reload', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(organizationPath)
  await page.getByRole('button', { name: 'Decline All' }).click()
  const header = page.getByRole('banner')
  const menu = header.getByRole('button', { name: 'Open menu' })
  await menu.click()
  const expand = header.getByRole('button', { name: 'Who We Are submenu' })
  await expand.click()
  await page.keyboard.press('Tab')
  const mission = header.getByRole('link', { name: 'Our Mission' })
  await expect(mission).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(expand).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await menu.click()
  await expand.click()
  await mission.click()
  await expect(page).toHaveURL(basePath + '/who-we-are/our-mission/')
  expect((await page.reload())?.status()).toBe(200)
  await expect(page.getByRole('heading', { level: 1, name: 'Our Mission' })).toBeVisible()
})

test.describe('touch navigation', () => {
  test.use({ hasTouch: true })

  test('phone taps open the menu, toggle Who We Are and reach Our Mission', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(organizationPath)
    await page.getByRole('button', { name: 'Decline All' }).tap()
    const header = page.getByRole('banner')
    const menu = header.locator('button[aria-controls="post-menu"]')
    await menu.tap()
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    const expand = header.getByRole('button', { name: 'Who We Are submenu' })
    const mission = header.getByRole('link', { name: 'Our Mission' })
    await expand.tap()
    await expect(expand).toHaveAttribute('aria-expanded', 'true')
    await expect(mission).toBeVisible()
    await expand.tap()
    await expect(expand).toHaveAttribute('aria-expanded', 'false')
    await expect(mission).toBeHidden()
    await expand.tap()
    await mission.tap()
    await expect(page).toHaveURL(basePath + '/who-we-are/our-mission/')
    await expect(page.getByRole('heading', { level: 1, name: 'Our Mission' })).toBeVisible()
    // Whichever header the destination uses, no Post menu is left open.
    await expect(page.locator('#post-menu[data-open="true"]')).toHaveCount(0)
  })

  test('wide touch screens open submenus by tap without relying on hover', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto(organizationPath)
    await page.getByRole('button', { name: 'Decline All' }).tap()
    const header = page.getByRole('banner')
    const expand = header.getByRole('button', { name: 'Who We Are submenu' })
    const mission = header.getByRole('link', { name: 'Our Mission' })
    await expand.tap()
    await expect(expand).toHaveAttribute('aria-expanded', 'true')
    await expect(mission).toBeVisible()
    await expand.tap()
    await expect(expand).toHaveAttribute('aria-expanded', 'false')
    await expect(mission).toBeHidden()
    await expand.tap()
    await mission.tap()
    await expect(page).toHaveURL(basePath + '/who-we-are/our-mission/')
    await expect(page.getByRole('heading', { level: 1, name: 'Our Mission' })).toBeVisible()
  })
})
