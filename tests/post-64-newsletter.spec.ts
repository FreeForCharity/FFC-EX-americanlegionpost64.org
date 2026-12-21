import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'

// Runs only on a build made with a fictional Mailchimp sign-up form
// (scripts/test-post-64-fixtures.sh), at the host root and at the Pages project
// path. The test answers the sign-up request itself: nothing reaches Mailchimp,
// WordPress or the live site, and every other outside request is blocked.
const file = process.env.POST64_NEWSLETTER_SIGNUP
const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const shots = process.env.POST64_NEWSLETTER_SHOTS
test.skip(!file, 'Needs a build with a fictional newsletter sign-up form')

const action = file ? new URL(JSON.parse(readFileSync(file, 'utf8')).action) : undefined
const cookie = 'et_bloom_subscribed_to_optin_29d31dd9d1c'

type Seen = {
  signups: URLSearchParams[]
  wordpress: string[]
  mailchimp: string[]
  blocked: string[]
}

async function guard(page: Page, baseURL: string, reply = { result: 'success', msg: 'Thanks' }) {
  const seen: Seen = { signups: [], wordpress: [], mailchimp: [], blocked: [] }
  await page.route('**/*', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET' && request.method() !== 'HEAD') {
      seen.blocked.push(request.method() + ' ' + url.href)
      return route.abort()
    }
    if (url.origin === new URL(baseURL).origin) return route.continue()
    if (url.origin === 'https://americanlegionpost64.org') seen.wordpress.push(url.pathname)
    if (url.hostname.endsWith('list-manage.com')) seen.mailchimp.push(url.origin + url.pathname)
    if (url.origin === action!.origin && url.pathname === '/subscribe/post-json') {
      seen.signups.push(url.searchParams)
      const callback = url.searchParams.get('c')
      return route.fulfill({
        contentType: 'application/javascript',
        body: callback + '(' + JSON.stringify(reply) + ')',
      })
    }
    return route.abort()
  })
  return seen
}

async function open(page: Page, path: string) {
  await page.clock.install()
  const response = await page.goto(mount + path)
  expect(response?.status()).toBe(200)
  const decline = page.getByRole('button', { name: 'Decline All' })
  if (await decline.isVisible()) await decline.click()
}

const popup = (page: Page) => page.locator('body > .et_bloom > .et_bloom_popup')

// The pop-up starts its 8-second timer once the page has hydrated. Wait for it to
// be in the page, and give its effect a moment, before moving the page clock.
// Screenshots for review, with the pop-up's 1-second fade-in finished.
async function shoot(page: Page, name: string) {
  if (!shots) return
  mkdirSync(shots, { recursive: true })
  await page.screenshot({ path: join(shots, name), animations: 'disabled' })
}

async function armed(page: Page) {
  await expect(popup(page)).toBeAttached()
  await page.waitForTimeout(300)
}

test('home shows the live pop-up 8 seconds in, and a sign-up reaches the Post’s list', async ({
  page,
  baseURL,
}) => {
  const seen = await guard(page, baseURL!)
  await open(page, '/')
  await armed(page)
  await expect(popup(page)).toBeHidden()
  await page.clock.fastForward(7000)
  await expect(popup(page)).toBeHidden()
  await page.clock.fastForward(1000)
  await expect(popup(page)).toBeVisible()

  const box = popup(page).locator('.et_bloom_form_container')
  await expect(box.locator('h2').first()).toHaveText('Subscribe To Our Newsletter')
  await expect(box.locator('.et_bloom_form_text p')).toHaveText(
    'Join our mailing list to receive our monthly newsletter.'
  )
  await expect(box.getByPlaceholder('First Name')).toBeVisible()
  await expect(box.getByPlaceholder('Last Name')).toBeVisible()
  await expect(box.getByPlaceholder('Email')).toBeVisible()
  await expect(box.locator('.et_bloom_form_footer')).toHaveText('Veterans Helping Veterans')
  // The live colours and fonts from WordPress's optin_2 rules.
  const header = box.locator('.et_bloom_form_header')
  await expect(header).toHaveCSS('background-color', 'rgb(0, 40, 104)')
  await expect(box.locator('button')).toHaveCSS('background-color', 'rgb(191, 10, 48)')
  await expect(box.locator('h2').first()).toHaveCSS('font-family', /PT Sans/)
  const rect = await box.boundingBox()
  const size = page.viewportSize()!
  expect(rect!.y).toBeGreaterThanOrEqual(0)
  expect(rect!.y + rect!.height).toBeLessThanOrEqual(size.height)
  await shoot(page, 'newsletter-home-1280.png')

  await box.getByPlaceholder('First Name').fill('Pat')
  await box.getByPlaceholder('Last Name').fill('Lee')
  await box.getByPlaceholder('Email').fill('pat@example.org')
  await box.getByRole('button', { name: 'SUBSCRIBE!' }).click()
  await expect(box.locator('.et_bloom_success_message')).toBeVisible()
  expect(seen.signups).toHaveLength(1)
  const sent = Object.fromEntries(seen.signups[0])
  expect(sent).toMatchObject({
    u: action!.searchParams.get('u'),
    id: '9d31dd9d1c',
    FNAME: 'Pat',
    LNAME: 'Lee',
    EMAIL: 'pat@example.org',
  })
  expect(sent['b_' + action!.searchParams.get('u') + '_9d31dd9d1c']).toBe('')
  await page.clock.fastForward(1800)
  await expect(popup(page)).toHaveCount(0)
  const cookies = await page.context().cookies()
  expect(cookies.find((item) => item.name === cookie)?.value).toBe('true')

  await page.reload()
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(300)
  await page.clock.fastForward(10000)
  await expect(popup(page)).toHaveCount(0)
  expect(seen.mailchimp).toEqual([action!.origin + '/subscribe/post-json'])
  expect(seen.wordpress).toEqual([])
  expect(seen.blocked).toEqual([])
})

for (const path of ['/support-veterans/donate/', '/support-veterans/peter-h-meier/']) {
  test(`${path} has no pop-up, as on live`, async ({ page, baseURL }) => {
    await guard(page, baseURL!)
    await open(page, path)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(300)
    await page.clock.fastForward(10000)
    await expect(popup(page)).toHaveCount(0)
    await expect(page.locator('link[href$="/post-64/newsletter/bloom.min.css"]')).toHaveCount(0)
  })
}

for (const path of ['/memorial-wall/', '/who-we-are/', '/topics/community-events/', '/tag/2026/']) {
  test(`${path} shows the pop-up, as on live`, async ({ page, baseURL }) => {
    await guard(page, baseURL!)
    await open(page, path)
    await armed(page)
    await page.clock.fastForward(8000)
    await expect(popup(page)).toBeVisible()
  })
}

test('reaching the end of the page opens it without waiting', async ({ page, baseURL }) => {
  await guard(page, baseURL!)
  await open(page, '/')
  await armed(page)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(popup(page)).toBeVisible()
})

test('the close button removes it until the next page, by mouse or keyboard', async ({
  page,
  baseURL,
}) => {
  await guard(page, baseURL!)
  await open(page, '/memorial-wall/')
  await armed(page)
  await page.clock.fastForward(8000)
  await popup(page).locator('.et_bloom_close_button').click()
  await page.clock.fastForward(400)
  await expect(popup(page)).toHaveCount(0)
  await page.clock.fastForward(10000)
  await expect(popup(page)).toHaveCount(0)

  await page.reload()
  await armed(page)
  await page.clock.fastForward(8000)
  const close = popup(page).getByRole('button', { name: 'Close' })
  await close.focus()
  await page.keyboard.press('Enter')
  await page.clock.fastForward(400)
  await expect(popup(page)).toHaveCount(0)
})

test('a problem from the list is shown above the fields', async ({ page, baseURL }) => {
  await guard(page, baseURL!, {
    result: 'error',
    msg: '0 - An email address must contain a single @.',
  })
  await open(page, '/')
  await armed(page)
  await page.clock.fastForward(8000)
  const box = popup(page)
  await box.getByPlaceholder('Email').fill('pat')
  await box.getByRole('button', { name: 'SUBSCRIBE!' }).click()
  await expect(box.locator('.et_bloom_error_message')).toHaveText(
    'An email address must contain a single @.'
  )
  await box.getByPlaceholder('Email').fill('')
  await box.getByRole('button', { name: 'SUBSCRIBE!' }).click()
  await expect(box.getByPlaceholder('Email')).toHaveClass('et_bloom_warn_field')
})

for (const width of [320, 375, 414]) {
  test(`fits a ${width}px phone`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 740 })
    await guard(page, baseURL!)
    await open(page, '/')
    await armed(page)
    await page.clock.fastForward(8000)
    const box = popup(page).locator('.et_bloom_form_container')
    await expect(box).toBeVisible()
    const rect = (await box.boundingBox())!
    expect(rect.x).toBeGreaterThanOrEqual(0)
    expect(rect.x + rect.width).toBeLessThanOrEqual(width)
    await expect(box.getByRole('button', { name: 'SUBSCRIBE!' })).toBeInViewport()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    )
    await shoot(page, `newsletter-home-${width}.png`)
  })
}
