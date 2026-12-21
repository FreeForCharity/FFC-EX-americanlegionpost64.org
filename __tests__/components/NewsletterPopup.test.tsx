import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { NewsletterPopup } from '@/components/post-64/NewsletterPopup'

// A fictional form. jsdom never loads the JSONP script, so these tests answer it
// the way Mailchimp does by calling the callback it names.
const action =
  'https://fixture.us1.list-manage.com/subscribe/post?u=0123456789abcdef01234567&id=9d31dd9d1c'
const cookie = 'et_bloom_subscribed_to_optin_29d31dd9d1c'

const popup = () => document.querySelector<HTMLElement>('.et_bloom_popup')
const request = () => document.head.querySelector<HTMLScriptElement>('script[src*="list-manage"]')

function answer(reply: object) {
  const name = new URL(request()!.src).searchParams.get('c')!
  act(() => (window as unknown as Record<string, (r: object) => void>)[name](reply))
}

async function settle() {
  await act(async () => {})
}

// Live holds Bloom back until the visitor's first key, click, mouse move, wheel
// or touch.
function interact(type = 'mousemove') {
  act(() => {
    window.dispatchEvent(new Event(type))
  })
}

function open() {
  render(<NewsletterPopup action={action} />)
  interact()
  act(() => jest.advanceTimersByTime(8000))
  return popup()!
}

function fill(email: string) {
  const input = (label: string) =>
    document.querySelector<HTMLInputElement>('input[aria-label="' + label + '"]')!
  fireEvent.change(input('First Name'), { target: { value: 'Pat' } })
  fireEvent.change(input('Last Name'), { target: { value: 'Lee' } })
  fireEvent.change(input('Email'), { target: { value: email } })
  fireEvent.click(document.querySelector('.et_bloom_submit_subscription')!)
}

describe('newsletter pop-up', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => {
    cleanup()
    jest.useRealTimers()
    document.body.innerHTML = ''
    document.head.innerHTML = ''
    document.body.className = ''
    document.cookie = cookie + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
  })

  test('has the live wording and opens 8 seconds after the visitor first moves', () => {
    render(<NewsletterPopup action={action} />)
    const element = popup()!
    expect(element.parentElement!.className).toBe('et_bloom')
    expect(element.parentElement!.parentElement).toBe(document.body)
    expect(element.textContent).toBe(
      'Subscribe To Our NewsletterJoin our mailing list to receive our monthly newsletter.' +
        'SUBSCRIBE!You have Successfully Subscribed!Veterans Helping Veterans'
    )
    act(() => jest.advanceTimersByTime(5000))
    expect(element.className).not.toContain('et_bloom_visible')
    interact()
    act(() => jest.advanceTimersByTime(7999))
    expect(element.className).not.toContain('et_bloom_visible')
    act(() => jest.advanceTimersByTime(1))
    expect(element.className).toContain('et_bloom_visible et_bloom_animated')
    expect(document.body.classList).toContain('et_bloom_popup_active')
  })

  test('with no visitor activity a page opened inside the site waits its own 20 seconds', () => {
    // The first render in this file stands for the page that loaded in full.
    render(<NewsletterPopup action={action} />)
    cleanup()
    render(<NewsletterPopup action={action} />)
    act(() => jest.advanceTimersByTime(20000 + 7999))
    expect(popup()!.className).not.toContain('et_bloom_visible')
    act(() => jest.advanceTimersByTime(1))
    expect(popup()!.className).toContain('et_bloom_visible')
  })

  test.each(['keydown', 'mousedown', 'wheel', 'touchmove', 'touchstart', 'touchend'])(
    '%s starts it too',
    (type) => {
      render(<NewsletterPopup action={action} />)
      interact(type)
      act(() => jest.advanceTimersByTime(8000))
      expect(popup()!.className).toContain('et_bloom_visible')
    }
  )

  test('so does showing or hiding the tab', () => {
    render(<NewsletterPopup action={action} />)
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })
    act(() => jest.advanceTimersByTime(8000))
    expect(popup()!.className).toContain('et_bloom_visible')
  })

  test('opens straight away when the visitor scrolls to the bottom trigger', () => {
    document.body.innerHTML = '<span class="et_bloom_bottom_trigger"></span>'
    const trigger = document.querySelector('.et_bloom_bottom_trigger')!
    trigger.getBoundingClientRect = () => ({ top: 2000 }) as DOMRect
    render(<NewsletterPopup action={action} />)
    interact('wheel')
    act(() => {
      window.scrollY = 600
      window.dispatchEvent(new Event('scroll'))
    })
    expect(popup()!.className).not.toContain('et_bloom_visible')
    act(() => {
      window.scrollY = 1300
      window.dispatchEvent(new Event('scroll'))
    })
    expect(popup()!.className).toContain('et_bloom_visible')
    window.scrollY = 0
  })

  test('is not shown to a visitor who already signed up', () => {
    document.cookie = cookie + '=true; path=/'
    render(<NewsletterPopup action={action} />)
    act(() => jest.advanceTimersByTime(10000))
    expect(popup()).toBeNull()
  })

  test('the close button removes it until the next page, with the mouse or the keyboard', () => {
    open()
    fireEvent.click(document.querySelector('.et_bloom_close_button')!)
    expect(popup()!.className).toContain('et_bloom_exit_animation')
    expect(document.body.classList).not.toContain('et_bloom_popup_active')
    act(() => jest.advanceTimersByTime(400))
    expect(popup()).toBeNull()
    cleanup()
    open()
    fireEvent.keyDown(document.querySelector('.et_bloom_close_button')!, { key: 'Enter' })
    act(() => jest.advanceTimersByTime(400))
    expect(popup()).toBeNull()
  })

  test('an empty email only marks the field, as on live', () => {
    open()
    fill('')
    expect(document.querySelector('input[aria-label="Email"]')!.className).toBe(
      'et_bloom_warn_field'
    )
    expect(request()).toBeNull()
  })

  test('a sign-up goes to the Post’s list, shows the live message and closes', async () => {
    open()
    fill('pat@example.org')
    const sent = new URL(request()!.src)
    expect(sent.pathname).toBe('/subscribe/post-json')
    expect(sent.searchParams.get('id')).toBe('9d31dd9d1c')
    expect(sent.searchParams.get('EMAIL')).toBe('pat@example.org')
    expect(sent.searchParams.get('FNAME')).toBe('Pat')
    expect(sent.searchParams.get('LNAME')).toBe('Lee')
    expect(document.querySelector('.et_bloom_subscribe_loader')!.getAttribute('style')).toBe(
      'display: block;'
    )
    answer({ result: 'success', msg: 'Thank you for subscribing!' })
    await settle()
    expect(request()).toBeNull()
    expect(document.querySelector('.et_bloom_popup form')).toBeNull()
    expect(document.querySelector('.et_bloom_success_message')!.className).toContain(
      'et_bloom_animate_message'
    )
    expect(document.cookie).toContain(cookie + '=true')
    act(() => jest.advanceTimersByTime(1400))
    expect(popup()!.className).toContain('et_bloom_exit_animation')
    act(() => jest.advanceTimersByTime(400))
    expect(popup()).toBeNull()
  })

  test('an address WordPress refuses shows "Invalid email", as on live', () => {
    open()
    fill('pat')
    expect(request()).toBeNull()
    expect(document.querySelector('form .et_bloom_error_message')!.textContent).toBe(
      'Invalid email'
    )
    expect(document.querySelector('.et_bloom_form_header')!.className).toContain(
      'et_bloom_with_error'
    )
  })

  test('an address already on the list counts as a sign-up, as on live', async () => {
    open()
    fill('pat@example.org')
    answer({
      result: 'error',
      msg: 'pat@example.org is already subscribed to list Ahwatukee Post 64. <a href="https://x">Click here to update your profile</a>',
    })
    await settle()
    expect(document.querySelector('.et_bloom_success_message')!.className).toContain(
      'et_bloom_animate_message'
    )
    expect(document.cookie).toContain(cookie + '=true')
  })

  test('a problem from the list shows Bloom’s message above the fields', async () => {
    open()
    fill('pat@example.org')
    answer({ result: 'error', msg: 'This email cannot be added to this list.' })
    await settle()
    expect(document.querySelector('form .et_bloom_error_message')!.textContent).toBe(
      'An error occurred, please try later.'
    )
    expect(document.querySelector('.et_bloom_form_header')!.className).toContain(
      'et_bloom_with_error'
    )
    expect(document.querySelector<HTMLElement>('.et_bloom_subscribe_loader')!.style.display).toBe(
      ''
    )
    expect(document.cookie).not.toContain(cookie + '=true')
  })

  test('a request that fails leaves the button loading, and another click sends it again', async () => {
    open()
    fill('pat@example.org')
    act(() => request()!.dispatchEvent(new Event('error')))
    await settle()
    expect(document.querySelector('.et_bloom_popup form')).not.toBeNull()
    expect(document.querySelector('.et_bloom_error_message')).toBeNull()
    expect(document.querySelector<HTMLElement>('.et_bloom_subscribe_loader')!.style.display).toBe(
      'block'
    )
    fireEvent.click(document.querySelector('.et_bloom_submit_subscription')!)
    expect(request()).not.toBeNull()
    answer({ result: 'success', msg: 'Thank you for subscribing!' })
    await settle()
    expect(document.querySelector('.et_bloom_success_message')!.className).toContain(
      'et_bloom_animate_message'
    )
  })

  test('a " in a field gets Bloom’s "Invalid input" and a \\ is dropped, as on live', async () => {
    open()
    fill('pat"@example.org')
    expect(request()).toBeNull()
    const first = document.querySelector('form .et_bloom_error_message')!
    expect(first.textContent).toBe('Invalid input. Please try again.')
    fill('pa\\t@example.org')
    const sent = new URL(request()!.src)
    expect(sent.searchParams.get('EMAIL')).toBe('pat@example.org')
    answer({ result: 'error', msg: 'x' })
    await settle()
    const second = document.querySelector('form .et_bloom_error_message')!
    expect(second.textContent).toBe('An error occurred, please try later.')
    expect(second).not.toBe(first)
  })

  // Like live, the pop-up sits at the end of the page outside its landmarks, so
  // axe's page-layout rule (region) is left out.
  test('has names for every field and the close button', async () => {
    jest.useRealTimers()
    render(<NewsletterPopup action={action} />)
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()
  })
})
