import { expect, test, type Locator, type Page } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
const news = '/newsroom/ahwatukee-post-64-press-releases-and-blogs/'

test.beforeEach(async ({ page, baseURL }) => {
  test.setTimeout(180_000)
  await page.route('**/*', (route) => {
    const request = route.request()
    return request.method() === 'GET' && new URL(request.url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort()
  })
})

async function visit(page: Page, path: string) {
  expect((await page.goto(mount + path))?.status()).toBe(200)
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('main h1')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    page.viewportSize()!.width
  )
}

// Playwright considers opacity:0 elements visible. Confirm a decoded image
// actually paints, including its ancestors and the active scroll position.
async function visiblePhoto(photo: Locator) {
  await photo.evaluate(async (el) => {
    const center = () =>
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
    // Enter the lazy-load margin before decoding. Measure the final framed
    // image rather than the placeholder while fonts and dimensions settle.
    center()
    await (el as HTMLImageElement).decode()
    await document.fonts.ready
    center()
  })
  await expect
    .poll(() =>
      photo.evaluate((e) => {
        const img = e as HTMLImageElement
        if (!img.complete || !img.naturalWidth) return false
        for (let node: HTMLElement | null = img; node; node = node.parentElement) {
          const style = getComputedStyle(node)
          if (style.visibility !== 'visible' || Number(style.opacity) < 0.95) return false
        }
        const r = img.getBoundingClientRect()
        return (
          r.width > 0 &&
          r.height > 0 &&
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === img
        )
      })
    )
    .toBe(true)
}

for (const width of [390, 1440]) {
  test('eight stories remain readable and keyboard operable at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['/', '/newsroom/']) {
      await visit(page, route)
      if (route === '/') await page.getByRole('button', { name: 'Decline All' }).click()
      if (route === '/newsroom/') {
        const bounds = await page.evaluate(() => ({
          header: document.querySelector('header')!.getBoundingClientRect().bottom,
          title: document.querySelector('main h1')!.getBoundingClientRect().top,
          paragraph: document.querySelector('main .et_pb_text_1 p')!.getBoundingClientRect().bottom,
          calendar: document.querySelector('main .et_pb_button_0')!.getBoundingClientRect().top,
        }))
        expect(bounds.title).toBeGreaterThanOrEqual(bounds.header - 1)
        expect(bounds.calendar).toBeGreaterThan(bounds.paragraph)
      }
      // WordPress home showed the events row three times, the last two left over
      // from November. This site shows the current one once.
      if (route === '/') await expect(page.locator('main .et_pb_post_slider')).toHaveCount(1)
      const slider = page.locator('main .et_pb_post_slider').first()
      const track = slider.locator('.et_pb_slides')
      const slides = track.locator(':scope > .et_pb_slide')
      // Divi's own arrow and dot markup; the position is announced, not shown.
      const status = slider.locator('.post-carousel-status')
      await expect(slider.locator('.et-pb-controllers a')).toHaveCount(8)
      await expect(slides).toHaveCount(8)
      await expect(track.locator('img')).toHaveCount(7)
      await expect(status).toHaveText('1 of 8')
      await track.focus()
      for (let index = 0; index < 8; index++) {
        await expect(status).toHaveText(index + 1 + ' of 8')
        const slide = slides.nth(index)
        await expect
          .poll(() =>
            slide.evaluate((el) =>
              Math.abs(
                el.getBoundingClientRect().left - el.parentElement!.getBoundingClientRect().left
              )
            )
          )
          .toBeLessThan(2)
        const image = slide.locator('img')
        if (await image.count()) await visiblePhoto(image)
        const link = slide.locator('.et_pb_slide_title a')
        await expect(link).toHaveAttribute('href', /^\/[^/]/)
        await link.click({ trial: true })
        await expect(slide).not.toContainText(
          /HighlightsApril|MayorSenator|2026All|LocationAmerican|2026What|DayEvery/
        )
        await track.press('ArrowRight')
      }
      await expect(status).toHaveText('1 of 8')
      await track.press('End')
      await expect(status).toHaveText('8 of 8')
      await track.press('Home')
      await expect(status).toHaveText('1 of 8')
      await slider.getByRole('button', { name: 'Previous story' }).click()
      await expect(status).toHaveText('8 of 8')
      await slider.getByRole('button', { name: 'Next story' }).click()
      await expect(status).toHaveText('1 of 8')
    }
  })

  test(
    'videos scale to their column and have working direct alternatives at ' + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const [path, id] of [
        ['/support-veterans/', 'QrXEZae_DS4'],
        ['/project/capitol-hill-actions/', 'OSo3QT8mDDM'],
        ['/who-we-are/our-partnerships/', 'TEl8ixPWgRM'],
        ['/how-we-can-help/national-resources/national-american-legion-advocacy/', 'Z8o6mEVIvpk'],
      ]) {
        await visit(page, path)
        const frame = page.locator('main iframe.post-video')
        await expect(frame).toHaveAttribute(
          'src',
          'https://www.youtube-nocookie.com/embed/' + id + '?feature=oembed'
        )
        await expect(frame).toHaveAttribute('loading', 'lazy')
        const title = await frame.getAttribute('title')
        expect(title).toBeTruthy()
        expect(title).not.toContain('&apos;')
        await expect(page.locator('main .smush-play-btn')).toHaveCount(0)
        const watch = page.locator('main .post-video-link a')
        await expect(watch).toHaveAttribute('href', 'https://www.youtube.com/watch?v=' + id)
        await expect(watch).toHaveAccessibleName(/watch .+ on youtube/i)
        await watch.click({ trial: true })
        const box = await frame.boundingBox()
        expect(box!.width).toBeLessThanOrEqual(width)
        expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1)
      }
    }
  )
}

test('the original meeting and community galleries and Memorial Day slider work in articles and archives', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const [path, copy, count] of [
    ['/first-meeting-back-for-the-year-2024-2025/', 2, 23],
    ['/community-engagement-brandon-riggs/', 3, 10],
    ['/memorial-day-2023/', 6, 4],
  ] as const) {
    let source: string[] = []
    for (const route of [path, news + 'page/' + copy + '/']) {
      await visit(page, route)
      const track = page.locator('main .post-gallery-items,main .et_pb_slides')
      const status = page.locator('main :is(.post-controls [aria-live], .post-carousel-status)')
      await expect(status).toHaveText('1 of ' + count)
      const photos = track.locator('img')
      await expect(photos).toHaveCount(count)
      const urls = await photos.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('src')!)
      )
      if (route === path) source = urls
      else expect(urls).toEqual(source)
      await track.press('End')
      await expect(status).toHaveText(count + ' of ' + count)
      await visiblePhoto(photos.last())
      await track.press('Home')
      await expect(status).toHaveText('1 of ' + count)
    }
  }
})

test('archive headlines, photo labels and Poppy actions are readable on phones', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const third = news + 'page/3/'
  for (const path of ['/american-legion-medallion-program-2024/', third]) {
    await visit(page, path)
    const title = page.getByRole('heading', { name: 'Empowering Future Leaders', exact: true })
    await expect(title).toHaveCSS('color', 'rgb(0, 19, 53)')
    const lines = await title.evaluate((node) => {
      const text = document.createRange()
      text.selectNodeContents(node)
      return text.getClientRects().length
    })
    expect(lines).toBeGreaterThan(0)
    expect(lines).toBeLessThanOrEqual(3)
  }
  for (const label of [
    'Community Engagement',
    'Veteran Support',
    'Inclusive Leadership',
    'Future Initiatives',
    'American Legion Post 64 Events',
    'Join Our Community Efforts',
  ]) {
    await expect(page.getByText(label, { exact: true }).first()).toHaveCSS(
      'color',
      'rgb(255, 255, 255)'
    )
  }
  for (const path of ['/national-poppy-day/', '/event/national-poppy-day/', news + 'page/2/']) {
    await visit(page, path)
    const action = page.getByRole('link', {
      name: 'Donate to Poppies!',
    })
    await expect(action).toHaveCSS('background-color', 'rgb(0, 40, 104)')
    await expect(action).toHaveCSS('color', 'rgb(255, 255, 255)')
    await expect(action).toHaveAttribute('href', mount + '/who-we-are/contact-us/')
  }
  await visit(page, '/what-we-do/legislative-priorities/')
  // WordPress draws "^" as a small square and "9" as a double chevron beside these captions.
  for (const [icon, count] of [
    ['square', 14],
    ['angle-double-right', 7],
  ] as const) {
    const marks = page.locator(`main .et_pb_blurb .et-pb-icon[data-post-icon="${icon}"]`)
    await expect(marks).toHaveCount(count)
    for (const mark of await marks.all()) {
      await expect(mark).toHaveAttribute('aria-hidden', 'true')
      await expect(mark).toHaveText('')
      await mark.scrollIntoViewIfNeeded()
      await expect(mark).toBeVisible()
      const caption = mark.locator('xpath=ancestor::div[contains(@class, "et_pb_blurb_content")]')
      const [markBox, titleBox] = await Promise.all([
        mark.boundingBox(),
        caption.locator('.et_pb_module_header').boundingBox(),
      ])
      expect(markBox!.x + markBox!.width).toBeLessThanOrEqual(titleBox!.x)
    }
  }
})

test('narrow pages retain the service email, memorial photo and archived contact actions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await visit(page, '/membership/')
  await page.getByRole('button', { name: 'Decline All' }).click()
  const email = page.locator('main .et_pb_text_11 a[href^="mailto:"]')
  await expect(email).toHaveAttribute('href', 'mailto:admin@americanlegionpost64.org')
  await expect(email).toHaveCSS('letter-spacing', 'normal')
  await expect(email).toHaveCSS('text-shadow', 'none')
  expect(
    await email.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  ).toBeGreaterThanOrEqual(16)
  const photos = [
    ['/membership/', 'Be the One'],
    [
      '/support-veterans/peter-h-meier/',
      'One member holds a cake while another holds a microphone for him.',
    ],
    ['/peter-h-meier/', 'One member holds a cake while another holds a microphone for him.'],
  ] as const
  for (const [route, label] of photos) {
    await visit(page, route)
    const photo = page.locator('main .post-padded-image img')
    await expect(photo).toHaveAttribute('alt', label)
    const size = await photo.evaluate(async (el) => {
      const img = el as HTMLImageElement
      img.scrollIntoView({ block: 'center', behavior: 'instant' })
      await img.decode()
      const r = img.getBoundingClientRect()
      return { width: r.width, height: r.height }
    })
    expect(size.width).toBeGreaterThan(140)
    expect(size.height).toBeGreaterThan(28)
  }
  // WordPress's own button labels; their WordPress links are empty, so each
  // asks the Post through the contact page.
  for (const [route, name] of [
    ['/annoucment-of-candidates-for-the-2024-2025-year/', 'Apply Now'],
    [news + 'page/3/', 'Apply Now'],
    ['/purchase-tickets-for-auxiliary-merry-christmas-concert/', 'Buy Tickets Now'],
    [news + 'page/5/', 'Buy Tickets Now'],
  ] as const) {
    await visit(page, route)
    const link = page.getByRole('main').getByRole('link', { name, exact: true })
    await expect(link).toHaveAttribute('href', mount + '/who-we-are/contact-us/')
    await link.click({ trial: true })
    const rect = await link.boundingBox()
    expect(rect!.width).toBeGreaterThanOrEqual(24)
    expect(rect!.height).toBeGreaterThanOrEqual(20)
  }
})

test('the two newspaper scans stay in frame and clear of the keyboard summary', async ({
  page,
}) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of ['/afn-article-second-female-commander/', news + 'page/3/']) {
      await visit(page, route)
      if (width === 1440 && !route.startsWith(news)) {
        await page.getByRole('button', { name: 'Decline All' }).click()
      }

      const article = page.locator('main #post-987520806')
      const labels = article.locator('.et_pb_module_header span').filter({
        hasText: /^(Community Engagement|Veteran Support|Inclusive Leadership|Future Initiatives)$/,
      })
      await expect(labels).toHaveCount(4)
      const gaps = await labels.evaluateAll((nodes) => {
        const boxes = nodes.map((node) => node.getBoundingClientRect())
        return boxes
          .slice(1)
          .map((box, i) => Math.max(box.top - boxes[i].bottom, box.left - boxes[i].right))
      })
      expect(Math.min(...gaps)).toBeGreaterThanOrEqual(8)

      const scans = article.locator(
        'img[alt^="Ahwatukee Foothills News front page"], img[alt^="Article continuation with the officers"]'
      )
      await expect(scans).toHaveCount(2)
      for (const photo of await scans.all()) {
        await visiblePhoto(photo)
        const rect = await photo.boundingBox()
        expect(rect!.x).toBeGreaterThanOrEqual(0)
        expect(rect!.x + rect!.width).toBeLessThanOrEqual(width)
        expect(rect!.width).toBeGreaterThan(150)
      }
      const alternatives = article.locator('.et_pb_image + details.post-transcript')
      await expect(alternatives).toHaveCount(2)
      const details = alternatives.first()
      const summary = details.locator('summary')
      await expect(summary).toContainText('Legion Post 64 picks second female commander')
      await summary.focus()
      for (const open of [false, true]) {
        await expect(details).toHaveJSProperty('open', open)
        await expect(summary).toBeFocused()
        const clear = await details.evaluate((el) => {
          el.scrollIntoView({ block: 'center', behavior: 'instant' })
          const link = el.querySelector('summary')!
          const r = link.getBoundingClientRect()
          const box = el.getBoundingClientRect()
          const above = el.previousElementSibling!.querySelector('img')!.getBoundingClientRect()
          const below = el.nextElementSibling!.querySelector('img')!.getBoundingClientRect()
          return (
            above.bottom <= box.top &&
            box.bottom <= below.top &&
            [0.1, 0.5, 0.9].every((position) =>
              link.contains(
                document.elementFromPoint(r.left + position * r.width, r.top + r.height / 2)
              )
            )
          )
        })
        expect(clear).toBe(true)
        await page.keyboard.press('Enter')
      }
      await expect(details).toHaveJSProperty('open', false)
      await page.keyboard.press('Tab')
      const continuation = alternatives.last()
      const second = continuation.locator('summary')
      await expect(second).toHaveText('Summary · Post 64 election coverage continued')
      await expect(second).toBeFocused()
      await page.keyboard.press('Space')
      await expect(continuation).toHaveJSProperty('open', true)
      await expect(continuation.locator('p')).toContainText('On page 16, Notaro')
      await second.click({ trial: true })
      await page.keyboard.press('Enter')
      await expect(continuation).toHaveJSProperty('open', false)
    }
  }
})

test('keyboard access to repeated clippings, archived copies and current dates', async ({
  page,
}) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const [route, label, body, count] of [
      ['/topics/2023/', 'through Buddy Checks', 'November 20, 2023', 2],
      [news + 'page/5/', 'through Buddy Checks', 'Historical contact details omitted', 2],
      ['/project_category/programs/', 'Adopt-A-Street effort', 'Steve Smull', 1],
      ['/what-we-do/legislative-priorities/', 'Vet-Togethers flyer, 2025', '3:30 to 7 p.m.', 1],
    ] as const) {
      await visit(page, route)
      const toggles = page
        .locator('main details.post-transcript summary')
        .filter({ hasText: label })
      await expect(toggles).toHaveCount(count)
      for (const toggle of await toggles.all()) {
        const section = toggle.locator('..')
        await expect(section).toHaveJSProperty('open', false)
        await toggle.focus()
        await expect(toggle).toBeFocused()
        await page.keyboard.press('Enter')
        await expect(section).toHaveJSProperty('open', true)
        await expect(section.locator('p').filter({ hasText: body }).first()).toBeVisible()
        await page.keyboard.press('Space')
        await expect(section).toHaveJSProperty('open', false)
      }
    }
  }
})

test('the home pillars, photo strips and numbered policy clauses stay accessible', async ({
  page,
}) => {
  const financial = '/how-we-can-help/post-resources/post-64s-list-of-financial-resources/'
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await visit(page, '/')
    if (width === 390) await page.getByRole('button', { name: 'Decline All' }).click()
    const titles = page
      .locator('main .et_pb_blurb :is(h2,h3,h4)')
      .filter({ hasText: /Veterans Affairs|National Security|Americanism|Youth & Children/ })
    await expect(titles).toHaveCount(4)
    await expect(titles.nth(1)).toHaveText('National Security')
    for (const title of await titles.all()) await expect(title).toBeVisible()

    for (const [path, count] of [
      [financial, 7],
      ['/project/quaterly-phoenix-street-cleaning/', 5],
      ['/project_category/programs/', 5],
    ] as const) {
      await visit(page, path)
      const links = page.locator('main .post-photo-strip a')
      await expect(links).toHaveCount(count)
      const first = links.first()
      await first.focus()
      for (const [i, link] of (await links.all()).entries()) {
        if (i > 0) await page.keyboard.press('Tab')
        await expect(link).toBeFocused()
        const image = link.locator('img')
        await expect(image).toHaveAttribute('alt', /\S/)
        await expect(link).toHaveAttribute('href', (await image.getAttribute('src'))!)
        await visiblePhoto(image)
      }
    }
    await visit(page, '/home/privacy-policy/terms-conditions/')
    const lists = page.locator('main ol')
    await expect(lists).toHaveCount(3)
    for (const [i, total] of [18, 4, 6].entries()) {
      const items = lists.nth(i).locator('> li')
      await expect(items).toHaveCount(total)
      await expect(items.first()).toHaveCSS('list-style-type', 'decimal')
      await expect(items.last()).toHaveCSS('display', 'list-item')
    }
  }
})
