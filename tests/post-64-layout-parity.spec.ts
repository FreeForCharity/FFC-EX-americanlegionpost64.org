import { expect, test } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

test.use({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })
test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', (r) => {
    const req = r.request()
    return req.method() === 'GET' && new URL(req.url()).origin === new URL(baseURL!).origin
      ? r.continue()
      : r.abort()
  })
})

test('the homepage title matches the desktop offset and clears the phone header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1536, height: 639 })
  await page.goto(mount + '/')
  const title = page.getByRole('heading', { level: 1, name: /American legion Ahwatukee post 64/i })
  await expect(title).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  // Live top is 156px with a scrollbar and 158px without one.
  const top = await title.evaluate((el) => el.getBoundingClientRect().top)
  expect(Math.abs(top - 157)).toBeLessThan(2)

  await page.setViewportSize({ width: 390, height: 844 })
  const headerBottom = await page
    .locator('header')
    .evaluate((el) => el.getBoundingClientRect().bottom)
  expect(await title.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(
    headerBottom
  )
})

// The red "American Legion / Ahwatukee Post 64" section that WordPress repeats at
// the end of these two page bodies: three columns side by side at desktop width
// (measured 315 px each on WordPress), with its "Managed By" button white on navy.
for (const path of ['/who-we-are/', '/who-we-are/our-organization/']) {
  test(`the in-body footer copy on ${path} keeps WordPress's three columns`, async ({ page }) => {
    await page.goto(mount + path)
    const row = page.locator('.post-source[class*="--footer-copy"] .et_pb_row', {
      has: page.locator('.et_pb_column_1_3'),
    })
    const columns = row.first().locator(':scope > .et_pb_column')
    await expect(columns).toHaveCount(3)
    const boxes = await columns.evaluateAll((all) =>
      all.map((c) => c.getBoundingClientRect().toJSON() as DOMRect)
    )
    for (const box of boxes) expect(Math.round(box.width)).toBe(315)
    expect(boxes[0].top).toBe(boxes[1].top)
    expect(boxes[1].top).toBe(boxes[2].top)

    const managed = page
      .locator('.post-source[class*="--footer-copy"]')
      .getByRole('link', { name: /^Managed By FreeForCharity\.org/ })
    await expect(managed).toHaveAttribute('href', 'https://www.freeforcharity.org')
    await expect(managed).toHaveCSS('background-color', 'rgb(0, 40, 104)')
    await expect(managed).toHaveCSS('color', 'rgb(255, 255, 255)')
  })
}

// WordPress hides the bullet on list items that only wrap a nested list.
test('list items WordPress shows without a bullet stay without one', async ({ page }) => {
  await page.goto(mount + '/who-we-are/our-mission/')
  const wrapper = page
    .getByRole('main')
    .locator('li', {
      has: page.getByRole('heading', { name: /Supporting veterans through advocacy/ }),
    })
    .locator('xpath=ancestor::li[1]')
  await expect(wrapper).toHaveCSS('list-style-type', 'none')
})

// Divi's columns as WordPress draws them (measured 2026-12-22): the article 795px
// wide at 1440px and 648px at 1100px, the sidebar 195px and 154px, and a thin line
// between them. Posts have the sidebar on the right, archives and listings on the left.
const newsroom = '/newsroom/ahwatukee-post-64-press-releases-and-blogs/'
for (const [path, side] of [
  ['/2019-june-executive-meeting/', 'right'],
  ['/topics/meetings/', 'left'],
  [newsroom + 'page/7/', 'left'],
]) {
  test(`${path} keeps WordPress's article and sidebar columns`, async ({ page }) => {
    await page.goto(mount + path)
    const measure = () =>
      page.evaluate(() => {
        const box = (selector: string) =>
          document.querySelector('main ' + selector)!.getBoundingClientRect()
        // Archives draw the line as the text column's border, the others as WordPress does.
        const article = box('#left-area')
        const border = getComputedStyle(document.querySelector('main #left-area')!).borderLeftWidth
        const line = getComputedStyle(
          document.querySelector('main #main-content .container')!,
          '::before'
        )
        const lines = [
          ...(border === '1px' ? [article.left] : []),
          ...(line.display === 'none'
            ? []
            : [box('#main-content .container').left + parseFloat(line.left)]),
        ]
        return { title: box('#left-area .entry-title'), photo: box('#sidebar img'), lines }
      })
    for (const [width, article, sidebar] of [
      [1440, 795, 195],
      [1100, 648, 154],
    ]) {
      await page.setViewportSize({ width, height: 900 })
      const at = await measure()
      expect(Math.abs(at.title.width - article)).toBeLessThan(2)
      expect(Math.abs(at.photo.width - sidebar)).toBeLessThan(2)
      expect(at.lines).toHaveLength(1)
      const [before, after] = side === 'right' ? [at.title, at.photo] : [at.photo, at.title]
      expect(at.lines[0]).toBeGreaterThan(before.right)
      expect(at.lines[0]).toBeLessThan(after.left)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    const phone = await measure()
    expect(phone.photo.top).toBeGreaterThan(phone.title.bottom)
    expect(phone.lines).toEqual([])
  })
}

test('listing titles are underlined, as on WordPress', async ({ page }) => {
  await page.goto(mount + newsroom)
  const titles = page.locator('main #left-area article h2.entry-title a')
  await expect(titles).toHaveCount(8)
  for (const title of await titles.all())
    await expect(title).toHaveCSS('text-decoration-line', 'underline')
})

test('contact panels are red and photo sections keep their photos, as on WordPress', async ({
  page,
}) => {
  for (const [path, column] of [
    ['/who-we-are/contact-us/', 1],
    ['/membership/', 12],
    ['/how-we-can-help/post-resources/', 33],
    ['/how-we-can-help/post-resources/post-64s-list-of-financial-resources/', 13],
    ['/newsroom/post-64s-monthly-newsletter/', 4],
    ['/support-veterans/planned-giving/', 8],
  ] as const) {
    await page.goto(mount + path)
    await expect(page.locator('main .et_pb_column_' + column).first(), path).toHaveCSS(
      'background-color',
      'rgb(191, 10, 48)'
    )
  }
  for (const [path, section] of [
    ['/home/privacy-policy/', 1],
    ['/how-we-can-help/national-resources/', 4],
    ['/membership/', 3],
    ['/newsroom/post-64s-monthly-newsletter/', 3],
  ] as const) {
    await page.goto(mount + path)
    const background = await page
      .locator('main .et_pb_section_' + section)
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundImage)
    const photo = background.match(/gradient\(.*url\("([^"]+)"\)/)?.[1]
    expect((await page.request.get(photo!)).status(), path).toBe(200)
  }
})

test('lead photos and full-width posts keep the shape WordPress gives them', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  // WordPress crops these to 1080x675; the first is a letter more than twice as tall.
  for (const path of [
    '/letters-received-from-mark-kelly-and-mayor-kate-gallego/',
    '/the-power-of-presence/',
    newsroom,
  ]) {
    await page.goto(mount + path)
    const photo = page.locator('main img.post-lead-crop').first()
    await photo.scrollIntoViewIfNeeded()
    const box = (await photo.boundingBox())!
    expect(box.width / box.height, path).toBeCloseTo(1080 / 675, 1)
  }
  for (const path of ['/the-deeper-meaning-of-veterans-day/', '/afn-article-50th-arc/']) {
    await page.goto(mount + path)
    const section = (await page.locator('main .et_pb_section_1').first().boundingBox())!
    expect(section.width, path).toBeGreaterThan(1400)
  }
})
