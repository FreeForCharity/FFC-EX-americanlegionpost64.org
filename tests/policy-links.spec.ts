import { expect, test } from '@playwright/test'

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

for (const { from, link, to, heading } of [
  {
    from: '/cookie-policy/',
    link: 'Privacy Policy',
    to: '/privacy-policy/',
    heading: 'Privacy Policy',
  },
  {
    from: '/terms-of-service/',
    link: 'contact page',
    to: '/contact/',
    heading: 'Contact Post 64',
  },
]) {
  test(`${from} keeps its ${link} link inside the export`, async ({ page }) => {
    const response = await page.goto(basePath + from)
    expect(response?.status()).toBe(200)

    const target = page.locator('#main').getByRole('link', { name: link, exact: true })
    await expect(target).toHaveAttribute('href', basePath + to)
    await target.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(basePath + to)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()

    const reload = await page.reload()
    expect(reload?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  })
}
