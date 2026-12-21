// The live site's newsletter pop-up (the Bloom plugin's "optin_2"). It adds the
// visitor to the Post's Mailchimp list 9d31dd9d1c, account "Ahwatukee Post 64".
// On the saved live pages it is on every page, archives included, except these
// two (captures from 14 to 17 December 2026).
export const newsletterListId = '9d31dd9d1c'
export const newsletterOptin = 'optin_2'
export const subscribedCookie = 'et_bloom_subscribed_to_' + newsletterOptin + newsletterListId

const withoutPopup = new Set(['/support-veterans/donate/', '/support-veterans/peter-h-meier/'])

export function showsNewsletter(path: string) {
  return !withoutPopup.has(path)
}

export interface NewsletterSignup {
  // The "action" address of the list's Mailchimp sign-up form:
  // https://<account>.us<N>.list-manage.com/subscribe/post?u=<user>&id=9d31dd9d1c
  action: string
}

function fail(message: string): never {
  throw new Error('Newsletter sign-up: ' + message)
}

// On WordPress, Bloom sends each sign-up through the site with a security token
// that only a WordPress page carries, so a static page sends it to the same list
// through the list's own Mailchimp sign-up form. Only that list is accepted.
export function newsletterSignup(value: unknown, testBuild = false): NewsletterSignup | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    fail('the file must hold an object')
  const keys = Object.keys(value)
  if (keys.length === 0) return null
  if (keys.length !== 1 || keys[0] !== 'action') fail('only "action" is allowed')
  const { action } = value as { action: unknown }
  if (typeof action !== 'string') fail('"action" must be a string')
  let url: URL
  try {
    url = new URL(action)
  } catch {
    fail('"action" is not an address')
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash)
    fail('"action" must be a plain https address')
  if (!/^[a-z0-9-]+\.us\d+\.list-manage\.com$/.test(url.hostname))
    fail('"action" must be a Mailchimp sign-up form (list-manage.com)')
  if (url.hostname.startsWith('fixture.') && !testBuild)
    fail('a fictional test form is not allowed outside a test build')
  if (url.pathname !== '/subscribe/post') fail('"action" must end in /subscribe/post')
  const params = [...url.searchParams.keys()].sort()
  if (params.join() !== 'id,u') fail('"action" must have only the u and id values')
  if (!/^[0-9a-f]{10,32}$/.test(url.searchParams.get('u')!)) fail('"u" is not a Mailchimp account')
  if (url.searchParams.get('id') !== newsletterListId)
    fail('"id" must be the live list ' + newsletterListId)
  return { action }
}

// The JSONP address Mailchimp's own embedded forms use, so the pop-up can show
// its success or error message in place, as Bloom does. The empty b_ value is
// Mailchimp's bot trap and must stay empty.
export function signupRequest(
  action: string,
  fields: { first: string; last: string; email: string },
  callback: string
) {
  const url = new URL(action)
  const user = url.searchParams.get('u')
  const list = url.searchParams.get('id')
  url.pathname = '/subscribe/post-json'
  url.searchParams.set('FNAME', fields.first)
  url.searchParams.set('LNAME', fields.last)
  url.searchParams.set('EMAIL', fields.email)
  url.searchParams.set('b_' + user + '_' + list, '')
  url.searchParams.set('c', callback)
  return url.href
}

// Mailchimp's errors start with a field number ("0 - ") and may contain markup.
export function signupError(message: unknown) {
  const text = typeof message === 'string' ? message : ''
  return (
    text
      .replace(/^\d+ - /, '')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim() || 'Invalid input. Please try again.'
  )
}
