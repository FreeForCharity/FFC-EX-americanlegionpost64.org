import { readFileSync } from 'node:fs'
import {
  newsletterSignup,
  showsNewsletter,
  bloomFields,
  signupOutcome,
  signupRequest,
  startWait,
  subscribedCookie,
  wordpressEmail,
} from '@/lib/post-64-newsletter-popup'
import { loadNewsletterSignup } from '@/lib/post-64-newsletter-signup'

// A fictional form only. Nothing here requests Mailchimp, WordPress or the live site.
const fixture = 'tests/fixtures/post-64-newsletter-signup.json'
const fictional = JSON.parse(readFileSync(fixture, 'utf8')).action as string
const real =
  'https://post.us21.list-manage.com/subscribe/post?u=0123456789abcdef01234567&id=9d31dd9d1c'

const saved = { ...process.env }
afterEach(() => {
  process.env = { ...saved }
})

test('the pop-up is on every Post page except Donate and Peter H. Meier, as on live', () => {
  for (const path of [
    '/',
    '/memorial-wall/',
    '/who-we-are/',
    '/who-we-are/contact-us/',
    '/support-veterans/',
    '/topics/2026/',
  ])
    expect(showsNewsletter(path)).toBe(true)
  expect(showsNewsletter('/support-veterans/donate/')).toBe(false)
  expect(showsNewsletter('/support-veterans/peter-h-meier/')).toBe(false)
})

test('it keeps Bloom’s own cookie, so visitors who signed up on live are not asked again', () => {
  expect(subscribedCookie).toBe('et_bloom_subscribed_to_optin_29d31dd9d1c')
})

test('no sign-up form is configured yet, so no page shows the pop-up', () => {
  expect(loadNewsletterSignup()).toBeNull()
})

test('a test build reads the fictional form', () => {
  process.env.POST64_NEWSLETTER_SIGNUP = fixture
  expect(loadNewsletterSignup()).toEqual({ action: fictional })
})

test('a broken sign-up file stops the build', () => {
  process.env.POST64_NEWSLETTER_SIGNUP = 'package.json'
  expect(() => loadNewsletterSignup()).toThrow('Newsletter sign-up: only "action" is allowed')
})

test('a Mailchimp form for the live list is accepted', () => {
  expect(newsletterSignup({ action: real })).toEqual({ action: real })
})

test('the action is accepted as Mailchimp’s embed code writes it', () => {
  const embedded = real.replaceAll('&', '&amp;') + '&amp;f_id=00e5c2e1f0'
  expect(newsletterSignup({ action: ' ' + embedded + ' ' })).toEqual({
    action: real + '&f_id=00e5c2e1f0',
  })
})

test.each<[unknown, string]>([
  [[], 'must hold an object'],
  [null, 'must hold an object'],
  ['x', 'must hold an object'],
  [{ action: real, extra: 1 }, 'only "action"'],
  [{ url: real }, 'only "action"'],
  [{ action: 1 }, 'must be a string'],
  [{ action: 'list-manage' }, 'not an address'],
  [{ action: real.replace('https:', 'http:') }, 'plain https'],
  [{ action: real.replace('https://', 'https://a:b@') }, 'plain https'],
  [{ action: real.replace('.com/', '.com:444/') }, 'plain https'],
  [{ action: real + '#x' }, 'plain https'],
  [{ action: real.replace('list-manage.com', 'list-manage.com.example.org') }, 'Mailchimp'],
  [{ action: real.replace('post.us21.list-manage.com', 'example.org') }, 'Mailchimp'],
  [{ action: real.replace('post.us21.', '') }, 'Mailchimp'],
  [{ action: fictional }, 'fictional test form'],
  [{ action: real.replace('/subscribe/post', '/subscribe') }, '/subscribe/post'],
  [{ action: real + '&f_id=xyz123' }, 'not a Mailchimp form'],
  [{ action: real + '&x=1' }, 'only the u, id and f_id'],
  [{ action: real + '&f_id=00e5c2e1f0&x=1' }, 'only the u, id and f_id'],
  [{ action: real.replace('u=0123456789abcdef01234567&', '') }, 'only the u, id and f_id'],
  [{ action: real.replace('0123456789abcdef01234567', 'not-hex') }, 'not a Mailchimp account'],
  [{ action: real.replace('9d31dd9d1c', 'ffffffffff') }, 'live list 9d31dd9d1c'],
])('refuses %j', (value, message) => {
  expect(() => newsletterSignup(value)).toThrow(message)
})

test('a fictional form is accepted only in a test build', () => {
  expect(newsletterSignup({ action: fictional }, true)).toEqual({ action: fictional })
})

test('the request goes to the same list, the way Mailchimp’s own forms send it', () => {
  const url = new URL(
    signupRequest(real, { first: 'Pat', last: "O'Neil", email: 'pat+news@example.org' }, 'cb1')
  )
  expect(url.origin + url.pathname).toBe('https://post.us21.list-manage.com/subscribe/post-json')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    u: '0123456789abcdef01234567',
    id: '9d31dd9d1c',
    FNAME: 'Pat',
    LNAME: "O'Neil",
    EMAIL: 'pat+news@example.org',
    b_0123456789abcdef01234567_9d31dd9d1c: '',
    c: 'cb1',
  })
})

test('the form id from the embed code is sent along', () => {
  const url = new URL(
    signupRequest(real + '&f_id=00e5c2e1f0', { first: '', last: '', email: 'a@b.co' }, 'cb2')
  )
  expect(url.searchParams.get('f_id')).toBe('00e5c2e1f0')
})

// WordPress's sanitize_email() then is_email(), as Bloom runs them. The result is
// the address that passed, which is the one to send.
test.each<[string, string | null]>([
  ['pat@example.org', 'pat@example.org'],
  ['pat+news@mail.example.org', 'pat+news@mail.example.org'],
  ['p a t@example.org', 'pat@example.org'],
  [' pat@example.org ', 'pat@example.org'],
  ['pat@exa_mple.org', 'pat@example.org'],
  ['a@b.co', 'a@b.co'],
  ['a@b.c', null],
  ['pat@example', null],
  ['@example.org', null],
  ['pat example.org', null],
  ['pat@-.org', null],
  ['pat@x.$-org', null],
  ['ü@example.org', null],
  ['', null],
])('WordPress reads %j as %j', (email, accepted) => {
  expect(wordpressEmail(email)).toBe(accepted)
})

test('answers show what Bloom’s Mailchimp connection shows', () => {
  expect(signupOutcome({ result: 'success', msg: 'Thank you for subscribing!' })).toEqual({
    ok: true,
  })
  expect(
    signupOutcome({
      result: 'error',
      msg: 'pat@example.org is already subscribed to list Ahwatukee Post 64. <a href="https://x">Click here to update your profile</a>',
    })
  ).toEqual({ ok: true })
  expect(
    signupOutcome({ result: 'error', msg: 'Recipient "x" has too many recent signup requests' })
  ).toEqual({
    ok: false,
    error: 'You have signed up to a lot of lists very recently, please try again later',
  })
  expect(
    signupOutcome({ result: 'error', msg: '0 - An email address must contain a single @.' })
  ).toEqual({
    ok: false,
    error: 'An error occurred, please try later.',
  })
  expect(signupOutcome({})).toEqual({ ok: false, error: 'An error occurred, please try later.' })
})

test('the first page waits 20 seconds from when it was read; later pages wait 20 seconds', () => {
  expect(startWait(true, 3000, 1000)).toBe(18000)
  expect(startWait(true, 25000, 1000)).toBe(0)
  expect(startWait(true, 500, 1000)).toBe(20000)
  expect(startWait(false, 60000, 1000)).toBe(20000)
})

test('fields are read the way Bloom’s PHP handler reads them', () => {
  expect(bloomFields({ first: "Pat O'Neil", last: 'Lee', email: 'pat@example.org' })).toEqual({
    first: "Pat O'Neil",
    last: 'Lee',
    email: 'pat@example.org',
  })
  expect(bloomFields({ first: 'Robert "Bob"', last: '', email: 'bob@example.org' })).toBeNull()
  expect(bloomFields({ first: 'A\\B', last: 'C\\', email: 'a\\b@example.org' })).toEqual({
    first: 'AB',
    last: 'C',
    email: 'ab@example.org',
  })
})
