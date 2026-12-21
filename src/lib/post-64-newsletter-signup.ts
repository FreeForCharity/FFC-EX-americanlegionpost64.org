import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { newsletterSignup } from './post-64-newsletter-popup'

// The Post's Mailchimp sign-up form for the newsletter pop-up. A test build can
// name a file with a fictional form in POST64_NEWSLETTER_SIGNUP
// (scripts/test-post-64-fixtures.sh).
export function loadNewsletterSignup() {
  const test = process.env.POST64_NEWSLETTER_SIGNUP
  const file = test || 'src/data/post-64/newsletter-signup.json'
  return newsletterSignup(
    JSON.parse(readFileSync(join(process.cwd(), file), 'utf8')),
    Boolean(test)
  )
}
