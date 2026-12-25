import { expect, test } from '@playwright/test'
import pages from '../src/data/post-64/pages.json'
import aliases from '../src/data/post-64/aliases.json'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const canonical = 'https://americanlegionpost64.org'
const archive = '/newsroom/ahwatukee-post-64-press-releases-and-blogs/'

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (request) => {
    const url = new URL(request.request().url())
    return url.hostname === 'localhost' ? request.continue() : request.abort()
  })
})

test('every primary menu destination exists offline, including nested links', async ({
  page,
  request,
}) => {
  await page.goto(mount + '/')
  const hrefs = await page
    .locator('header nav a')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))
  expect(hrefs).toHaveLength(39)
  expect(new Set(hrefs).size).toBe(38)
  for (const href of new Set(hrefs)) {
    expect(href).toMatch(new RegExp('^' + mount + '/'))
    const response = await request.get(href!, { maxRedirects: 0 })
    expect(response.status(), href!).toBe(200)
    expect(await response.text(), href!).toContain('<main')
  }
})

test('the news archive includes each original article and all seven publication pages', async ({
  page,
  request,
}) => {
  // As on WordPress, the articles are spread over the archive and its six older pages.
  const posts = pages.filter((p) => p.kind === 'post')
  expect(posts).toHaveLength(51)
  const listed = new Set<string>()
  for (const route of [archive, ...[2, 3, 4, 5, 6, 7].map((n) => archive + 'page/' + n + '/')]) {
    await page.goto(mount + route)
    for (const href of await page
      .locator('main article.et_pb_post .entry-title a')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href'))))
      listed.add(href!)
  }
  expect([...listed].sort()).toEqual(posts.map((p) => mount + p.path).sort())
  await page.goto(mount + archive)
  const entries = page.locator('main article.et_pb_post .entry-title a')
  const urls = await entries.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))
  for (let n = 2; n <= 7; n++) {
    const res = await request.get(mount + archive + 'page/' + n + '/')
    expect(res.status()).toBe(200)
  }
  await entries.first().click()
  await expect(page).toHaveURL(urls[0]!)
  expect((await page.reload())?.status()).toBe(200)
  await expect(page.getByRole('main').locator('h1').first()).toBeVisible()
})

test('service destinations stay separate from WordPress and from each other', async ({ page }) => {
  await page.goto(mount + '/project/post-64-calendar/')
  const calendar = page.locator('main iframe[title*="Outlook"]')
  await expect(calendar).toHaveAttribute(
    'src',
    /^https:\/\/outlook\.office365\.com\/owa\/calendar\//
  )
  await expect(page.locator('main a[href*="outlook.office365.com"]').first()).toHaveAttribute(
    'href',
    (await calendar.getAttribute('src'))!
  )
  for (const path of ['/newsletter/', '/contact/']) {
    await page.goto(mount + path)
    await expect(page.locator('main a[href^="mailto:"]').first()).toHaveAttribute(
      'href',
      /^mailto:[^?]+\?subject=/
    )
    await expect(page.locator('main form')).toHaveCount(0)
  }
  await page.goto(mount + '/members/')
  await expect(page.locator('main a[href="https://mylegion.org/"]')).toBeVisible()
  // Until the Post names their own Zeffy forms, Donate and Memorial Wall keep their own
  // WordPress forms. Neither reaches the Meier memorial, Spring Fling or any other campaign.
  for (const path of ['/support-veterans/donate/', '/memorial-wall/']) {
    await page.goto(mount + path)
    await expect(page.locator('main form[id^="forminator-module-"]')).toHaveCount(1)
    await expect(
      page.locator(
        'main form:not([id^="forminator-module-"]), main iframe, main [href*="zeffy.com"], main [href*="peter-h-meier"]'
      )
    ).toHaveCount(0)
  }
  // FFC's Ways to Give page links to the Post's Donate page and embeds nothing.
  await page.goto(mount + '/donate/')
  await expect(page.locator('main form, main iframe, main a[href*="zeffy.com"]')).toHaveCount(0)
  await page.goto(mount + '/support-veterans/peter-h-meier/')
  await expect(page.locator('main iframe')).toHaveAttribute(
    'src',
    /^https:\/\/www\.zeffy\.com\/embed\/donation-form\/in-the-remembrance-of-peter-h-meier/
  )
})

test('historic aliases serve the original destination with its own canonical URL', async ({
  page,
}) => {
  for (const [path, target] of Object.entries(aliases)) {
    expect((await page.goto(mount + path))?.status()).toBe(200)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical + target)
  }
})

test('Donate and Memorial Wall keep their own WordPress forms; Contact opens the Post’s Zeffy page', async ({
  page,
}) => {
  // Tests run offline: record what each page asks the Post's WordPress forms backend for.
  const backend: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.origin === canonical) backend.push(url.pathname)
  })
  const main = page.getByRole('main')
  await page.goto(mount + '/support-veterans/')
  const giving = main.getByRole('link', { name: 'Online donations', exact: true }).first()
  await expect(giving).toHaveAttribute('href', mount + '/support-veterans/donate/')
  // WordPress's own labels; their WordPress links are empty, so each opens the donate route.
  const labels = main.getByRole('link', {
    name: /^(Online donations|Donate Now|Donate online today!)$/i,
  })
  await expect(labels).not.toHaveCount(0)
  for (const link of await labels.all()) {
    await expect(link).toHaveAttribute('href', mount + '/support-veterans/donate/')
  }
  await page.getByRole('button', { name: 'Decline All' }).click()
  await giving.click()
  await expect(page).toHaveURL(mount + '/support-veterans/donate/')

  for (const [route, form, details] of [
    ['/support-veterans/donate/', '987542841', ''],
    [
      '/memorial-wall/',
      '987543095',
      ' with your veteran’s name and branch of service, and the name and mailing address for your poppy',
    ],
  ]) {
    backend.length = 0
    if (new URL(page.url()).pathname !== mount + route) await page.goto(mount + route)
    const placeholder = main.locator('form#forminator-module-' + form)
    await expect(placeholder).toHaveCount(1)
    await expect(placeholder).toHaveAttribute('data-forminator-render', '0')
    // With WordPress unreachable, visitors get the Post's published address instead of a
    // blank space, and on the Memorial Wall what the Post needs from them.
    const note = main.locator('.post-form-unavailable')
    await expect(note).toHaveText(
      'This form could not be loaded. Please try again later, or email Admin@AmericanLegionPost64.org' +
        details +
        '.'
    )
    await expect(
      note.getByRole('link', { name: 'Admin@AmericanLegionPost64.org' })
    ).toHaveAttribute('href', 'mailto:Admin@AmericanLegionPost64.org')
    expect(backend, route).toContain('/wp-includes/js/jquery/jquery.min.js')
    await expect(
      page.locator('link[href="' + mount + '/post-64/forms/' + form + '.min.css"]')
    ).toHaveCount(1)
  }

  for (const route of ['/who-we-are/contact-us/', '/membership/']) {
    backend.length = 0
    await page.goto(mount + route)
    const contact = main.locator('[data-zeffy-form="contact"]')
    await expect(contact.getByRole('link', { name: 'Message Post 64 on Zeffy' })).toHaveAttribute(
      'href',
      'https://www.zeffy.com/en-US/organizations/american-legion-23'
    )
    await expect(
      contact.getByRole('link', { name: 'Admin@AmericanLegionPost64.org' })
    ).toHaveAttribute('href', 'mailto:Admin@AmericanLegionPost64.org')
    await expect(main.locator('form, .post-form-unavailable')).toHaveCount(0)
    await expect(page.locator('link[href*="/post-64/forms/"]')).toHaveCount(0)
    // These pages ask the Post's WordPress for nothing.
    expect(backend, route).toEqual([])
  }

  await page.goto(mount + archive)
  const wall = main.locator('a[href="' + mount + '/memorial-wall/"]')
  await expect(wall).toHaveCount(4)
  for (const link of await wall.all())
    await expect(link).toHaveAccessibleName('Ahwatukee Post 64 Press Release & Blogs')
  await wall.first().click()
  await expect(page).toHaveURL(mount + '/memorial-wall/')
  await expect(main.locator('form#forminator-module-987543095')).toHaveCount(1)

  // The FFC /donate/ page keeps its button to the Post's donate page.
  await page.goto(mount + '/donate/')
  await expect(main.getByRole('link', { name: 'Donate Online (current site)' })).toHaveAttribute(
    'href',
    canonical + '/support-veterans/donate/'
  )
})

test('the note that replaces an unavailable WordPress form stays readable and reachable by keyboard', async ({
  page,
}) => {
  // Both forms sit in headings, whose small caps, underline and shadow the note must not take.
  for (const route of ['/support-veterans/donate/', '/memorial-wall/']) {
    await page.goto(mount + route)
    const note = page.getByRole('main').locator('.post-form-unavailable')
    await expect(note).toBeVisible()
    const link = note.getByRole('link', { name: 'Admin@AmericanLegionPost64.org' })
    const contrast = await note.evaluate((element) => {
      const rgb = (color: string) =>
        color
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number)
      const luminance = (color: string) =>
        rgb(color)
          .map((v) => v / 255)
          .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
          .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
      const ratio = (a: string, b: string) => {
        const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
        return (high + 0.05) / (low + 0.05)
      }
      const background = getComputedStyle(element).backgroundColor
      const mail = getComputedStyle(element.querySelector('a')!)
      return {
        text: ratio(getComputedStyle(element).color, background),
        link: ratio(mail.color, background),
        underlined: mail.textDecorationLine.includes('underline'),
      }
    })
    expect(contrast.text, route).toBeGreaterThanOrEqual(4.5)
    expect(contrast.link, route).toBeGreaterThanOrEqual(4.5)
    expect(contrast.underlined, route).toBe(true)
    await expect(note).toHaveCSS('font-variant-caps', 'normal')
    await expect(note).toHaveCSS('font-size', '16px')
    for (let i = 0; i < 100 && !(await link.evaluate((a) => a === document.activeElement)); i++)
      await page.keyboard.press('Tab')
    await expect(link).toBeFocused()
    expect(
      await link.evaluate(
        (a) => a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none'
      ),
      route
    ).toBe(true)
  }
})

test('the Meier campaign keeps its memorial context and Spring Fling has a separate destination', async ({
  page,
}) => {
  const campaign = 'https://www.zeffy.com/en-US/donation-form/in-the-remembrance-of-peter-h-meier'
  const spring = 'https://www.zeffy.com/en-US/donation-form/spring-fling-3'
  const main = page.getByRole('main')
  for (const route of [
    '/support-veterans/peter-h-meier/',
    '/peter-h-meier/',
    '/a-place-to-write-memories-of-pete/',
    archive,
  ]) {
    await page.goto(mount + route)
    await expect(main.locator('a[href*="zeffy.com"]')).toHaveAttribute('href', campaign)
    await expect(main).toContainText(/Pete(r H\.?)? Meier/)
  }
  for (const path of ['/support-veterans/peter-h-meier/', '/peter-h-meier/']) {
    await page.goto(mount + path)
    const handoff = main.getByRole('link', {
      name: 'https://www.zeffy.com/en-US/donation-form/in-the-remembrance-of-peter-h-meier',
    })
    const toggle = main
      .locator('summary')
      .filter({ hasText: 'Peter H. Meier memorial form on Zeffy' })
    const frame = main.locator('iframe[title="Peter H. Meier memorial donations"]')
    await expect(handoff).toHaveAttribute('href', campaign)
    await expect(handoff).toBeVisible()
    await expect(frame).toHaveAttribute(
      'src',
      'https://www.zeffy.com/embed/donation-form/in-the-remembrance-of-peter-h-meier'
    )
    await expect(frame).toHaveAttribute('loading', 'lazy')
    await expect(frame).toBeHidden()
    await toggle.press('Enter')
    await expect(frame).toBeVisible()
    await expect(toggle).toBeFocused()
    await toggle.press('Space')
    await expect(frame).toBeHidden()
    await expect(handoff).toBeVisible()
  }
  await page.goto(mount + '/spring-fling/')
  await expect(main.locator('a[href*="zeffy.com"]')).toHaveAttribute('href', spring)
  await expect(main).toContainText('Silent Auction – Raffles Ticket Prices')
  await expect(main.locator('iframe, form')).toHaveCount(0)
  await main.getByRole('link', { name: 'Spring Fling on Zeffy' }).click({ trial: true })
})

test('archived invitations explain that comments and uploads are unavailable', async ({ page }) => {
  for (const route of [
    '/a-place-to-write-memories-of-pete/',
    '/remembering-legionnarie-jack-armstrong/',
    archive,
    archive + 'page/3/',
  ]) {
    await page.goto(mount + route)
    const main = page.getByRole('main')
    await expect(main.getByRole('note').filter({ hasText: 'Archive note.' })).toBeVisible()
    await expect(main.getByText('Submit Your Tribute', { exact: true })).toHaveCount(0)
  }
})
