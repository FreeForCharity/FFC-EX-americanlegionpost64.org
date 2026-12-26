import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Issue #13: the Post's WordPress forms move to the Post's own Zeffy, as named in
// src/data/post-64/zeffy-campaigns.json. Donate and Memorial Wall each embed their
// own Zeffy donation form once the Post has made and approved it; neither exists
// yet. Contact Us links to the Post's Zeffy page, whose "Contact us" button sends
// the Post a message. Until a form is named there, its page says so plainly and
// gives the ways that work now (docs/post-64-zeffy.md).
export const zeffyForms = {
  donate: {
    wordpressForm: '987542841',
    title: 'American Legion Post 64 donation form on Zeffy',
    link: 'Open the donation form on Zeffy',
  },
  memorial: {
    wordpressForm: '987543095',
    title: 'Memorial Wall form on Zeffy',
    link: 'Open the Memorial Wall form on Zeffy',
  },
  contact: {
    wordpressForm: '987530557',
    title: 'Post 64 on Zeffy',
    link: 'Message Post 64 on Zeffy',
  },
} as const

export type ZeffyForm = keyof typeof zeffyForms
export type ZeffyCampaign = { slug: string; height?: number }
export type ZeffyCampaigns = Partial<Record<ZeffyForm, ZeffyCampaign>>

// Campaigns for one purpose, never general giving or the Memorial Wall: the Peter
// H. Meier memorial, the Post's Spring Fling and Free For Charity's own endowment
// fund. The Post's Zeffy page sends its Donate button to Spring Fling, but that
// form requires an answer to "ITEM PURCHASED" and has no place for a veteran's name.
export const otherCampaigns = [
  'in-the-remembrance-of-peter-h-meier',
  'spring-fling-3',
  'free-for-charity-endowment-fund',
]

const postEmail = 'Admin@AmericanLegionPost64.org'
const defaultHeight = 1200
const byCheck = '<a href="/donate/#check">give by check</a>'

function fail(problem: string): never {
  throw new Error('Zeffy campaigns: ' + problem)
}

// Accepts only a campaign's slug from Zeffy's own addresses
// (https://www.zeffy.com/en-US/donation-form/<slug>), never a full address, so a
// campaign cannot point anywhere but Zeffy, and never one of otherCampaigns. Donate
// and Memorial Wall must differ: only the Memorial Wall's own form asks for the
// veteran's name and branch, and where to mail the poppy.
// The fictional test campaigns (fixture-…) are accepted only in a test build.
export function zeffyCampaigns(value: unknown, testBuild = false): ZeffyCampaigns {
  if (typeof value !== 'object' || value === null || Array.isArray(value))
    fail('expected an object')
  const campaigns: ZeffyCampaigns = {}
  for (const [form, campaign] of Object.entries(value)) {
    if (!Object.hasOwn(zeffyForms, form)) fail('unknown form "' + form + '"')
    if (typeof campaign !== 'object' || campaign === null || Array.isArray(campaign))
      fail(form + ' must be an object')
    const { slug, height, ...rest } = campaign as Record<string, unknown>
    if (Object.keys(rest).length) fail(form + ' has unknown fields')
    if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
      fail(form + ' needs the campaign slug from its Zeffy address')
    // Zeffy numbers each year's Spring Fling (spring-fling-3), so refuse them all.
    if (otherCampaigns.includes(slug) || /^spring-fling\b/.test(slug))
      fail(form + ' cannot use the ' + slug + ' campaign')
    if (form === 'contact' && height !== undefined) fail('contact has no height')
    if (!testBuild && slug.startsWith('fixture-'))
      fail(form + ' uses a fictional test campaign outside a test build')
    if (
      height !== undefined &&
      (typeof height !== 'number' || !Number.isInteger(height) || height < 400 || height > 4000)
    )
      fail(form + ' height must be a whole number from 400 to 4000')
    campaigns[form as ZeffyForm] = height === undefined ? { slug } : { slug, height }
  }
  if (campaigns.donate && campaigns.donate.slug === campaigns.memorial?.slug)
    fail('Donate and Memorial Wall must be different campaigns')
  return campaigns
}

// The Post's campaigns. A test build can name a file of fictional
// campaigns in POST64_ZEFFY_CAMPAIGNS (scripts/test-post-64-fixtures.sh).
export function loadZeffyCampaigns() {
  const test = process.env.POST64_ZEFFY_CAMPAIGNS
  const file = test || 'src/data/post-64/zeffy-campaigns.json'
  return zeffyCampaigns(JSON.parse(readFileSync(join(process.cwd(), file), 'utf8')), Boolean(test))
}

const emailLink = '<a href="mailto:' + postEmail + '">' + postEmail + '</a>'

// The form in its original place, and a plain link and the Post's email under it
// for when the embedded form does not appear. Contact Us is a link to the Post's
// Zeffy page, where "Contact us" opens Zeffy's message form.
export function zeffyEmbed(form: ZeffyForm, { slug, height = defaultHeight }: ZeffyCampaign) {
  const { title, link } = zeffyForms[form]
  if (form === 'contact')
    return (
      '<div class="post-zeffy-form" data-zeffy-form="contact"><p class="post-zeffy-fallback">' +
      '<a href="https://www.zeffy.com/en-US/organizations/' +
      slug +
      '">' +
      link +
      '</a> (choose “Contact us” there), or email ' +
      emailLink +
      '.</p></div>'
    )
  return (
    '<div class="post-zeffy-form" data-zeffy-form="' +
    form +
    '"><iframe src="https://www.zeffy.com/embed/donation-form/' +
    slug +
    '" title="' +
    title +
    '" width="100%" height="' +
    height +
    '" loading="lazy"></iframe><p class="post-zeffy-fallback">Form not showing? ' +
    '<a href="https://www.zeffy.com/en-US/donation-form/' +
    slug +
    '">' +
    link +
    '</a>, or email <a href="mailto:' +
    postEmail +
    '">' +
    postEmail +
    '</a>.</p></div>'
  )
}

// A form with no Zeffy campaign yet: say so, and give only ways that work now. It is
// part of the page itself, so it needs no script and no request to anyone.
const pending: Record<ZeffyForm, string> = {
  donate:
    'Online donations aren’t open on this page yet. Until they are, you can ' +
    byCheck +
    ' or email ' +
    emailLink +
    '.',
  memorial:
    'The Memorial Wall form isn’t open on this page yet. To honor a veteran now, email ' +
    emailLink +
    ' with your veteran’s name and branch of service, and the name and mailing address for ' +
    'your poppy. For the donation, you can ' +
    byCheck +
    '.',
  contact: 'To reach the Post, email ' + emailLink + '.',
}

export function pendingForm(form: ZeffyForm) {
  return (
    '<div class="post-zeffy-form post-form-pending" data-pending-form="' +
    form +
    '"><p>' +
    pending[form] +
    '</p></div>'
  )
}

export function formHtml(form: ZeffyForm, campaigns: ZeffyCampaigns) {
  const campaign = campaigns[form]
  return campaign ? zeffyEmbed(form, campaign) : pendingForm(form)
}

// Puts each confirmed campaign, or its pending note, where WordPress shows the form.
export function withZeffyForms(article: string, campaigns: ZeffyCampaigns) {
  let output = article
  for (const form of Object.keys(zeffyForms) as ZeffyForm[]) {
    const placeholder =
      '<div class="post-wordpress-form" data-wordpress-form="' +
      zeffyForms[form].wordpressForm +
      '"></div>'
    output = output.split(placeholder).join(formHtml(form, campaigns))
  }
  return output
}
