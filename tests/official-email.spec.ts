import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
// The Post's general address, confirmed on 22 Dec 2026. It replaces its Gmail inbox.
const official = 'admin@americanlegionpost64.org'
// The inbox name alone, so an encoded @ is caught too.
const old = 'ahwatukeeamericanlegion'

// Each page's email links in order: the subject of a draft, or '' for a plain address.
const pages: Record<string, string[]> = {
  '/ada-compliance/': [''],
  '/contact/': ['Hello from americanlegionpost64.org', ''],
  '/donate/': [''],
  '/members/': [''],
  '/newsletter/': ['Newsletter Sign-Up — Post 64', '', ''],
  '/privacy-policy/': ['', ''],
}

for (const width of [390, 1366]) {
  test(`the Post's official email is on its general contact links at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const [route, subjects] of Object.entries(pages)) {
      await page.goto(mount + route)
      const links = page.locator('#main a[href^="mailto:"]')
      await expect(links, route).toHaveCount(subjects.length)
      for (const [index, subject] of subjects.entries()) {
        const link = links.nth(index)
        const url = new URL((await link.getAttribute('href'))!)
        expect(url.pathname, route).toBe(official)
        expect(url.searchParams.get('subject') ?? '', route).toBe(subject)
        if (!subject) await expect(link, route).toHaveText(official)
        await expect(link, route).toBeVisible()
        const box = (await link.boundingBox())!
        expect(box.x, route).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, route).toBeLessThanOrEqual(width)
      }
    }
  })
}

test("the Post's other published addresses stay as they are on WordPress", async ({ page }) => {
  for (const [route, address, count] of [
    ['/who-we-are/', 'admin@americanlegionpost64.org', 2],
    ['/who-we-are/our-organization/', 'admin@americanlegionpost64.org', 1],
    ['/who-we-are/contact-us/', 'Admin@AmericanLegionPost64.org', 2],
    ['/home/privacy-policy/', 'privacy@legion.org', 1],
  ] as const) {
    await page.goto(mount + route)
    await expect(page.locator(`#main a[href="mailto:${address}"]`), route).toHaveCount(count)
  }
  // The footer's own address, on an FFC page and on a WordPress page.
  for (const route of ['/contact/', '/who-we-are/contact-us/']) {
    await page.goto(mount + route)
    await expect(
      page.locator('footer a[href="mailto:contact@americanlegionpost64.org"]'),
      route
    ).toHaveCount(1)
  }
})

test('no exported file carries the old Gmail address', () => {
  const files = readdirSync('out', { recursive: true, encoding: 'utf8' }).filter((file) =>
    /\.(html|txt|js|json|xml)$/.test(file)
  )
  expect(files.filter((file) => file.endsWith('.html')).length).toBeGreaterThan(200)
  const stale = files.filter((file) =>
    readFileSync(path.join('out', file), 'utf8').toLowerCase().includes(old)
  )
  expect(stale).toEqual([])
})
