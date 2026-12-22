'use client'

import { useEffect } from 'react'
import { assetPath } from '@/lib/assetPath'
import front from '@/data/post-64/forminator-front.json'
import editor from '@/data/post-64/wordpress-editor.json'

// The Post's Donate, Memorial Wall and Contact forms are Forminator forms run by
// the Post's WordPress site. WordPress keeps their fields, entries, notification
// emails and the Stripe and PayPal accounts. Each page marks where WordPress shows
// a form (data-wordpress-form); this loader puts WordPress's own empty placeholder
// there and asks WordPress to render the form into it, the same way the WordPress
// page does (Forminator's "load form with AJAX"). A form named in
// src/data/post-64/zeffy-campaigns.json shows the Post's Zeffy instead and no longer
// loads this (src/lib/post-64-zeffy.ts). Contact Us is; Donate and Memorial Wall
// wait for the Post's own Zeffy forms.
//
// For a form still here when the domain moves to GitHub Pages, these paths on this
// origin must reach WordPress: /wp-admin/admin-ajax.php, /wp-admin/js/editor.min.js,
// /wp-content/plugins/forminator/, /wp-content/plugins/forminator-addons-geolocation/
// (every form's response loads its script) and /wp-includes/ (jQuery and the
// editor). If WordPress moves to another host instead, change FORMS_BACKEND to that
// host and allow this site's origin in WordPress.
export const FORMS_BACKEND = 'https://americanlegionpost64.org'

const plugin = '/wp-content/plugins/forminator/assets/'
const styles = [
  'forminator-ui/css/forminator-icons.min.css',
  'forminator-ui/css/src/forminator-utilities.min.css',
  'forminator-ui/css/src/grid/forminator-grid.enclosed.min.css',
  'forminator-ui/css/src/form/forminator-form-flat.base.min.css',
  'forminator-ui/css/src/form/forminator-form-flat.full.min.css',
  'forminator-ui/css/src/form/forminator-form-default.base.min.css',
  'forminator-ui/css/src/form/forminator-form-default.select2.min.css',
  'forminator-ui/css/src/form/forminator-form-default.full.min.css',
  'css/intlTelInput.min.css',
].map((path) => plugin + path)
const scripts = [
  '/wp-includes/js/jquery/jquery.min.js',
  '/wp-includes/js/jquery/jquery-migrate.min.js',
  plugin + 'js/library/jquery.validate.min.js',
  plugin + 'forminator-ui/js/forminator-form.min.js',
  plugin + 'forminator-ui/js/select2.full.min.js',
  plugin + 'js/library/dompurify.min.js',
  '/wp-content/plugins/forminator/build/front/front.multi.min.js',
]

// The only forms the Post's pages embed: Donate, Memorial Wall and Contact.
export const wordpressForms = ['987542841', '987543095', '987530557']

// The Contact form's Message box is WordPress's editor, with Visual and Code tabs.
// The form's response turns the box into the editor only if the page already has
// WordPress's editor, so load it first, in the WordPress page's order and with its
// settings. Without it the box stays a plain text box and the form still works.
const editorForms = ['987530557']
const editorStyles = [
  '/wp-includes/css/dashicons.min.css',
  '/wp-includes/css/buttons.min.css',
  '/wp-includes/css/editor.min.css',
]
const tinymce = '/wp-includes/js/tinymce'
type EditorWindow = Window & {
  wp?: {
    editor?: object & { getDefaultSettings?: () => object }
    oldEditor?: object
    i18n?: { setLocaleData: (data: object) => void }
  }
  tinymce?: {
    addI18n: (lang: string, strings: object) => void
    ScriptLoader: { markDone: (url: string) => void }
  }
  [name: string]: unknown
}
const editorSteps: (string | ((win: EditorWindow) => void))[] = [
  (win) => {
    win.userSettings = editor.userSettings
    win.quicktagsL10n = editor.quicktagsL10n
    win.wpLinkL10n = editor.wpLinkL10n
  },
  '/wp-includes/js/utils.min.js',
  '/wp-admin/js/editor.min.js',
  (win) => {
    win.wp!.oldEditor = win.wp!.editor
  },
  '/wp-includes/js/quicktags.min.js',
  '/wp-includes/js/dist/dom-ready.min.js',
  '/wp-includes/js/dist/hooks.min.js',
  '/wp-includes/js/dist/i18n.min.js',
  (win) => win.wp!.i18n!.setLocaleData(editor.localeData),
  '/wp-includes/js/dist/a11y.min.js',
  '/wp-includes/js/wplink.min.js',
  '/wp-includes/js/jquery/ui/core.min.js',
  '/wp-includes/js/jquery/ui/menu.min.js',
  '/wp-includes/js/jquery/ui/autocomplete.min.js',
  '/wp-includes/js/underscore.min.js',
  '/wp-includes/js/shortcode.min.js',
  (win) => {
    const settings = editor.defaultSettings
    const contentCss = settings.tinymce.content_css.split(',').map((path) => FORMS_BACKEND + path)
    win.wp!.editor!.getDefaultSettings = () => ({
      ...settings,
      tinymce: { ...settings.tinymce, content_css: contentCss.join(',') },
    })
    win.tinyMCEPreInit = {
      baseURL: FORMS_BACKEND + tinymce,
      suffix: '.min',
      mceInit: {},
      qtInit: {},
      load_ext(url: string, lang: string) {
        win.tinymce!.ScriptLoader.markDone(url + '/langs/' + lang + '.js')
        win.tinymce!.ScriptLoader.markDone(url + '/langs/' + lang + '_dlg.js')
      },
    }
  },
  tinymce + '/tinymce.min.js',
  tinymce + '/plugins/compat3x/plugin.min.js',
  (win) => {
    win.tinymce!.addI18n('en', editor.tinymceStrings)
    win.tinymce!.ScriptLoader.markDone(FORMS_BACKEND + tinymce + '/langs/en.js')
  },
]

// Published on the Contact page; shown only if WordPress doesn't answer.
const postEmail = 'Admin@AmericanLegionPost64.org'
const waitMs = 30000
// What the Memorial Wall form asks for, so an email can stand in for it.
const memorialForm = '987543095'
const memorialDetails =
  ' with your veteran’s name and branch of service, and the name and mailing address for your poppy'

type Loader = { forminatorLoader: (config: object) => void }
type Forminator = Window & { jQuery?: (form: Element) => Loader; ForminatorFront?: object }

let backend: Promise<void> | undefined
let wordpressEditor: Promise<void> | undefined
// Each WordPress file is requested once while it loads or after it has loaded. A
// file that fails is forgotten, so a later form can ask for it again.
const scriptLoads = new Map<string, Promise<void>>()

function addStyle(href: string) {
  if (document.querySelector('link[href="' + href + '"]')) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = href
  // A stylesheet that fails is taken out, so the next form page asks for it again.
  link.onerror = () => link.remove()
  document.head.append(link)
}

function addScript(src: string) {
  const loading = scriptLoads.get(src)
  if (loading) return loading
  const load = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = false
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      scriptLoads.delete(src)
      reject(new Error('Could not load ' + src))
    }
    document.body.append(script)
  })
  scriptLoads.set(src, load)
  return load
}

function loadBackend() {
  const win = window as Forminator
  win.ForminatorFront = {
    ...front,
    ajaxUrl: FORMS_BACKEND + front.ajaxUrl,
    cform: {
      ...front.cform,
      intlTelInput_utils_script: FORMS_BACKEND + front.cform.intlTelInput_utils_script,
    },
  }
  styles.forEach((path) => addStyle(FORMS_BACKEND + path))
  if (!backend) {
    // Pages share one load while it runs or once it has finished. After a failure
    // the next form page starts again, reusing the files that did load.
    const load: Promise<void> = scripts
      .reduce(
        (previous, path) => previous.then(() => addScript(FORMS_BACKEND + path)),
        Promise.resolve()
      )
      .catch((error: unknown) => {
        if (backend === load) backend = undefined
        throw error
      })
    backend = load
  }
  return backend
}

async function runEditorSteps(win: EditorWindow) {
  for (const step of editorSteps) {
    if (typeof step === 'string') await addScript(FORMS_BACKEND + step)
    else step(win)
  }
}

function loadEditor() {
  editorStyles.forEach((path) => addStyle(FORMS_BACKEND + path))
  if (!wordpressEditor) {
    // If an editor file fails, this page's Message box stays a plain text box and
    // the form still works; the next Contact form page tries the editor again.
    const load: Promise<void> = runEditorSteps(window as unknown as EditorWindow).catch(() => {
      if (wordpressEditor === load) wordpressEditor = undefined
    })
    wordpressEditor = load
  }
  return wordpressEditor
}

function rendered(form: Element) {
  return form.querySelector('.forminator-row, .forminator-field') !== null
}

function formId(form: HTMLFormElement) {
  return form.id.replace('forminator-module-', '')
}

// Forminator keeps a form hidden until every file its response asks for has loaded.
function shown(form: HTMLFormElement) {
  return rendered(form) && form.style.display !== 'none'
}

// Forminator replaces the placeholder form with the form it renders, so look the form
// up in its spot each time rather than keeping the placeholder.
function currentForm(spot: Element) {
  return spot.querySelector<HTMLFormElement>('form.forminator-custom-form')
}

function unavailable(spot: HTMLElement) {
  const form = currentForm(spot)
  if ((form && shown(form)) || spot.querySelector('.post-form-unavailable')) return
  const note = document.createElement('p')
  note.className = 'post-form-unavailable'
  note.setAttribute('role', 'status')
  note.append('This form could not be loaded. Please try again later, or email ')
  const mail = document.createElement('a')
  mail.href = 'mailto:' + postEmail
  mail.textContent = postEmail
  note.append(mail, (spot.dataset.wordpressForm === memorialForm ? memorialDetails : '') + '.')
  if (form) form.after(note)
  else spot.append(note)
}

export function WordPressForms({ pageId }: { pageId: string }) {
  useEffect(() => {
    // WordPress numbers each copy of the same form on a page; archives can repeat one.
    const copies = new Map<string, number>()
    const forms: HTMLFormElement[] = []
    const spots: HTMLElement[] = []
    for (const spot of document.querySelectorAll<HTMLElement>('[data-wordpress-form]')) {
      const id = spot.dataset.wordpressForm ?? ''
      if (!wordpressForms.includes(id)) continue
      const count = copies.get(id) ?? 0
      copies.set(id, count + 1)
      let form = spot.querySelector<HTMLFormElement>('form.forminator-custom-form')
      if (!form) {
        form = document.createElement('form')
        form.id = 'forminator-module-' + id
        form.className = 'forminator-custom-form forminator-custom-form-' + id
        form.method = 'post'
        const response = document.createElement('div')
        response.setAttribute('role', 'alert')
        response.setAttribute('aria-live', 'polite')
        response.setAttribute('aria-hidden', 'true')
        response.className = 'forminator-response-message forminator-error'
        form.append(response)
        spot.append(form)
      }
      form.dataset.forminatorRender = String(count)
      forms.push(form)
      spots.push(spot)
      addStyle(assetPath('/post-64/forms/' + id + '.min.css'))
    }
    if (!forms.length) return
    addStyle(assetPath('/post-64/forms/controls.css'))
    let active = true
    const timer = window.setTimeout(() => spots.forEach(unavailable), waitMs)
    // On a slow connection WordPress can answer after the note went up. Take the note
    // down once Forminator shows the form, so a working form never carries it.
    const observers = spots.map((spot) => {
      const observer = new MutationObserver(() => {
        const form = currentForm(spot)
        if (!form || !shown(form)) return
        spot.querySelector('.post-form-unavailable')?.remove()
        observer.disconnect()
      })
      observer.observe(spot, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['style'],
      })
      return observer
    })
    loadBackend()
      .then(() =>
        forms.some((form) => editorForms.includes(formId(form))) ? loadEditor() : undefined
      )
      .then(() => {
        if (!active) return
        const $ = (window as Forminator).jQuery!
        for (const form of forms) {
          if (rendered(form)) continue
          $(form).forminatorLoader({
            action: 'forminator_load_form',
            type: 'forminator_forms',
            id: formId(form),
            render_id: Number(form.dataset.forminatorRender),
            is_preview: false,
            preview_data: [],
            last_submit_data: [],
            last_submit_json: '[]',
            nonce: '',
            extra: {
              page_id: pageId,
              referer_url: document.referrer,
              _wp_http_referer: location.pathname,
            },
          })
        }
      })
      .catch(() => {
        if (active) spots.forEach(unavailable)
      })
    return () => {
      active = false
      window.clearTimeout(timer)
      observers.forEach((observer) => observer.disconnect())
    }
  }, [pageId])
  return null
}
