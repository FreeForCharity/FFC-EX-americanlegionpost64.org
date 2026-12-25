import { act, render } from '@testing-library/react'
import { WordPressForms } from '@/components/post-64/WordPressForms'

// jsdom never loads the WordPress scripts, so these tests stand in for Forminator:
// they fill the form the way its response does and leave it hidden or shown.
function mount(id = '987530557') {
  document.body.innerHTML = `<div class="post-wordpress-form" data-wordpress-form="${id}"></div>`
  render(<WordPressForms pageId="987525295" />)
  const form = document.querySelector<HTMLFormElement>('form#forminator-module-' + id)
  expect(form).not.toBeNull()
  return form!
}

function fill(form: HTMLFormElement, style: string) {
  form.insertAdjacentHTML('beforeend', '<div class="forminator-row"><input name="name-1" /></div>')
  form.setAttribute('style', style)
}

// Forminator replaces the placeholder with the form it renders.
function replace(placeholder: HTMLFormElement, style: string) {
  const form = document.createElement('form')
  form.id = placeholder.id
  form.className = placeholder.className
  form.innerHTML = '<div class="forminator-row"><input name="name-1" /></div>'
  form.setAttribute('style', style)
  placeholder.replaceWith(form)
  return form
}

const note = () => document.querySelector('.post-form-unavailable')

describe('WordPress forms', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => {
    jest.useRealTimers()
    document.body.innerHTML = ''
    document.head.innerHTML = ''
  })

  it('puts WordPress’s placeholder where the page shows the form', () => {
    const form = mount()
    expect(form.dataset.forminatorRender).toBe('0')
    expect(form.querySelector('.forminator-response-message')).not.toBeNull()
    // The form's own WordPress styles, and the browser defaults this site's reset removes.
    expect(document.querySelector('link[href$="/post-64/forms/987530557.min.css"]')).not.toBeNull()
    expect(document.querySelector('link[href$="/post-64/forms/controls.css"]')).not.toBeNull()
  })

  it('gives the Post’s email when WordPress does not answer', () => {
    mount()
    act(() => jest.advanceTimersByTime(30000))
    expect(note()?.querySelector('a')?.getAttribute('href')).toBe(
      'mailto:Admin@AmericanLegionPost64.org'
    )
  })

  it('says what to send for the Memorial Wall, and only there', () => {
    const text = 'This form could not be loaded. Please try again later, or email '
    mount('987543095')
    act(() => jest.advanceTimersByTime(30000))
    expect(note()!.textContent).toBe(
      text +
        'Admin@AmericanLegionPost64.org with your veteran’s name and branch of service, and the name and mailing address for your poppy.'
    )
    mount('987542841')
    act(() => jest.advanceTimersByTime(30000))
    expect(note()!.textContent).toBe(text + 'Admin@AmericanLegionPost64.org.')
  })

  it('gives the Post’s email when WordPress fills the form but it stays hidden', () => {
    // Forminator keeps the form display:none until every file its response loads arrives.
    fill(mount(), 'display: none;')
    act(() => jest.advanceTimersByTime(30000))
    expect(note()).not.toBeNull()
  })

  it('adds nothing once WordPress shows the form', () => {
    fill(mount(), '')
    act(() => jest.advanceTimersByTime(30000))
    expect(note()).toBeNull()
  })

  it('gives the Post’s email when the form WordPress renders in its place stays hidden', async () => {
    const placeholder = mount()
    await act(async () => {
      replace(placeholder, 'display: none;')
    })
    act(() => jest.advanceTimersByTime(30000))
    expect(note()).not.toBeNull()
  })

  it('takes the note down when a slow WordPress shows the form after it', async () => {
    const placeholder = mount()
    act(() => jest.advanceTimersByTime(30000))
    expect(note()).not.toBeNull()
    let form!: HTMLFormElement
    await act(async () => {
      form = replace(placeholder, 'display: none;')
    })
    expect(note()).not.toBeNull()
    await act(async () => form.setAttribute('style', ''))
    expect(note()).toBeNull()
  })
})

// These tests answer each script the component adds, in turn, and set the globals the
// real WordPress file would set, so the order of loading can be checked.
describe('WordPress editor for the Contact form', () => {
  type Globals = Record<string, unknown> & {
    wp?: { editor?: { getDefaultSettings?: () => { tinymce: { content_css: string } } } }
    tinyMCEPreInit?: { baseURL: string }
  }
  const win = window as unknown as Globals
  const globals = ['jQuery', 'wp', 'tinymce', 'tinyMCEPreInit', 'userSettings', 'ForminatorFront']
  let steps: string[]

  let isolatedAct: (work: () => Promise<void>) => Promise<void>
  let isolatedCleanup: () => void
  let Forms: typeof import('@/components/post-64/WordPressForms')
  let testing: typeof import('@testing-library/react/pure')

  function load(form: string) {
    // A fresh copy of the component (and of React with it) each time, because the
    // component keeps the WordPress files it has loaded.
    jest.isolateModules(() => {
      testing = require('@testing-library/react/pure')
      Forms = require('@/components/post-64/WordPressForms')
    })
    isolatedAct = testing.act as typeof isolatedAct
    isolatedCleanup = testing.cleanup
    return show(form)
  }

  // The next page of the same visit: the component keeps what it has loaded.
  function show(form: string, pageId = '1') {
    document.body.innerHTML = `<div class="post-wordpress-form" data-wordpress-form="${form}"></div>`
    testing.render(<Forms.WordPressForms pageId={pageId} />)
    return Forms.FORMS_BACKEND
  }

  async function answerScripts(failing = '') {
    for (let round = 0; round < 80; round++) {
      await isolatedAct(async () => {})
      const pending = [...document.querySelectorAll('script')].filter((s) => !s.dataset.answered)
      if (!pending.length) return
      for (const script of pending) {
        script.dataset.answered = '1'
        const path = new URL(script.src).pathname
        steps.push(path)
        if (failing && path.endsWith(failing)) {
          script.dispatchEvent(new Event('error'))
          continue
        }
        if (path.endsWith('/jquery.min.js'))
          win.jQuery = () => ({ forminatorLoader: () => steps.push('form requested') })
        if (path.endsWith('/editor.min.js')) win.wp = { ...win.wp, editor: {} }
        if (path.endsWith('/i18n.min.js'))
          win.wp = { ...win.wp, i18n: { setLocaleData: () => undefined } } as Globals['wp']
        if (path.endsWith('/tinymce.min.js'))
          win.tinymce = { addI18n: () => undefined, ScriptLoader: { markDone: () => undefined } }
        script.dispatchEvent(new Event('load'))
      }
    }
  }

  beforeEach(() => {
    steps = []
  })
  afterEach(() => {
    isolatedCleanup()
    document.body.innerHTML = ''
    document.head.innerHTML = ''
    globals.forEach((name) => delete win[name])
  })

  it('loads WordPress’s editor, with its settings, before asking for the Contact form', async () => {
    const backend = load('987530557')
    await answerScripts()
    const requested = steps.indexOf('form requested')
    expect(requested).toBeGreaterThan(steps.indexOf('/wp-admin/js/editor.min.js'))
    expect(requested).toBeGreaterThan(steps.indexOf('/wp-includes/js/tinymce/tinymce.min.js'))
    expect(steps.indexOf('/wp-admin/js/editor.min.js')).toBeGreaterThan(
      steps.indexOf('/wp-includes/js/jquery/jquery.min.js')
    )
    expect(win.tinyMCEPreInit?.baseURL).toBe(backend + '/wp-includes/js/tinymce')
    expect(win.wp?.editor?.getDefaultSettings?.().tinymce.content_css).toContain(
      backend + '/wp-includes/css/dashicons.min.css'
    )
    expect(win.userSettings).toBeDefined()
    expect(
      document.head.querySelector(`link[href="${backend}/wp-includes/css/editor.min.css"]`)
    ).not.toBeNull()
  })

  it('does not load the editor for the Donate form', async () => {
    load('987542841')
    await answerScripts()
    expect(steps).toContain('form requested')
    expect(steps.some((step) => step.includes('tinymce') || step.includes('editor'))).toBe(false)
  })

  it('still asks for the Contact form if an editor file fails', async () => {
    load('987530557')
    await answerScripts('/tinymce.min.js')
    expect(steps).toContain('form requested')
  })

  it('asks again for a WordPress file that failed when the next form page opens', async () => {
    const front = '/wp-content/plugins/forminator/build/front/front.multi.min.js'
    load('987542841')
    await answerScripts(front)
    expect(steps).toContain('/wp-includes/js/jquery/jquery.min.js')
    expect(steps).not.toContain('form requested')
    expect(document.querySelector('.post-form-unavailable')).not.toBeNull()

    // An in-site navigation to the Memorial Wall, without reloading the page.
    isolatedCleanup()
    steps = []
    show('987543095', '2')
    await answerScripts()
    // Only the failed file is requested again; the files that loaded are reused.
    expect(steps).toEqual([front, 'form requested'])
    expect(document.querySelector('.post-form-unavailable')).toBeNull()
  })

  it('asks again for a WordPress stylesheet that failed when the next form page opens', async () => {
    const backend = load('987542841')
    await answerScripts()
    const href =
      backend + '/wp-content/plugins/forminator/assets/forminator-ui/css/forminator-icons.min.css'
    const link = document.head.querySelector(`link[href="${href}"]`)
    expect(link).not.toBeNull()
    link!.dispatchEvent(new Event('error'))
    expect(document.head.querySelector(`link[href="${href}"]`)).toBeNull()

    isolatedCleanup()
    show('987543095', '2')
    await answerScripts()
    expect(document.head.querySelectorAll(`link[href="${href}"]`)).toHaveLength(1)
  })

  it('tries the editor again on the next Contact page after an editor file failed', async () => {
    const tinymce = '/wp-includes/js/tinymce/tinymce.min.js'
    load('987530557')
    await answerScripts(tinymce)
    // This page still gets its form, with a plain Message box.
    expect(steps).toContain('form requested')

    isolatedCleanup()
    steps = []
    show('987530557', '3')
    await answerScripts()
    // The failed editor file and the one after it load now; the rest are reused.
    expect(steps).toEqual([
      tinymce,
      '/wp-includes/js/tinymce/plugins/compat3x/plugin.min.js',
      'form requested',
    ])
    expect(win.tinymce).toBeDefined()
  })

  it('shares each WordPress file between forms that load at the same time', async () => {
    load('987542841')
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div class="post-wordpress-form" data-wordpress-form="987543095"></div>'
    )
    testing.render(<Forms.WordPressForms pageId="2" />)
    await answerScripts()
    const files = steps.filter((step) => step.startsWith('/'))
    expect(files).toContain('/wp-includes/js/jquery/jquery.min.js')
    expect(new Set(files).size).toBe(files.length)
    expect(steps).toContain('form requested')
  })
})
