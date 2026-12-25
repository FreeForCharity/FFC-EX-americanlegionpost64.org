import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

async function visibleFocus(link: Locator) {
  await expect(link).toBeFocused()
  // Check after scrolling settles. A visible focus ring alone can be under the notice.
  await expect
    .poll(() =>
      link.evaluate(async (element) => {
        const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
        const top = window.scrollY
        await frame()
        await frame()
        const rect = element.getBoundingClientRect()
        return (
          top === window.scrollY &&
          element.matches(':focus-visible') &&
          [rect.top + 2, rect.top + rect.height / 2, rect.bottom - 2].every((y) =>
            element.contains(document.elementFromPoint(rect.left + rect.width / 2, y))
          )
        )
      })
    )
    .toBe(true)
}

for (const viewport of [
  { width: 1366, height: 900 },
  { width: 390, height: 844 },
]) {
  test(
    'footer Terms and Contact stay clear of the first-visit notice at ' + viewport.width,
    async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto(basePath + '/')
      const notice = page.getByRole('region', { name: 'Cookie consent notice' })
      await expect(notice).toBeVisible()
      const footer = page.getByRole('contentinfo')
      const terms = footer.getByRole('link', { name: /^Terms of Service$/i })
      await terms.evaluate((link) => {
        const links = Array.from(link.closest('footer')!.querySelectorAll('a'))
        links[links.indexOf(link as HTMLAnchorElement) - 1].focus()
      })
      await page.keyboard.press('Tab')
      await visibleFocus(terms)
      await page.keyboard.press('Enter')
      await expect(page.getByRole('heading', { name: 'Terms of Service', level: 1 })).toBeVisible()
      await expect(notice).toBeVisible()
      const contact = page
        .getByRole('main')
        .getByRole('link', { name: 'contact page', exact: true })
      await contact.focus()
      await visibleFocus(contact)
    }
  )
}

test('footer opens Post 64 Terms and keeps Contact on the same site', async ({ page }) => {
  await page.goto(basePath + '/')
  const footer = page.getByRole('contentinfo')
  const terms = footer.getByRole('link', { name: /^Terms of Service$/i })
  await expect(terms).toBeVisible()
  await terms.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Terms of Service', level: 1 })).toBeVisible()
  expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe(basePath + '/terms-of-service')

  const contact = page.getByRole('main').getByRole('link', { name: 'contact page', exact: true })
  await contact.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Contact Post 64', level: 1 })).toBeVisible()
  expect(new URL(page.url()).pathname.replace(/\/$/, '')).toBe(basePath + '/contact')
  expect((await page.reload())?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Contact Post 64', level: 1 })).toBeVisible()
})
