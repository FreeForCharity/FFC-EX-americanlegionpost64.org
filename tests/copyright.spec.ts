import { test, expect } from '@playwright/test'
import { testConfig } from './test.config'

const home = (process.env.NEXT_PUBLIC_BASE_PATH ?? '') + '/'

/**
 * Copyright Notice Tests
 *
 * These tests verify that the copyright notice in the footer:
 * 1. Contains the copyright symbol (©)
 * 2. Displays the current year
 * 3. Renders the complete copyright text
 *
 * Note: Test expectations use values from test.config.ts for easy customization
 */

test.describe('Footer Copyright Notice', () => {
  test('should display copyright notice with current year', async ({ page }) => {
    // Navigate to the homepage
    await page.goto(home)

    // Get the current year
    const currentYear = new Date().getFullYear()

    // Find the footer element containing the copyright text
    const footerText = page.locator(`footer small:has-text("${testConfig.copyright.searchText}")`)

    // Verify the copyright notice is visible
    await expect(footerText).toBeVisible()

    // Verify it contains the copyright symbol and current year
    await expect(footerText).toContainText(`© Copyright ${currentYear}`)

    // Verify the complete copyright text is present
    await expect(footerText).toContainText(testConfig.copyright.text)
  })

  test('should display footer credit for Free For Charity', async ({ page }) => {
    // Navigate to the homepage
    await page.goto(home)

    // Find the management credit in the footer
    const copyrightLink = page.locator(`footer a[href="${testConfig.copyright.linkUrl}"]`)

    // Verify the link is visible
    await expect(copyrightLink).toBeVisible()

    // Verify the link text
    await expect(copyrightLink).toContainText(testConfig.copyright.linkText)
  })
})
