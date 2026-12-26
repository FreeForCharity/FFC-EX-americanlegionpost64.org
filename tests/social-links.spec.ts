import { test, expect } from '@playwright/test'

const mount = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

test.describe('Footer Social Links', () => {
  test('should not contain Google+ social link', async ({ page }) => {
    await page.goto(mount + '/')
    const googlePlusLink = page.locator('footer a[href*="plus.google.com"]')
    await expect(googlePlusLink).toHaveCount(0)
    const googlePlusLabel = page.locator('footer a[aria-label="Google Plus"]')
    await expect(googlePlusLabel).toHaveCount(0)
  })

  test('footer social icons match the WordPress footer', async ({ page }) => {
    await page.goto(mount + '/')
    const footer = page.getByRole('contentinfo')
    // The live WordPress footer sends every icon to the LinkedIn page.
    for (const name of ['LinkedIn', 'Facebook', 'Instagram', 'X']) {
      const icon = footer.getByRole('link', { name: 'Follow on ' + name, exact: true })
      await expect(icon).toHaveCount(1)
      await expect(icon).toBeVisible()
      await expect(icon).toHaveAttribute('href', 'https://www.linkedin.com/company/99175614/')
    }
  })

  test('Our Organization links each network to its Post 64 account', async ({ page }) => {
    await page.goto(mount + '/who-we-are/our-organization/')
    const main = page.getByRole('main')
    const accounts = [
      ['LinkedIn', 'https://www.linkedin.com/company/99175614/'],
      ['Facebook', 'https://www.facebook.com/AhwatukeePost64/'],
      ['Instagram', 'https://www.instagram.com/ahwatukeepost64/'],
      ['X', 'https://twitter.com/64_america1564'],
    ] as const
    for (const [name, url] of accounts) {
      const icon = main.getByRole('link', { name: 'Follow on ' + name, exact: true })
      await expect(icon).toHaveCount(1)
      await expect(icon).toHaveAttribute('href', url)
    }
  })
})
