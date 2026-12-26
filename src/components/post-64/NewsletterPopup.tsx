'use client'

import type { FormEvent, KeyboardEvent } from 'react'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { createPortal } from 'react-dom'
import {
  bloomFields,
  newsletterListId,
  newsletterOptin,
  signupOutcome,
  signupRequest,
  startWait,
  subscribedCookie,
  wordpressEmail,
} from '@/lib/post-64-newsletter-popup'
import styles from './NewsletterPopup.module.css'

// The live newsletter pop-up: the same markup, classes and steps as the Bloom
// plugin's script (bloom/js/custom.js) as the live site served it on 21 Dec 2026.
// - The live site holds Bloom's script back until the visitor first presses a
//   key, clicks, moves the mouse, scrolls with a wheel or touches the screen, or
//   the tab is shown or hidden, or for 20 seconds once the page has been read.
//   Every live page is a full load; a page opened inside this site waits again.
// - From then on it opens 8 seconds later, or when the visitor scrolls to the
//   page's bottom trigger, whichever comes first, on every page view.
// - The close button removes it until the next page.
// - A sign-up shows "You have Successfully Subscribed!", is remembered for 365
//   days with Bloom's own cookie, and closes the pop-up 1.4 seconds later.
// - An empty email marks the field, as on live, and also says so in words. Other
//   problems show Bloom's messages above the fields. A request that fails leaves the button loading, as on live,
//   and another click sends it again.
// It covers the whole page, so unlike Bloom's it is a real modal dialog: named,
// focused when it opens, with the page behind it inert, Tab kept inside, Escape
// to close, and focus returned afterwards. It looks the same as on live, except
// for the focus outlines (NewsletterPopup.module.css).
const startEvents = [
  'keydown',
  'mousedown',
  'mousemove',
  'wheel',
  'touchmove',
  'touchstart',
  'touchend',
] as const
const openDelay = 8000
const exitAnimation = 400
const dialogRetry = 500
const autoClose = 1400

type Stage = 'waiting' | 'visible' | 'closing' | 'closed'
type Reply = { result?: unknown; msg?: unknown }

const noSubscription = () => () => {}

function subscribed() {
  return document.cookie.split('; ').includes(subscribedCookie + '=true')
}

function remember() {
  const expires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString()
  document.cookie = subscribedCookie + '=true; expires=' + expires + '; path=/'
}

// jQuery's $(window).height(), which Bloom measures with.
function viewport() {
  return document.documentElement.clientHeight || window.innerHeight
}

let firstPage = true
function parsedAt() {
  const entries = performance.getEntriesByType?.('navigation')
  return (entries?.[0] as PerformanceNavigationTiming | undefined)?.domInteractive ?? 0
}

let sequence = 0
function jsonp(address: (callback: string) => string) {
  return new Promise<Reply>((resolve, reject) => {
    const callback = 'post64Newsletter' + ++sequence
    const script = document.createElement('script')
    const scope = window as unknown as Record<string, unknown>
    const timer = window.setTimeout(() => finish(() => reject(new Error('timeout'))), 20000)
    function finish(then: () => void) {
      window.clearTimeout(timer)
      delete scope[callback]
      script.remove()
      then()
    }
    scope[callback] = (reply: Reply) => finish(() => resolve(reply ?? {}))
    script.onerror = () => finish(() => reject(new Error('network')))
    script.src = address(callback)
    document.head.appendChild(script)
  })
}

// jQuery's .height(): the content box, without padding or border.
function contentHeight(element: HTMLElement) {
  const style = getComputedStyle(element)
  const edges = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth'] as const
  return edges.reduce(
    (height, edge) => height - (parseFloat(style[edge]) || 0),
    element.getBoundingClientRect().height
  )
}

// Bloom's define_popup_position for this pop-up, a bottom form: opening adds
// 5px to the measured height, as live does.
function position(popup: HTMLElement, opening: boolean) {
  const container = popup.querySelector<HTMLElement>('.et_bloom_form_container')
  const wrapper = popup.querySelector<HTMLElement>('.et_bloom_form_container_wrapper')
  const header = popup.querySelector<HTMLElement>('.et_bloom_form_header')
  const content = popup.querySelector<HTMLElement>('.et_bloom_form_content')
  if (!container || !wrapper || !header || !content) return
  const room = viewport() - 40
  header.style.height = ''
  content.style.minHeight = ''
  wrapper.style.height = ''
  wrapper.style.maxHeight = ''
  const height = contentHeight(wrapper) + 30 + (opening ? 5 : 0)
  wrapper.style.maxHeight = room - 20 + 'px'
  const top = viewport() / 2 - container.clientHeight / 2
  if (top > 0) container.style.top = top + 'px'
  wrapper.classList.toggle('et_bloom_vertical_scroll', room < height)
  document.body.classList.add('et_bloom_popup_active')
}

// Back to where the visitor was. A menu closes when it loses the focus, so its link
// can be hidden by now; then the nearest control still showing gets it, a menu's own
// button first.
function giveFocusBack(before: Element | null) {
  if (!(before instanceof HTMLElement) || before === document.body || !before.isConnected) {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    return
  }
  before.focus({ preventScroll: true })
  let near = before.parentElement
  while (document.activeElement !== before && near && near !== document.body) {
    const showing = [...near.querySelectorAll<HTMLElement>('a[href], button')].filter(
      (control) => control.getClientRects().length > 0
    )
    const next = showing.find((control) => control.hasAttribute('aria-expanded')) ?? showing[0]
    if (next) return next.focus({ preventScroll: true })
    near = near.parentElement
  }
}

export function NewsletterPopup({ action }: { action: string }) {
  const client = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  )
  const [alreadySubscribed] = useState(() => typeof document !== 'undefined' && subscribed())
  const [stage, setStage] = useState<Stage>('waiting')
  const [loading, setLoading] = useState(false)
  const [warn, setWarn] = useState(false)
  const [error, setError] = useState('')
  const [hadError, setHadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [done, setDone] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const thanks = useRef<HTMLHeadingElement>(null)
  const first = useRef<HTMLInputElement>(null)
  const last = useRef<HTMLInputElement>(null)
  const email = useRef<HTMLInputElement>(null)
  const placed = useRef(false)
  const closer = useRef(0)
  const opener = useRef(0)
  const active = client && !alreadySubscribed

  // An open dialog (search, cookie preferences, Who We Are) already holds the
  // page, and nothing outside it can be used. Wait until the visitor closes it.
  const show = useCallback(function open() {
    window.clearTimeout(opener.current)
    if (document.querySelector('dialog[open]')) {
      opener.current = window.setTimeout(open, dialogRetry)
      return
    }
    setStage((now) => (now === 'waiting' ? 'visible' : now))
  }, [])
  const close = useCallback(() => setStage((now) => (now === 'visible' ? 'closing' : now)), [])

  useEffect(() => {
    if (!active) return
    let timer = 0
    let triggered = false
    let trigger = 0
    const scrolled = () => {
      if (!triggered && window.scrollY + viewport() > trigger) {
        triggered = true
        show()
      }
    }
    const start = () => {
      window.clearTimeout(waiting)
      startEvents.forEach((name) => window.removeEventListener(name, start))
      document.removeEventListener('visibilitychange', start)
      timer = window.setTimeout(show, openDelay)
      const anchor = document.querySelector('.et_bloom_bottom_trigger')
      trigger = anchor
        ? anchor.getBoundingClientRect().top + window.scrollY
        : Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) - 500
      window.addEventListener('scroll', scrolled, { passive: true })
    }
    const waiting = window.setTimeout(start, startWait(firstPage, performance.now(), parsedAt()))
    firstPage = false
    startEvents.forEach((name) => window.addEventListener(name, start, { passive: true }))
    document.addEventListener('visibilitychange', start)
    return () => {
      window.clearTimeout(waiting)
      window.clearTimeout(timer)
      window.clearTimeout(closer.current)
      window.clearTimeout(opener.current)
      startEvents.forEach((name) => window.removeEventListener(name, start))
      document.removeEventListener('visibilitychange', start)
      window.removeEventListener('scroll', scrolled)
      document.body.classList.remove('et_bloom_popup_active')
    }
  }, [active, show])

  useLayoutEffect(() => {
    if (stage !== 'visible' || !popup.current) return
    position(popup.current, !placed.current)
    placed.current = true
    const resized = () => popup.current && position(popup.current, false)
    window.addEventListener('resize', resized)
    return () => window.removeEventListener('resize', resized)
  }, [stage, done, error, attempt])

  // The modal lifecycle, from opening to the start of the closing fade. Focus goes
  // to the dialog itself: a screen reader reads its name, no phone keyboard opens,
  // and a key the visitor was pressing can't fill in a field or close it. This is
  // not a layout effect: React refocuses the dialog after those are cleaned up.
  useEffect(() => {
    if (stage !== 'visible' || !root.current || !dialog.current) return
    const box = dialog.current
    const before = document.activeElement
    const background = [...document.body.children].filter(
      (element) => element !== root.current && !element.hasAttribute('inert')
    )
    background.forEach((element) => element.setAttribute('inert', ''))
    box.focus({ preventScroll: true })
    const keys = (event: globalThis.KeyboardEvent) => {
      // A dialog opened over the pop-up (by Back or Forward) has the keyboard now.
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
        return
      }
      if (event.key !== 'Tab') return
      const controls = [...box.querySelectorAll<HTMLElement>('input, button, [tabindex="0"]')]
      const at = controls.indexOf(document.activeElement as HTMLElement)
      const last = controls.length - 1
      if (event.shiftKey ? at > 0 : at >= 0 && at < last) return
      event.preventDefault()
      controls[event.shiftKey ? last : 0].focus()
    }
    document.addEventListener('keydown', keys)
    return () => {
      document.removeEventListener('keydown', keys)
      background.forEach((element) => element.removeAttribute('inert'))
      if (!document.querySelector('dialog[open]')) giveFocusBack(before)
    }
  }, [stage, close])

  // The form, and the focus in it, are gone after a sign-up. An answer that comes
  // while the pop-up is closing must not take the focus back.
  useLayoutEffect(() => {
    if (done && stage === 'visible') thanks.current?.focus({ preventScroll: true })
  }, [done, stage])

  useEffect(() => {
    if (stage !== 'closing') return
    document.body.classList.remove('et_bloom_popup_active')
    const timer = window.setTimeout(() => setStage('closed'), exitAnimation)
    return () => window.clearTimeout(timer)
  }, [stage])

  // Bloom replaces the message on each try, so it fades in again.
  function fail(message: string) {
    setError(message)
    setHadError(true)
    setAttempt((count) => count + 1)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const address = email.current?.value ?? ''
    setWarn(false)
    if (address === '') {
      setWarn(true)
      email.current?.focus()
      return fail('Please enter your email address.')
    }
    const fields = bloomFields({
      first: first.current?.value ?? '',
      last: last.current?.value ?? '',
      email: address,
    })
    if (!fields) return fail('Invalid input. Please try again.')
    // Send the address that was checked. (Bloom checks a cleaned-up copy but sends
    // Mailchimp the address as typed, such as "p a t@example.org".)
    const checked = wordpressEmail(fields.email)
    if (!checked) return fail('Invalid email')
    setLoading(true)
    let reply
    try {
      reply = await jsonp((callback) =>
        signupRequest(action, { ...fields, email: checked }, callback)
      )
    } catch {
      // As on live: a request that never answers leaves the button loading.
      return
    }
    setLoading(false)
    const outcome = signupOutcome(reply)
    if (outcome.ok) {
      remember()
      setDone(true)
      closer.current = window.setTimeout(close, autoClose)
    } else {
      fail(outcome.error ?? '')
    }
  }

  function closeWithKey(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    close()
  }

  if (!active || stage === 'closed') return null
  const shown = stage === 'visible' || stage === 'closing'
  return createPortal(
    <div ref={root} className={'et_bloom ' + styles.modal}>
      <div
        ref={popup}
        className={[
          'et_bloom_popup et_bloom_optin et_bloom_resize et_bloom_' + newsletterOptin,
          'et_bloom_auto_popup et_bloom_trigger_bottom et_bloom_after_comment et_bloom_auto_close',
          shown ? 'et_bloom_visible et_bloom_animated' : '',
          stage === 'closing' ? 'et_bloom_exit_animation' : '',
        ]
          .join(' ')
          .trim()}
        data-delay="8"
      >
        <div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-labelledby="post-newsletter-title"
          tabIndex={-1}
          className="et_bloom_form_container et_bloom_popup_container et_bloom_form_bottom et_bloom_with_border et_bloom_border_solid et_bloom_border_position_top et_bloom_rounded et_bloom_form_text_dark et_bloom_animation_fadein"
        >
          <div className="et_bloom_form_container_wrapper clearfix">
            <div className="et_bloom_header_outer">
              <div
                className={
                  'et_bloom_form_header et_bloom_header_text_light' +
                  (hadError ? ' et_bloom_with_error' : '')
                }
              >
                <div className="et_bloom_form_text">
                  <h2 id="post-newsletter-title">Subscribe To Our Newsletter</h2>
                  <p>Join our mailing list to receive our monthly newsletter.</p>
                </div>
              </div>
            </div>
            <div className="et_bloom_form_content et_bloom_3_fields et_bloom_bottom_stacked">
              {!done && (
                <form method="post" className="clearfix" onSubmit={submit}>
                  {error && (
                    <h2
                      key={attempt}
                      id="post-newsletter-error"
                      role="alert"
                      className="et_bloom_error_message"
                    >
                      {error}
                    </h2>
                  )}
                  <div className="et_bloom_fields">
                    <p className="et_bloom_popup_input et_bloom_subscribe_name">
                      <input
                        ref={first}
                        placeholder="First Name"
                        aria-label="First Name"
                        maxLength={50}
                      />
                    </p>
                    <p className="et_bloom_popup_input et_bloom_subscribe_last">
                      <input
                        ref={last}
                        placeholder="Last Name"
                        aria-label="Last Name"
                        maxLength={50}
                      />
                    </p>
                    <p className="et_bloom_popup_input et_bloom_subscribe_email">
                      <input
                        ref={email}
                        placeholder="Email"
                        aria-label="Email"
                        aria-required="true"
                        aria-invalid={warn || error === 'Invalid email' || undefined}
                        aria-describedby={error ? 'post-newsletter-error' : undefined}
                        className={warn ? 'et_bloom_warn_field' : undefined}
                      />
                    </p>
                    <button
                      className={
                        'et_bloom_submit_subscription' +
                        (loading ? ' et_bloom_button_text_loading' : '')
                      }
                      data-optin_id={newsletterOptin}
                      data-service="mailchimp"
                      data-list_id={newsletterListId}
                      data-page_id="-1"
                      data-account="Ahwatukee Post 64"
                      data-ip_address="false"
                    >
                      <span
                        className="et_bloom_subscribe_loader"
                        style={loading ? { display: 'block' } : undefined}
                      />
                      <span className="et_bloom_button_text et_bloom_button_text_color_dark">
                        SUBSCRIBE!
                      </span>
                    </button>
                  </div>
                </form>
              )}
              <div
                className={'et_bloom_success_container' + (done ? ' et_bloom_animate_success' : '')}
              >
                <span className="et_bloom_success_checkmark" />
              </div>
              <h2
                ref={thanks}
                tabIndex={-1}
                className={'et_bloom_success_message' + (done ? ' et_bloom_animate_message' : '')}
              >
                You have Successfully Subscribed!
              </h2>
              <div className="et_bloom_form_footer">
                <p>Veterans Helping Veterans</p>
              </div>
            </div>
          </div>
          <span
            className="et_bloom_close_button"
            role="button"
            tabIndex={0}
            aria-label="Close"
            onClick={close}
            onKeyDown={closeWithKey}
          />
        </div>
      </div>
    </div>,
    document.body
  )
}
