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
  // The "action" address of the list's Mailchimp sign-up form, as Mailchimp's
  // embed code gives it (an &amp; is read as &):
  // https://<account>.us<N>.list-manage.com/subscribe/post?u=<user>&id=9d31dd9d1c&f_id=<form>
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
  const given = (value as { action: unknown }).action
  if (typeof given !== 'string') fail('"action" must be a string')
  const action = given.trim().replaceAll('&amp;', '&')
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
  const params = [...url.searchParams.keys()].sort().join()
  if (params !== 'id,u' && params !== 'f_id,id,u')
    fail('"action" must have only the u, id and f_id values')
  if (!/^[0-9a-f]{10,32}$/.test(url.searchParams.get('u')!)) fail('"u" is not a Mailchimp account')
  if (url.searchParams.has('f_id') && !/^[0-9a-f]{6,32}$/.test(url.searchParams.get('f_id')!))
    fail('"f_id" is not a Mailchimp form')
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

// Live's delay script sits near the end of each page and lets Bloom start 20
// seconds after it runs, about when the page has been read (`parsed`, ms). A page
// opened inside the site, with no full load, starts its own 20 seconds.
export function startWait(firstPage: boolean, now: number, parsed: number) {
  return firstPage ? Math.max(0, 20000 - Math.max(0, now - parsed)) : 20000
}

// Bloom's PHP handler strips every backslash from the posted JSON before it reads
// it, so a " in any field breaks the request ("Invalid input. Please try again.")
// and a \ is dropped. Returns the fields as Bloom reads them, or null.
export function bloomFields(fields: { first: string; last: string; email: string }) {
  const posted = JSON.stringify({ name: fields.first, email: fields.email, last_name: fields.last })
  try {
    const read = JSON.parse(posted.replaceAll('\\', '')) as Record<string, unknown>
    const { name, email, last_name } = read
    if (typeof name !== 'string' || typeof email !== 'string' || typeof last_name !== 'string')
      return null
    return { first: name, last: last_name, email }
  } catch {
    return null
  }
}

// WordPress's sanitize_email() and is_email(), which Bloom runs on the address
// before it calls Mailchimp. An address they refuse gets "Invalid email".
const wordpressWhitespace = ' \t\n\r\0\x0B'
function trimChars(text: string, chars: string) {
  let start = 0
  let end = text.length
  while (start < end && chars.includes(text[start])) start++
  while (end > start && chars.includes(text[end - 1])) end--
  return text.slice(start, end)
}
const localChars = /[^a-zA-Z0-9!#$%&'*+/=?^_`{|}~.-]/g

// PHP's strlen() counts UTF-8 bytes.
function byteLength(text: string) {
  let bytes = 0
  for (const char of text) {
    const code = char.codePointAt(0)!
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

function sanitizeEmail(email: string) {
  if (byteLength(email) < 6 || email.indexOf('@', 1) < 0) return ''
  const at = email.indexOf('@')
  const local = email.slice(0, at).replace(localChars, '')
  if (local === '') return ''
  let domain = email.slice(at + 1).replace(/\.{2,}/g, '')
  domain = trimChars(domain, wordpressWhitespace + '.')
  if (domain === '') return ''
  const subs = domain.split('.')
  if (subs.length < 2) return ''
  const kept = subs
    .map((sub) => trimChars(sub, wordpressWhitespace + '-').replace(/[^a-z0-9-]+/gi, ''))
    .filter((sub) => sub !== '')
  if (kept.length < 2) return ''
  return local + '@' + kept.join('.')
}

function isEmail(email: string) {
  if (email.length < 6 || email.indexOf('@', 1) < 0) return false
  const at = email.indexOf('@')
  const local = email.slice(0, at)
  const domain = email.slice(at + 1)
  if (!/^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~.-]+$/.test(local)) return false
  if (/\.{2,}/.test(domain) || trimChars(domain, wordpressWhitespace + '.') !== domain) return false
  const subs = domain.split('.')
  if (subs.length < 2) return false
  return subs.every(
    (sub) => trimChars(sub, wordpressWhitespace + '-') === sub && /^[a-z0-9-]+$/i.test(sub)
  )
}

// Returns the cleaned-up address that passed the check, or null.
export function wordpressEmail(email: string) {
  const cleaned = sanitizeEmail(email)
  return isEmail(cleaned) ? cleaned : null
}

// What Bloom's Mailchimp connection shows for each answer: an address already
// on the list counts as a sign-up, too many recent sign-ups has its own
// message, and any other problem shows one general message.
export function signupOutcome(reply: { result?: unknown; msg?: unknown }) {
  const message = typeof reply.msg === 'string' ? reply.msg : ''
  if (reply.result === 'success' || /is already subscribed/i.test(message)) return { ok: true }
  if (/signed up to a lot of lists|too many recent signup requests/i.test(message))
    return {
      ok: false,
      error: 'You have signed up to a lot of lists very recently, please try again later',
    }
  return { ok: false, error: 'An error occurred, please try later.' }
}
