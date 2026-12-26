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
// Start as a new visitor, without the signed-up cookie the other tests carry.
test.use({ storageState: { cookies: [], origins: [] } })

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
    if (url.hostname === 'list-manage.com' || url.hostname.endsWith('.list-manage.com'))
      seen.mailchimp.push(url.origin + url.pathname)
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

const popup = (page: Page) => page.locator('body > .et_bloom > .et_bloom_popup')

async function open(page: Page, path: string) {
  await page.clock.install()
  const response = await page.goto(mount + path)
  expect(response?.status()).toBe(200)
}

// Live holds the pop-up back until the visitor's first key, click, mouse move,
// wheel or touch. Wait for the page to hydrate and its fonts to load, and decline
// the cookie banner; then a mouse move starts the 8 seconds and fixes where the
// end of the page is, as on live.
async function visit(page: Page, path: string) {
  await open(page, path)
  await expect(popup(page)).toBeAttached()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.waitForTimeout(300)
  // A plain click event: Playwright's own click would first scroll the sticky
  // banner into view, which a visitor's click doesn't do.
  const decline = page.getByRole('button', { name: 'Decline All' })
  if (await decline.isVisible()) await decline.dispatchEvent('click')
  await expect(decline).toBeHidden()
  await page.mouse.move(1, 1)
}

// Screenshots for review, with the pop-up's 1-second fade-in finished.
async function shoot(page: Page, name: string) {
  if (!shots) return
  mkdirSync(shots, { recursive: true })
  await page.screenshot({ path: join(shots, name), animations: 'disabled' })
}

async function subscribe(page: Page, email: string) {
  const box = popup(page)
  await box.getByPlaceholder('Email').fill(email)
  await box.getByRole('button', { name: 'SUBSCRIBE!' }).click()
}

test('home shows the live pop-up 8 seconds in, and a sign-up reaches the Post’s list', async ({
  page,
  baseURL,
}) => {
  const seen = await guard(page, baseURL!)
  await visit(page, '/')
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
  // Live loads PT Sans bold, so the heading uses the real bold face.
  expect(
    await page.evaluate(async () => {
      await document.fonts.ready
      return (
        document.fonts.check('700 30px "PT Sans"') &&
        [...document.fonts].some(
          (face) =>
            face.family.includes('PT Sans') && face.weight === '700' && face.status === 'loaded'
        )
      )
    })
  ).toBe(true)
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
    await page.mouse.move(1, 1)
    await page.clock.fastForward(30000)
    await expect(popup(page)).toHaveCount(0)
    await expect(page.locator('link[href$="/post-64/newsletter/bloom.min.css"]')).toHaveCount(0)
  })
}

for (const path of [
  '/memorial-wall/',
  '/who-we-are/',
  '/who-we-are/our-organization/',
  '/topics/community-events/',
  '/tag/2026/',
]) {
  test(`${path} shows the pop-up, as on live`, async ({ page, baseURL }) => {
    await guard(page, baseURL!)
    await visit(page, path)
    await page.clock.fastForward(8000)
    await expect(popup(page)).toBeVisible()
  })
}

test('scrolling with the wheel to the end of the page opens it without waiting', async ({
  page,
  baseURL,
}) => {
  await guard(page, baseURL!)
  await open(page, '/')
  await expect(popup(page)).toBeAttached()
  await page.waitForTimeout(300)
  await page.mouse.move(400, 300)
  await page.mouse.wheel(0, 100000)
  await expect(popup(page)).toBeVisible()
})

test('on a post it opens where the post ends, as on live, before the footer', async ({
  page,
  baseURL,
}) => {
  await guard(page, baseURL!)
  await visit(page, '/2019-boys-state/')
  const trigger = page.locator('#et-main-area .et_bloom_bottom_trigger')
  await expect(trigger).toHaveCount(1)
  const end = await trigger.evaluate((element) => {
    const top = element.getBoundingClientRect().top + window.scrollY
    const footer = document.querySelector('footer')
    return { top, footer: footer ? footer.getBoundingClientRect().top + window.scrollY : Infinity }
  })
  expect(end.top).toBeLessThan(end.footer)
  await page.evaluate((top) => window.scrollTo(0, top - window.innerHeight - 40), end.top)
  await expect(popup(page)).toBeHidden()
  await page.evaluate((top) => window.scrollTo(0, top - window.innerHeight + 40), end.top)
  await expect(popup(page)).toBeVisible()
})

test('the close button removes it until the next page, by mouse or keyboard', async ({
  page,
  baseURL,
}) => {
  await guard(page, baseURL!)
  await visit(page, '/memorial-wall/')
  await page.clock.fastForward(8000)
  await popup(page).locator('.et_bloom_close_button').click()
  await page.clock.fastForward(400)
  await expect(popup(page)).toHaveCount(0)
  await page.clock.fastForward(10000)
  await expect(popup(page)).toHaveCount(0)

  await page.reload()
  await expect(popup(page)).toBeAttached()
  await page.waitForTimeout(300)
  await page.mouse.move(2, 2)
  await page.clock.fastForward(8000)
  const close = popup(page).getByRole('button', { name: 'Close' })
  await close.focus()
  await page.keyboard.press('Enter')
  await page.clock.fastForward(400)
  await expect(popup(page)).toHaveCount(0)
})

test('it is a modal dialog: named, focused, and closed with Escape', async ({ page, baseURL }) => {
  await guard(page, baseURL!)
  await visit(page, '/memorial-wall/')
  const link = page.locator('header a[href]').first()
  await link.focus()
  await page.clock.fastForward(8000)
  const dialog = page.getByRole('dialog', { name: 'Subscribe To Our Newsletter' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toBeFocused()
  // The page behind it is out of reach.
  for (const part of ['header', '#main', 'footer'])
    await expect(page.locator('body > ' + part)).toHaveAttribute('inert', '')
  await link.evaluate((element: HTMLElement) => element.focus())
  await expect(dialog).toBeFocused()

  // Tab goes round the dialog's own controls, each with a visible outline.
  const controls = [
    dialog.getByPlaceholder('First Name'),
    dialog.getByPlaceholder('Last Name'),
    dialog.getByPlaceholder('Email'),
    dialog.getByRole('button', { name: 'SUBSCRIBE!' }),
    dialog.getByRole('button', { name: 'Close' }),
  ]
  for (const control of [...controls, controls[0]]) {
    await page.keyboard.press('Tab')
    await expect(control).toBeFocused()
    await expect(control).toHaveCSS('outline-color', 'rgb(0, 40, 104)')
    await expect(control).toHaveCSS('outline-style', 'solid')
    await expect(control).toHaveCSS('outline-width', '3px')
    await expect(control).toHaveCSS('box-shadow', 'rgb(255, 255, 255) 0px 0px 0px 6px')
  }
  await page.keyboard.press('Shift+Tab')
  await expect(controls[4]).toBeFocused()
  await shoot(page, 'newsletter-close-focus-1280.png')

  await page.keyboard.press('Escape')
  await expect(link).toBeFocused()
  await page.clock.fastForward(400)
  await expect(popup(page)).toHaveCount(0)
  await expect(page.locator('[inert]')).toHaveCount(0)
})

// The menu closes as soon as the pop-up takes the focus, hiding the link it was on.
test('it gives the focus back to the menu it was opened over', async ({ page, baseURL }) => {
  await guard(page, baseURL!)
  await visit(page, '/memorial-wall/')
  const toggle = page.getByRole('button', { name: 'Who We Are submenu' })
  await toggle.focus()
  await page.keyboard.press('Enter')
  const item = page.getByRole('navigation').getByRole('link', { name: 'Our Mission' })
  await item.focus()
  await expect(item).toBeFocused()
  await page.clock.fastForward(8000)
  await expect(page.getByRole('dialog', { name: 'Subscribe To Our Newsletter' })).toBeFocused()
  await page.keyboard.press('Escape')
  await page.clock.fastForward(400)
  await expect(popup(page)).toHaveCount(0)
  await expect(toggle).toBeFocused()
})

test('it waits for an open dialog to close', async ({ page, baseURL }) => {
  await guard(page, baseURL!)
  await visit(page, '/memorial-wall/')
  await page.evaluate(() => window.openCookiePreferences!())
  const preferences = page.getByRole('dialog', { name: 'Cookie Preferences' })
  await expect(preferences).toBeVisible()
  await page.clock.fastForward(9000)
  await expect(popup(page)).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(preferences).toHaveCount(0)
  await page.clock.fastForward(500)
  await expect(popup(page)).toBeVisible()
})

test('the address sent is the one that was checked', async ({ page, baseURL }) => {
  const seen = await guard(page, baseURL!)
  await visit(page, '/')
  await page.clock.fastForward(8000)
  await subscribe(page, 'p a t@example.org')
  await expect(popup(page).locator('.et_bloom_success_message')).toBeVisible()
  expect(seen.signups.map((sent) => sent.get('EMAIL'))).toEqual(['pat@example.org'])
})

test('an address WordPress refuses shows "Invalid email" and is not sent', async ({
  page,
  baseURL,
}) => {
  const seen = await guard(page, baseURL!)
  await visit(page, '/')
  await page.clock.fastForward(8000)
  await subscribe(page, 'pat')
  await expect(popup(page).locator('.et_bloom_error_message')).toHaveText('Invalid email')
  await subscribe(page, '')
  await expect(popup(page).getByPlaceholder('Email')).toHaveClass('et_bloom_warn_field')
  await expect(popup(page).getByRole('alert')).toHaveText('Please enter your email address.')
  expect(seen.signups).toHaveLength(0)
})

test('a problem from the list shows Bloom’s message above the fields', async ({
  page,
  baseURL,
}) => {
  await guard(page, baseURL!, { result: 'error', msg: 'This email cannot be added to this list.' })
  await visit(page, '/')
  await page.clock.fastForward(8000)
  await subscribe(page, 'pat@example.org')
  await expect(popup(page).locator('.et_bloom_error_message')).toHaveText(
    'An error occurred, please try later.'
  )
})

test('an address already on the list is thanked, as on live', async ({ page, baseURL }) => {
  await guard(page, baseURL!, {
    result: 'error',
    msg: 'pat@example.org is already subscribed to list Ahwatukee Post 64. <a href="https://x">Click here to update your profile</a>',
  })
  await visit(page, '/')
  await page.clock.fastForward(8000)
  await subscribe(page, 'pat@example.org')
  await expect(popup(page).locator('.et_bloom_success_message')).toBeVisible()
  const cookies = await page.context().cookies()
  expect(cookies.find((item) => item.name === cookie)?.value).toBe('true')
})

for (const width of [320, 375, 414]) {
  test(`fits a ${width}px phone`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 740 })
    await guard(page, baseURL!)
    await visit(page, '/')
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
