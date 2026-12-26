import { expect, test } from '@playwright/test'
import { archives } from '../src/lib/post-64-archives'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

test('each author, tag, category and project listing exports the full entries', async ({
  request,
}) => {
  test.setTimeout(180_000)
  let count = 0
  for (const { path, members } of archives) {
    const response = await request.get(mount + path, { maxRedirects: 0 })
    expect(response.status(), path).toBe(200)
    const body = await response.text()
    await response.dispose()
    expect(body.match(/id="sidebar"/g), path).toHaveLength(1)
    expect(body.match(/class="entry-content"/g), path).toHaveLength(members.length)
    expect(body.match(/class="post-meta"/g), path).toHaveLength(members.length)
    for (const member of members) {
      expect(body, path).toContain('href="' + mount + member + '"')
      count++
    }
  }
  expect(count).toBe(262)
})

for (const width of [390, 1440]) {
  test(
    'the public archives retain bodies, sidebar, galleries and biography links at ' + width,
    async ({ page, baseURL }) => {
      test.setTimeout(120_000)
      await page.setViewportSize({ width, height: 900 })
      await page.route('**/*', (route) =>
        route.request().method() === 'GET' &&
        new URL(route.request().url()).origin === new URL(baseURL!).origin
          ? route.continue()
          : route.abort()
      )

      await page.goto(mount + '/author/america1/')
      await page.getByRole('button', { name: 'Decline All' }).click()
      const first = page.locator('main #left-area > article').first()
      const sidebar = page.locator('main #sidebar')
      await expect(page.locator('main h1')).toHaveCount(1)
      await expect(sidebar.locator('nav a')).toHaveCount(26)
      // Loaded-state values (theme customizer applied), measured on WordPress.
      await expect(first.locator('h2.entry-title')).toHaveCSS(
        'font-size',
        width === 1440 ? '29.4667px' : '16px'
      )
      await expect(first.locator('p.post-meta')).toHaveCSS(
        'font-size',
        width === 1440 ? '18px' : '14px'
      )
      await expect(first).toHaveCSS('margin-bottom', width === 1440 ? '60px' : '42px')
      if (width === 1440) {
        expect((await sidebar.boundingBox())!.x).toBeLessThan((await first.boundingBox())!.x)
      } else {
        expect((await sidebar.boundingBox())!.y).toBeGreaterThan((await first.boundingBox())!.y)
      }
      // Standalone Divi styles must still reach the embedded article inside
      // the archive. These white labels disappear if their backgrounds are lost.
      // The article's own actions, not the copy of the site footer WordPress
      // prints at the end of each post body.
      const actions = first.locator(
        '.entry-content .et_pb_section:not(:has-text("If you are a veteran in need")) a.et_pb_button'
      )
      await expect(actions).toHaveCount(2)
      for (const link of await actions.all()) {
        await expect(link).toHaveCSS('background-color', 'rgb(177, 4, 14)')
        await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)')
      }
      const mixer = page.locator('#post-987545825 .entry-content')
      const headline = mixer.getByRole('heading', { name: /All you need to do is show up/i })
      await expect(headline).toBeVisible()
      await headline.click({ trial: true })
      await expect(mixer.locator('img').first()).toBeVisible()

      await page.getByRole('link', { name: /Older Entries/ }).click()
      await expect(page).toHaveURL(mount + '/author/america1/page/2/')
      const heading = page.getByRole('heading', {
        name: 'Get Involved with the School Medallion Program',
      })
      await expect(heading).toBeVisible()
      await expect(heading).toHaveCSS('color', 'rgb(255, 255, 255)')
      const photos = page.locator('#post-987523251 .post-gallery')
      await expect(photos.locator('.post-controls')).toHaveCount(1)
      const track = photos.locator('.post-gallery-items')
      await track.press('End')
      await expect(photos.getByText('23 of 23')).toBeVisible()

      await page.goto(mount + '/project_category/chain_of_command/')
      const titleSize = await first
        .locator('h2.entry-title')
        .evaluate((node) => parseFloat(getComputedStyle(node).fontSize))
      expect(titleSize).toBeCloseTo(width === 1440 ? 29.467 : 16, 2)
      await expect(first.locator('p.post-meta')).toHaveCSS(
        'font-size',
        width === 1440 ? '18px' : '14px'
      )
      await expect(first).toHaveCSS('margin-bottom', width === 1440 ? '60px' : '42px')
      const details = page.locator('main [id$="-officer-details"]')
      await expect(details).toHaveCount(8)
      const adjutant = page.locator('#post-987531211')
      const link = adjutant.getByRole('link', { name: 'Learn more about the Adjutant' })
      await expect(link).toHaveAttribute('href', '#post-987531211-officer-details')
      await link.press('Enter')
      await expect(adjutant.locator('#post-987531211-officer-details')).toBeFocused()
      await expect(page.locator('main form, main input[type="password"]')).toHaveCount(0)
    }
  )
}

test('long actions wrap between words in original and republished stories', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(150_000)
  await page.route('**/*', (route) =>
    route.request().method() === 'GET' &&
    new URL(route.request().url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort()
  )
  await page.setViewportSize({ width: 320, height: 760 })
  const list = '/newsroom/ahwatukee-post-64-press-releases-and-blogs/page/'
  for (const [route, id, label] of [
    ['/elections-2024/', '987520324', 'Get Involved'],
    [list + '3/', '987520324', 'Get Involved'],
    ['/topics/2024/', '987520324', 'Get Involved'],
    ['/memorial-day-2023/', '987520727', 'Interested in collaboration?'],
    [list + '6/', '987520727', 'Interested in collaboration?'],
    ['/author/america1/page/6/', '987520727', 'Interested in collaboration?'],
    [
      '/how-we-can-help/helping-you-access-va-healthcare/',
      '987525340',
      'All VA Healthcare Options/Resources',
    ],
  ]) {
    await page.goto(mount + route)
    await page.evaluate(() => document.fonts.ready)
    const link = page
      .locator('#post-' + id + ' a')
      .filter({ hasText: label })
      .first()
    await expect(link).toBeVisible()
    const fragments = await link.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      const range = document.createRange()
      const broken: string[] = []
      let node
      while ((node = walker.nextNode())) {
        for (const word of (node.nodeValue || '').matchAll(/[a-z]+/gi)) {
          range.setStart(node, word.index!)
          range.setEnd(node, word.index! + word[0].length)
          if (range.getClientRects().length > 1) broken.push(word[0])
        }
      }
      return broken
    })
    expect(fragments, route).toEqual([])
  }
})

for (const path of ['/topics/2026/', '/tag/2025-honor-flight/']) {
  test(
    'Tab reaches Select Category and stays visible as photos load on ' + path,
    async ({ page, baseURL }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      let release!: () => void
      const pending = new Promise<void>((resolve) => {
        release = resolve
      })
      let delayed = 0
      await page.route('**/*', async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        if (request.method() !== 'GET' || url.origin !== new URL(baseURL!).origin)
          return route.abort()
        if (
          request.resourceType() === 'image' &&
          url.pathname.startsWith(mount + '/post-64/media/')
        ) {
          delayed++
          await pending
        }
        await route.continue()
      })
      const chooser = page.locator('#sidebar summary')
      const position = () =>
        chooser.evaluate((element) => {
          const box = element.getBoundingClientRect()
          const center = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
          return {
            y: box.y,
            clear: element.contains(center) && box.y >= 0 && box.bottom <= innerHeight,
          }
        })
      let top: number
      try {
        await page.goto(mount + path, { waitUntil: 'domcontentloaded' })
        await page.getByRole('button', { name: 'Decline All' }).click()
        await page.evaluate(() => document.fonts.ready)
        await expect(chooser).toHaveText(
          path === '/topics/2026/' ? 'Select Category — 2026 (3)' : 'Select Category'
        )
        await chooser.evaluate((target) => {
          const stops = Array.from(
            document.querySelectorAll<HTMLElement>('a[href],button,summary,[tabindex]')
          ).filter(
            (el) => el.tabIndex >= 0 && el.getClientRects().length && !el.matches(':disabled')
          )
          const before = stops[stops.indexOf(target as HTMLElement) - 1]
          before.focus({ preventScroll: true })
        })
        await page.keyboard.press('Tab')
        await expect(chooser).toBeFocused()
        await expect.poll(() => delayed).toBeGreaterThan(0)
        await expect.poll(async () => (await position()).clear).toBe(true)
        top = (await position()).y
      } finally {
        release()
      }
      await page.locator('#left-area > article img').evaluateAll(async (elements) => {
        await Promise.all(
          elements.map((el) => {
            const image = el as HTMLImageElement
            image.loading = 'eager'
            return image.decode()
          })
        )
        await new Promise<void>((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))
        )
      })
      await expect(chooser).toBeFocused()
      const after = await position()
      expect(after.clear).toBe(true)
      expect(Math.abs(after.y - top)).toBeLessThan(2)
      await chooser.press('Enter')
      await expect(page.locator('#sidebar nav a').first()).toBeVisible()
    }
  )
}

test('the category chooser identifies pages, subtopics and their parent paths', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(180_000)
  await page.route('**/*', (route) =>
    route.request().method() === 'GET' &&
    new URL(route.request().url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort()
  )
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const [topic, label] of [
      ['2024/page/2/', '2024 (13)'],
      ['executive-committee-meeting/', 'Executive Committee Meeting (2)'],
      ['community-events/honor-flights/', 'Honor Flights (1)'],
    ]) {
      const path = mount + '/topics/' + topic
      await page.goto(path)
      const summary = page.locator('#sidebar summary')
      await expect(summary).toHaveText('Select Category — ' + label)
      await summary.press('Enter')
      const current = page.locator('#sidebar [aria-current]')
      await expect(current).toHaveText(label)
      await expect(current).toHaveAttribute(
        'aria-current',
        topic.includes('page/') ? 'true' : 'page'
      )
      await expect(current).toHaveAttribute('href', path.replace(/\/page\/2\/$/, '/'))
      await current.click({ trial: true })
      expect(await summary.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    }
  }
})

test("archives take WordPress's archive styles, and a post's own page keeps its own", async ({
  page,
  baseURL,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.route('**/*', (route) =>
    route.request().method() === 'GET' &&
    new URL(route.request().url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort()
  )
  const style = (scope: string) =>
    page
      .locator(scope)
      .locator('.et_pb_text_5 .et_pb_text_inner > div', { hasText: 'All flags collected' })
      .evaluate((el) => {
        const css = getComputedStyle(el)
        return [css.fontSize, css.fontFamily.split(',')[0].replaceAll('"', ''), css.fontWeight]
      })

  // Measured on WordPress at 1440 px, 16 Dec 2026: the flag-retirement note shows at
  // 23px Nanum Myeongjo 500 on tag archives that list its post, alone (2026) or with
  // others (ahwatukee-post-64, where Divi numbers its modules on from the posts
  // before it), and at 18px Default 400 on its own page.
  for (const path of ['/tag/2026/', '/tag/ahwatukee-post-64/']) {
    await page.goto(mount + path)
    expect(await style('#post-987545235'), path).toEqual(['23px', 'Nanum Myeongjo', '500'])
  }
  await page.goto(mount + '/american-flag-retirement-boxes/')
  expect(await style('#main-content')).toEqual(['18px', 'Default', '400'])

  // Each archive page has its own module design: the memorial heading is 19px where
  // Divi numbers its post after others (author/america1) and 48px where it is listed
  // first (tag/heart), as on its own page. Same capture.
  const size = (text: string, tag = 'span') =>
    page
      .locator('article.post-index-entry ' + tag, { hasText: text })
      .first()
      .evaluate((el) => getComputedStyle(el).fontSize)
  const memorial = 'In Loving Memory of Past Post Commander Peter H'
  await page.goto(mount + '/author/america1/')
  expect(await size(memorial)).toBe('19px')
  expect(await size('Veterans Legislative Outlook for 2026', 'strong')).toBe('32px')
  await page.goto(mount + '/tag/heart/')
  expect(await size(memorial)).toBe('48px')
})
