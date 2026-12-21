import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

// Runs only on a build made with fictional Zeffy campaigns
// (scripts/test-post-64-fixtures.sh), at the host root and at the Pages project path.
// The test answers every request for those campaigns itself: nothing reaches Zeffy,
// WordPress or a payment processor, and no form is submitted.
const file = process.env.POST64_ZEFFY_CAMPAIGNS
const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const shots = process.env.POST64_ZEFFY_SHOTS
test.skip(!file, 'Needs a build with fictional Zeffy campaigns')

// The fixture build also has the newsletter pop-up. Bloom's own cookie marks this
// visitor as signed up, so the pop-up stays out of these checks.
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([
    { name: 'et_bloom_subscribed_to_optin_29d31dd9d1c', value: 'true', url: baseURL! },
  ])
})

const fictional = file ? JSON.parse(readFileSync(file, 'utf8')) : {}
const embed = 'https://www.zeffy.com/embed/donation-form/'
const pageUrl = 'https://www.zeffy.com/en-US/donation-form/'
const meier = 'in-the-remembrance-of-peter-h-meier'
const forms = [
  {
    path: '/support-veterans/donate/',
    slug: fictional.donate?.slug as string,
    other: fictional.memorial?.slug as string,
    title: 'American Legion Post 64 donation form on Zeffy',
    link: 'Open the donation form on Zeffy',
  },
  {
    path: '/memorial-wall/',
    slug: fictional.memorial?.slug as string,
    other: fictional.donate?.slug as string,
    title: 'Memorial Wall form on Zeffy',
    link: 'Open the Memorial Wall form on Zeffy',
  },
]

// A stand-in for the campaign's form inside the frame.
const fixtureForm =
  '<!doctype html><title>Fixture campaign</title>' +
  '<form><label>Fixture amount <input name="amount"></label></form>'

type Seen = { zeffy: string[]; wordpress: string[]; blocked: string[] }

async function guard(page: Page, baseURL: string, zeffyAnswers: boolean) {
  const seen: Seen = { zeffy: [], wordpress: [], blocked: [] }
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET' && request.method() !== 'HEAD') {
      seen.blocked.push(request.method() + ' ' + url.href)
      return route.abort()
    }
    if (url.origin === new URL(baseURL).origin) return route.continue()
    if (url.origin === 'https://americanlegionpost64.org') seen.wordpress.push(url.pathname)
    if (url.origin === 'https://www.zeffy.com') {
      seen.zeffy.push(url.pathname)
      if (zeffyAnswers && url.pathname.startsWith('/embed/donation-form/fixture-'))
        return route.fulfill({ contentType: 'text/html', body: fixtureForm })
    }
    return route.abort()
  })
  return seen
}

async function open(page: Page, path: string) {
  const response = await page.goto(mount + path)
  expect(response?.status()).toBe(200)
  const decline = page.getByRole('button', { name: 'Decline All' })
  if (await decline.isVisible()) await decline.click()
}

for (const form of forms) {
  test(`${form.path} shows its own campaign and no other`, async ({ page, baseURL }) => {
    const seen = await guard(page, baseURL!, true)
    await open(page, form.path)
    const main = page.locator('main')
    const frame = main.locator('iframe[src*="zeffy.com"]')
    await expect(frame).toHaveCount(1)
    await expect(frame).toHaveAttribute('src', embed + form.slug)
    await expect(frame).toHaveAccessibleName(form.title)
    await frame.scrollIntoViewIfNeeded()
    await expect(page.frameLocator('main iframe').getByLabel('Fixture amount')).toBeVisible()
    await expect(main.getByRole('link', { name: form.link })).toHaveAttribute(
      'href',
      pageUrl + form.slug
    )
    await expect(main.locator('[data-wordpress-form]')).toHaveCount(0)
    await expect(main.locator(`[src*="${form.other}"], [href*="${form.other}"]`)).toHaveCount(0)
    await expect(main.locator(`[src*="${meier}"], [href*="${meier}"]`)).toHaveCount(0)
    expect(seen.wordpress).toEqual([])
    expect(seen.blocked).toEqual([])
    if (shots) {
      mkdirSync(shots, { recursive: true })
      const name = (mount ? 'project' : 'root') + form.path.replaceAll('/', '_') + 'desktop.png'
      await page.screenshot({ path: join(shots, name) })
    }
  })

  test(`${form.path} fits a phone and keeps its link`, async ({ page, baseURL }) => {
    await guard(page, baseURL!, true)
    for (const width of [320, 375, 414]) {
      await page.setViewportSize({ width, height: 800 })
      await open(page, form.path)
      const box = page.locator('main .post-zeffy-form')
      await box.scrollIntoViewIfNeeded()
      const frame = await box.locator('iframe').boundingBox()
      expect(frame!.x).toBeGreaterThanOrEqual(0)
      expect(frame!.x + frame!.width).toBeLessThanOrEqual(width)
      expect(frame!.width).toBeGreaterThan(width * 0.7)
      const link = box.getByRole('link', { name: form.link })
      await link.scrollIntoViewIfNeeded()
      await expect(link).toBeInViewport()
      const linkBox = await link.boundingBox()
      expect(linkBox!.x + linkBox!.width).toBeLessThanOrEqual(width)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      ).toBeLessThanOrEqual(0)
      if (shots) {
        mkdirSync(shots, { recursive: true })
        const name = (mount ? 'project' : 'root') + form.path.replaceAll('/', '_') + width + '.png'
        await box.screenshot({ path: join(shots, name) })
      }
    }
  })

  test(`${form.path} is reached by keyboard: the form, then its link`, async ({
    page,
    baseURL,
  }) => {
    await guard(page, baseURL!, true)
    await open(page, form.path)
    const box = page.locator('main .post-zeffy-form')
    await box.scrollIntoViewIfNeeded()
    await expect(page.frameLocator('main iframe').getByLabel('Fixture amount')).toBeVisible()
    // Clicking the box's own padding sets where the next Tab starts, as a visitor would.
    await box.click({ position: { x: 3, y: 3 } })
    const stops: string[] = []
    for (let press = 0; press < 6; press++) {
      await page.keyboard.press('Tab')
      const stop = await page.evaluate(() => {
        const active = document.activeElement
        return active?.tagName === 'IFRAME' ? 'form frame' : (active?.textContent ?? '').trim()
      })
      stops.push(stop)
      if (stop === 'Admin@AmericanLegionPost64.org') break
    }
    expect(stops[0]).toBe('form frame')
    expect(stops.slice(-2)).toEqual([form.link, 'Admin@AmericanLegionPost64.org'])
  })

  test(`${form.path} keeps a readable way to give when Zeffy does not load`, async ({
    browser,
    baseURL,
  }) => {
    // No JavaScript and no answer from Zeffy: the page itself still says what to do.
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    const seen = await guard(page, baseURL!, false)
    await page.goto(mount + form.path)
    const box = page.locator('main .post-zeffy-form')
    await box.scrollIntoViewIfNeeded()
    await expect.poll(() => seen.zeffy).toContain('/embed/donation-form/' + form.slug)
    const fallback = box.locator('.post-zeffy-fallback')
    await expect(fallback).toBeVisible()
    await expect(fallback).toHaveText(
      `Form not showing? ${form.link}, or email Admin@AmericanLegionPost64.org.`
    )
    await expect(fallback.getByRole('link', { name: form.link })).toHaveAttribute(
      'href',
      pageUrl + form.slug
    )
    const style = await fallback.evaluate((p) => {
      const s = getComputedStyle(p)
      return { color: s.color, size: parseFloat(s.fontSize), shadow: s.textShadow }
    })
    expect(style.color).toBe('rgb(0, 40, 104)')
    expect(style.shadow).toBe('none')
    expect(style.size).toBeGreaterThanOrEqual(16)
    expect(seen.blocked).toEqual([])
    await context.close()
  })
}

test('the menu opens Donate with its campaign without reloading the page', async ({
  page,
  baseURL,
}) => {
  const seen = await guard(page, baseURL!, true)
  await open(page, '/')
  await page.evaluate(() => Object.assign(window, { sameDocument: true }))
  // Donate sits under Support Veterans, as on WordPress.
  const menu = page.getByRole('navigation', { name: 'Primary navigation' })
  await menu.getByRole('link', { name: 'Support Veterans', exact: true }).hover()
  await menu.getByRole('link', { name: 'Donate', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(mount + '/support-veterans/donate/$'))
  const frame = page.locator('main iframe[src*="zeffy.com"]')
  await expect(frame).toHaveAttribute('src', embed + fictional.donate.slug)
  expect(await page.evaluate(() => 'sameDocument' in window)).toBe(true)
  expect(seen.wordpress).toEqual([])
})

test('the Meier memorial keeps its own campaign', async ({ page, baseURL }) => {
  await guard(page, baseURL!, true)
  await open(page, '/support-veterans/peter-h-meier/')
  const main = page.locator('main')
  await expect(main.locator('iframe[src*="zeffy.com"]')).toHaveAttribute('src', embed + meier)
  for (const slug of [fictional.donate.slug, fictional.memorial.slug])
    await expect(main.locator(`[src*="${slug}"], [href*="${slug}"]`)).toHaveCount(0)
})

test('Contact Us keeps its WordPress form', async ({ page, baseURL }) => {
  await guard(page, baseURL!, true)
  await open(page, '/who-we-are/contact-us/')
  const main = page.locator('main')
  await expect(main.locator('[data-wordpress-form="987530557"]')).toHaveCount(1)
  await expect(main.locator('iframe[src*="zeffy.com"]')).toHaveCount(0)
})
