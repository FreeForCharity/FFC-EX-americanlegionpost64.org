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
