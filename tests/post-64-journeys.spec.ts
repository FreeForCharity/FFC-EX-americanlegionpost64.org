import { expect, test } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const archive = '/newsroom/ahwatukee-post-64-press-releases-and-blogs/'
const newsletters = '/newsroom/post-64s-monthly-newsletter/'

test.use({ hasTouch: true, timezoneId: 'America/Phoenix', serviceWorkers: 'block' })
test.beforeEach(async ({ page, baseURL }) => {
  test.setTimeout(150_000)
  await page.route('**/*', (r) => {
    const req = r.request()
    return req.method() === 'GET' && new URL(req.url()).origin === new URL(baseURL!).origin
      ? r.continue()
      : r.abort()
  })
})

test('the exported homepage title satisfies the Post 64 deployment check', async ({ request }) => {
  const response = await request.get(mount + '/', { maxRedirects: 0 })
  expect(response.status()).toBe(200)
  const html = await response.text()
  await response.dispose()
  // WordPress's own home title. FFC's post-deploy smoke requires the repo's
  // SMOKE_EXPECTED_TITLE ("American Legion Post 64") and forbids the template title.
  expect(html).toContain(
    '<title>American Legion Post 64 Ahwatukee, Veterans Helping Veterans.</title>'
  )
  expect(html).toMatch(/<title>[^<]*American Legion Post 64[^<]*<\/title>/)
  expect(html).not.toContain('Reduce Costs, Increase Impact')
})

test('WordPress short links keep the mount, unrelated query parameters and fragment', async ({
  page,
}) => {
  for (const [key, destination] of [
    ['p=987520687', '/national-poppy-day/'],
    ['page_id=987525326', '/who-we-are/our-organization/'],
    ['post_type=project&p=987531644', '/project/post-64-calendar/'],
    ['category_name=2023', '/topics/2023/'],
    // WordPress's page number for a category selects the matching archive page.
    ['category_name=2023&paged=1', '/topics/2023/'],
    ['category_name=2023&paged=2', '/topics/2023/page/2/'],
    ['category_name=2023&paged=3', '/topics/2023/'],
    ['category_name=2023&paged=two', '/topics/2023/'],
  ]) {
    await page.goto(mount + '/?ref=archive&' + key + '&ref=post#main')
    await expect(page).toHaveURL(mount + destination + '?ref=archive&ref=post#main')
    await expect(page.locator('main h1')).toBeVisible()
    if (destination.startsWith('/topics/2023/'))
      await expect(page.locator('main #left-area > article')).toHaveCount(
        destination.endsWith('/page/2/') ? 6 : 8
      )
  }
  await page.goto(
    mount + '/page/2/?post_type=tribe_events&eventDisplay=day&tribe_events_cat=all-events&paged=2'
  )
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://americanlegionpost64.org/'
  )
  // Home has WordPress's three news sliders; check the first.
  await expect(
    page.locator('main .et_pb_post_slider').first().locator('.et_pb_slides > .et_pb_slide')
  ).toHaveCount(8)
})

test('in-page menus and archive navigation work without WordPress', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const [path, count] of [
    ['/support-veterans/', 4],
    ['/newsroom/', 3],
    ['/what-we-do/', 5],
    ['/membership/', 4],
    ['/how-we-can-help/', 4],
  ] as const) {
    await page.goto(mount + path)
    const menu = page.locator('main .et_pb_column--with-menu .post-section-menu')
    await expect(menu).toHaveAccessibleName(path === '/membership/' ? 'Membership' : /\S/)
    const links = menu.locator('a')
    await expect(links).toHaveCount(count)
    for (const a of await links.all()) {
      expect((await a.getAttribute('href'))?.startsWith(mount + '/')).toBe(true)
      await a.click({ trial: true })
    }
  }
  for (const [path, count] of [
    ['page/3/', 1],
    ['page/4/', 1],
    ['', 6],
  ] as const) {
    await page.goto(mount + archive + path)
    await expect(page.locator('main span.comments-number')).toHaveCount(count)
    await expect(page.locator('main a').filter({ hasText: /^\d+ comments?$/ })).toHaveCount(0)
  }
  // Archive footers drop their menu links on WordPress.
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'Member Directory' })
  ).toHaveCount(0)
  const sidebar = page.locator('main #sidebar')
  const first = page.locator('main article').first()
  await expect(sidebar).toBeVisible()
  expect((await sidebar.boundingBox())!.x).toBeLessThan((await first.boundingBox())!.x)
  await sidebar.locator('summary').press('Enter')
  await expect(sidebar.locator('nav a')).toHaveCount(26)
  await sidebar.locator('a[href="' + mount + '/topics/2023/"]').press('Enter')
  await expect(page).toHaveURL(mount + '/topics/2023/')
  await expect(page.locator('main article')).toHaveCount(8)
  await page.getByRole('link', { name: /Older Entries/ }).click()
  await expect(page).toHaveURL(mount + '/topics/2023/page/2/')
  await expect(page.locator('main article')).toHaveCount(6)
  await expect(page.locator('main article time')).toHaveCount(6)
  await expect(sidebar).toBeVisible()
  await expect(first).toBeVisible()
  expect((await sidebar.boundingBox())!.x).toBeLessThan((await first.boundingBox())!.x)
  const story = page.locator('main #left-area > article > .entry-featured-image-url').first()
  await expect(story).toHaveAttribute('href', mount + '/arc-open-house/')
  await story.locator('h2').click()
  await expect(page).toHaveURL(mount + '/arc-open-house/')
  await expect(first.getByRole('heading', { name: 'ARC Open House', level: 1 })).toBeVisible()
  await expect(sidebar).toBeVisible()
  expect((await sidebar.boundingBox())!.x).toBeGreaterThan((await first.boundingBox())!.x)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect
    .poll(async () => (await sidebar.boundingBox())!.y)
    .toBeGreaterThan((await first.boundingBox())!.y)
})

test('the full site footer keeps the WordPress Member Directory link', async ({ page }) => {
  await page.goto(mount + '/who-we-are/our-mission/')
  await expect(
    page.getByRole('contentinfo').getByRole('link', { name: 'Member Directory' })
  ).toHaveAttribute('href', mount + '/who-we-are/our-leadership/')
})

test('the footer Terms & Conditions label opens the Post Terms page, not Privacy', async ({
  page,
}) => {
  await page.goto(mount + '/who-we-are/our-mission/')
  const footer = page.getByRole('contentinfo')
  await expect(
    footer.getByRole('link', { name: 'Terms & Conditions', exact: true })
  ).toHaveAttribute('href', mount + '/home/privacy-policy/terms-conditions/')
  await expect(footer.getByRole('link', { name: 'Privacy Policy', exact: true })).toHaveAttribute(
    'href',
    mount + '/home/privacy-policy/'
  )
})

test('the nine officer cards on each profile lead to that officer or the current biography', async ({
  page,
}) => {
  const officers = [
    ['post_commander', 'Commander'],
    ['adjutant', 'Adjutant'],
    ['1st-vice-commander', '1st Vice Commander'],
    ['2nd-vice-commander', '2nd Vice Commander'],
    ['treasurer', 'Treasurer'],
    ['veteran-service-officer', 'Veteran Service Officer (VSO)'],
    ['chaplain', 'Chaplain'],
    ['sgt-arms', 'SGT @ Arms'],
    ['public-affairs-officer', 'Public Affairs Officer & Webmaster'],
  ]
  for (const [current] of officers) {
    await page.goto(mount + '/project/' + current + '/')
    const cards = page.locator('main .et_pb_promo')
    const results = await cards.evaluateAll((nodes) =>
      nodes.map((node) => {
        const button = node.querySelector('a.et_pb_promo_button')!
        return [
          node.querySelector('h2')!.textContent?.trim(),
          button.getAttribute('href'),
          getComputedStyle(button).color,
        ]
      })
    )
    expect(results).toEqual(
      officers.map(([slug, title]) => [
        title,
        slug === current ? '#officer-details' : mount + '/project/' + slug + '/',
        // WordPress draws these as outlined navy "Learn More" buttons.
        'rgb(27, 61, 109)',
      ])
    )
    const self = cards.locator('a[aria-current="page"]')
    await self.press('Enter')
    await expect(page.locator('#officer-details')).toBeFocused()
  }
})

for (const width of [390, 1366]) {
  test('contact, signup, past issues and member access at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(mount + '/contact/')
    const main = page.locator('main')
    const href = await main
      .locator('a[href^="mailto:"][href*="?subject="]')
      .first()
      .getAttribute('href')
    expect(href).not.toMatch(/\s|%25(?:0D|0A|20)/)
    const message = new URL(href!)
    expect(message.pathname).toBe('ahwatukeeamericanlegion@gmail.com')
    expect(message.searchParams.get('body')).toContain(
      'Hello Post 64,\r\n\r\n[Your message here]\r\n'
    )
    await page.goto(mount + '/who-we-are/contact-us/')
    // The Post's Zeffy contact link and the Post's published email.
    await expect(
      main.locator(
        '[data-zeffy-form="contact"] a[href="https://www.zeffy.com/en-US/organizations/american-legion-23"]'
      )
    ).toHaveCount(1)
    const email = main.locator('h3 a[href="mailto:Admin@AmericanLegionPost64.org"]')
    await expect(email).toBeVisible()
    await email.tap({ trial: true })
    // FFC's /newsletter/ page (FFC #18) keeps its email draft. The WordPress newsletter
    // page has no sign-up link on WordPress, so it gets none here either.
    await page.goto(mount + '/newsletter/')
    const draft = main.locator('a[href^="mailto:"][href*="Newsletter%20Sign-Up"]').first()
    await draft.tap({ trial: true })
    expect(new URL((await draft.getAttribute('href'))!).searchParams.get('body')).toContain(
      'monthly newsletter'
    )
    for (const url of ['/newsletter/', newsletters]) {
      await page.goto(mount + url)
      // No newsletter form on these pages.
      await expect(main.locator('form')).toHaveCount(0)
    }
    await expect(main.locator('a[href*="Newsletter%20Sign-Up"]')).toHaveCount(0)
  })
}

test('the static footer and published events hydrate across the Arizona year boundary', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (msg) => {
    if (/#418|hydration failed|did not match/i.test(msg.text())) errors.push(msg.text())
  })
  const notice = page.getByRole('button', { name: 'Customize' })
  for (const when of ['2026-12-31T23:59:50-07:00', '2027-01-01T00:00:10-07:00']) {
    await page.clock.setFixedTime(new Date(when))
    for (const route of ['/newsletter/', '/calendar/', '/project/post-64-calendar/']) {
      await page.goto(mount + route)
      await expect(notice).toBeVisible()
      await expect(page.locator('footer small')).toContainText(/© Copyright \d{4}/)
      if (route !== '/newsletter/') {
        await expect(page.locator('main time').first()).toHaveAttribute('datetime', /^2027-/)
        await expect(page.locator('main a[href$="calendar.ics"]').first()).toBeVisible()
      }
    }
  }
  await page.clock.setFixedTime(new Date('2028-01-01T00:00:00-07:00'))
  await page.goto(mount + '/calendar/')
  await expect(page.getByText(/No later dates are in this list/)).toBeVisible()
  await expect(page.locator('main time')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('resource cards, archive buttons and national program returns match their labels', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const post = '/how-we-can-help/post-resources/'
  const national = '/how-we-can-help/national-resources/'
  const main = page.getByRole('main')
  await page.goto(mount + post)
  await page.evaluate(() => document.fonts.ready)
  // A pasted content-visibility placeholder used to move the next card
  // off-screen by more than 600px on the first scroll.
  const transition = main.getByRole('link', { name: 'Transition Resources:', exact: true })
  const positions = await transition.evaluate(async (el) => {
    const y = () => el.getBoundingClientRect().top + window.scrollY
    const before = y()
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    )
    const rect = el.getBoundingClientRect()
    return {
      delta: Math.abs(y() - before),
      reachable: el.contains(
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
      ),
    }
  })
  expect(positions.delta).toBeLessThan(2)
  expect(positions.reachable).toBe(true)
  await expect(
    main.getByRole('link', { name: 'Post 64 Financial Assistance Resource List' }).first()
  ).toHaveAttribute('href', mount + national + 'national-emergency-fund/')
  await expect(
    main.getByRole('link', { name: 'Additional Post Resources', exact: true })
  ).toHaveAttribute('href', mount + national + 'national-emergency-fund/')
  // WordPress points both labels at the National Emergency Fund page.
  for (const label of ['Mentorships/Hiring Opportunities:', 'Transition Resources:']) {
    await expect(main.getByRole('link', { name: label, exact: true })).toHaveAttribute(
      'href',
      mount + national + 'national-emergency-fund/'
    )
  }
  // The return buttons keep their WordPress destinations.
  for (const [slug, back] of [
    [
      'national-american-legion-advocacy',
      '/how-we-can-help/post-resources/post-64s-list-of-financial-resources/',
    ],
    ['national-temporary-financial-assistance', '/how-we-can-help/'],
    ['national-emergency-fund', '/how-we-can-help/'],
  ]) {
    await page.goto(mount + national + slug + '/')
    await expect(
      main.getByRole('link', { name: /Return to American Legion Headquarters' Resources/i })
    ).toHaveAttribute('href', mount + back)
    if (slug === 'national-american-legion-advocacy') {
      await expect(
        main.getByRole('link', { name: '2025 Legislative Agenda & Point Papers', exact: true })
      ).toHaveAttribute(
        'href',
        'https://www.legion.org/advocacy/legislative/legislative-agenda-point-papers'
      )
    }
  }
  for (const route of [
    '/press-releasee-announcement-of-meeting-time-change1630hrs/',
    archive + 'page/2/',
  ]) {
    await page.goto(mount + route)
    await expect(
      main.getByRole('link', { name: 'All Blog & Press Release', exact: true })
    ).toHaveAttribute('href', mount + archive)
  }
})

for (const width of [390, 1366]) {
  test(
    'hydrated home links load the project index without escaping the mount at ' + width,
    async ({ page, baseURL }) => {
      await page.setViewportSize({ width, height: 900 })
      const escaped: string[] = []
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (url.origin === new URL(baseURL!).origin && !url.pathname.startsWith(mount + '/')) {
          escaped.push(url.pathname)
        }
      })
      const organization = '/who-we-are/our-organization/'
      for (const [route, scope, name] of [
        [organization, 'header', 'American Legion Post 64 — Home'],
        [organization, 'main', 'American Legion Post 64'],
        ['/sitemap/', 'main', 'Home'],
        ['/404/', 'main', 'Back to home'],
      ]) {
        await page.goto(mount + route)
        await expect(page.getByRole('region', { name: 'Cookie consent notice' })).toBeVisible()
        const home = page.locator(scope).getByRole('link', { name, exact: true })
        await expect(home).toHaveAttribute('href', mount + '/')
        const [response] = await Promise.all([
          page.waitForResponse(
            (r) =>
              r.request().isNavigationRequest() && r.url() === new URL(mount + '/', baseURL!).href
          ),
          home.press('Enter'),
        ])
        expect(response.status()).toBe(200)
        await expect(page).toHaveURL(mount + '/')
        await expect(page.locator('main h1')).toHaveText(/American Legion Ahwatukee Post 64/i)
      }
      expect(escaped).toEqual([])
    }
  )
}

test('service links name the Post and keep the full control visible', async ({ page }) => {
  const post = '/who-we-are/contact-us/'
  await page.goto(mount + '/how-we-can-help/helping-you-access-va-healthcare/')
  const links = page
    .locator('main')
    .getByRole('link', { name: 'Current Contact Information', exact: true })
  await expect(links).toHaveCount(7)
  await expect(page.locator('main a[href^="tel:"]')).toHaveCount(14)
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('href', mount + post)
      await link.tap({ trial: true })
      const box = await link.boundingBox()
      expect(box!.x).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width).toBeLessThanOrEqual(width)
    }
  }
  await links.last().press('Enter')
  await expect(page).toHaveURL(mount + post)
  await page.goto(mount + archive + 'page/2/')
  const service = page.locator('main #post-987532789 .post-vso-contact')
  await expect(service).toHaveAttribute('href', mount + post)
  for (const width of [981, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await service.focus()
    await expect(service).toBeFocused()
    const visible = await service.evaluate((link) => {
      link.scrollIntoView({ block: 'center', behavior: 'instant' })
      const box = link.getBoundingClientRect()
      return [0.03, 0.5, 0.97].every((at) =>
        link.contains(
          document.elementFromPoint(box.left + at * box.width, box.top + box.height / 2)
        )
      )
    })
    expect(visible).toBe(true)
  }
})

test('the home meeting notice matches WordPress and legacy pages name their actual destinations', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-16T18:01:00-07:00'))
  await page.goto(mount + '/')
  const main = page.locator('main')
  // The home events row is WordPress's own wording, refreshed before cutover
  // (see the cutover checklist).
  await expect(main).toContainText(
    'Next Monthly Membership Meeting – Wednesday, DECEMBER 16th, 2026'
  )
  for (const [path, label, target] of [
    ['/newsletter/', 'Post 64 newsletter index and past issue requests', newsletters],
    [
      '/leadership/',
      'Chain of command contacts and member resources',
      '/membership/members-resources/',
    ],
  ]) {
    await page.goto(mount + path)
    const link = main.getByRole('link', { name: label, exact: true })
    await expect(link).toHaveAttribute('href', mount + target)
    await link.press('Enter')
    await expect(page).toHaveURL(mount + target)
  }
})

test('newsroom questions and newsletter actions have distinct, readable names', async ({
  page,
}) => {
  await page.goto(mount + '/newsroom/')
  const questions = page.locator('main summary.et_pb_toggle_title')
  await expect(questions).toHaveCount(9)
  for (const question of await questions.all()) {
    const name = (await question.innerText()).trim()
    await expect(question).toHaveAccessibleName(name)
    await expect(question).not.toHaveCSS('display', 'none')
  }
  await page.goto(mount + newsletters)
  // As on WordPress: the section heading and the Post's contact form (now its Zeffy
  // contact link), with no stand-in sign-up address that the WordPress page doesn't show.
  const main = page.locator('main')
  await expect(
    main.getByRole('heading', { name: 'Stay Connected with the Post 64 Monthly Newsletter' })
  ).toBeVisible()
  await expect(
    main.locator(
      '[data-zeffy-form="contact"] a[href="https://www.zeffy.com/en-US/organizations/american-legion-23"]'
    )
  ).toHaveCount(1)
  await expect(main.locator('a[href^="mailto:"][href*="subject="]')).toHaveCount(0)
  await expect(main).not.toContainText('gmail.com')
})

test('expanded VA panels retain readable controls on hover and focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(mount + '/how-we-can-help/benefits-from-the-department-of-veterans-affairs/')
  await page.getByRole('button', { name: 'Decline All' }).click()
  const panels = page.locator('main details.public-panel')
  await expect(panels).toHaveCount(11)
  const controls = panels.locator('a.et_pb_button')
  await expect(controls).toHaveCount(21)
  for (const panel of await panels.all()) {
    const summary = panel.locator('summary')
    await summary.press('Enter')
    await expect(panel).toHaveJSProperty('open', true)
    for (const button of await panel.locator('a.et_pb_button').all()) {
      await page.mouse.move(0, 0)
      await button.focus()
      await expect(button).toBeFocused()
      await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')
      await expect(button).toHaveCSS('background-color', 'rgb(0, 40, 104)')
    }
    await summary.press('Space')
  }
  const disability = controls.filter({ hasText: 'APPLY FOR VA DISABILITY' }).first()
  await disability.locator('xpath=ancestor::details[1]').locator('summary').first().press('Enter')
  await disability.hover()
  await expect(disability).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(disability).toHaveCSS('background-color', 'rgb(191, 10, 48)')
})
