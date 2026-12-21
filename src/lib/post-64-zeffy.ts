import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Issue #13: Donate and Memorial Wall move from the Post's WordPress forms to the
// Post's own Zeffy campaigns. A form moves only after the Post has confirmed its
// campaign and src/data/post-64/zeffy-campaigns.json names it. Until then its page
// keeps the WordPress form. Contact Us stays on WordPress: no Zeffy form type has
// been confirmed as a contact form (docs/post-64-zeffy.md).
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
} as const

export type ZeffyForm = keyof typeof zeffyForms
export type ZeffyCampaign = { slug: string; height?: number }
export type ZeffyCampaigns = Partial<Record<ZeffyForm, ZeffyCampaign>>

// Campaigns the site already links for their own purpose. None of them is the
// general fund or the Memorial Wall.
export const otherCampaigns = [
  'in-the-remembrance-of-peter-h-meier',
  'spring-fling-3',
  'free-for-charity-endowment-fund',
]

const postEmail = 'Admin@AmericanLegionPost64.org'
const defaultHeight = 1200

function fail(problem: string): never {
  throw new Error('Zeffy campaigns: ' + problem)
}

// Accepts only a campaign's slug from Zeffy's own addresses
// (https://www.zeffy.com/en-US/donation-form/<slug>), never a full address, so a
// campaign cannot point anywhere but Zeffy. Donate and Memorial Wall must be two
// different campaigns, and neither may be a campaign the site links elsewhere.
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
    if (otherCampaigns.includes(slug)) fail(form + ' cannot use the ' + slug + ' campaign')
    if (!testBuild && slug.startsWith('fixture-'))
      fail(form + ' uses a fictional test campaign outside a test build')
    if (
      height !== undefined &&
      (typeof height !== 'number' || !Number.isInteger(height) || height < 400 || height > 4000)
    )
      fail(form + ' height must be a whole number from 400 to 4000')
    campaigns[form as ZeffyForm] = height === undefined ? { slug } : { slug, height }
  }
  if (campaigns.donate && campaigns.memorial && campaigns.donate.slug === campaigns.memorial.slug)
    fail('Donate and Memorial Wall must be different campaigns')
  return campaigns
}

// The Post's confirmed campaigns. A test build can name a file of fictional
// campaigns in POST64_ZEFFY_CAMPAIGNS (scripts/test-post-64-fixtures.sh).
export function loadZeffyCampaigns() {
  const test = process.env.POST64_ZEFFY_CAMPAIGNS
  const file = test || 'src/data/post-64/zeffy-campaigns.json'
  return zeffyCampaigns(JSON.parse(readFileSync(join(process.cwd(), file), 'utf8')), Boolean(test))
}

// The form in its original place, and a plain link and the Post's email under it
// for when the embedded form does not appear.
export function zeffyEmbed(form: ZeffyForm, { slug, height = defaultHeight }: ZeffyCampaign) {
  const { title, link } = zeffyForms[form]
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

// Puts each confirmed campaign where its page shows the WordPress form.
export function withZeffyForms(article: string, campaigns: ZeffyCampaigns) {
  let output = article
  for (const [form, campaign] of Object.entries(campaigns) as [ZeffyForm, ZeffyCampaign][]) {
    const placeholder =
      '<div class="post-wordpress-form" data-wordpress-form="' +
      zeffyForms[form].wordpressForm +
      '"></div>'
    output = output.split(placeholder).join(zeffyEmbed(form, campaign))
  }
  return output
}
