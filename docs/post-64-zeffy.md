# Post 64 forms and Zeffy

On [the migration checklist](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/issues/13#issuecomment-7898193305), the Post asked to move the Donate, Memorial Wall and Contact Us forms from WordPress to Zeffy. The Post's own Zeffy is [American Legion on Zeffy](https://www.zeffy.com/en-US/organizations/american-legion-23), which lists americanlegionpost64.org as its website.

| Form          | Page                        | On the site now                                                                                                                                                                                 | Still needed                                |
| ------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| Contact Us    | `/who-we-are/contact-us/`   | A link to the Post's Zeffy page, whose "Contact us" button opens Zeffy's message form (email and message). Also on every page that carried the WordPress contact form and the Who We Are dialog | Nothing                                     |
| Donate        | `/support-veterans/donate/` | The WordPress form                                                                                                                                                                              | A general donation form on the Post's Zeffy |
| Memorial Wall | `/memorial-wall/`           | The WordPress form                                                                                                                                                                              | A Memorial Wall form on the Post's Zeffy    |

The Peter H. Meier memorial keeps its own campaign, and Spring Fling keeps its own link on `/spring-fling/`.

## Why Donate and Memorial Wall wait

On December 22, 2026 the Post's Zeffy page listed two donation forms: Spring Fling (`spring-fling-3`) and the Peter H. Meier memorial. Its Donate button opens Spring Fling. That form is titled "Spring Fling", counts toward that event's goal and requires an answer to "ITEM PURCHASED". A general gift made there would be recorded as a Spring Fling purchase. A Memorial Wall gift made there would reach the Post without the veteran's name, the branch of service or the address for the poppy that the page promises. The build refuses Spring Fling for both forms.

## What the Post sets up in Zeffy

1. **Donate:** a general donation form. The WordPress form asks for the donor's name, email, phone and address, an amount (\$10, \$20, \$50, \$100 or another from \$1 to \$2,500) and whether the gift repeats.
2. **Memorial Wall:** a second donation form, used only for the Memorial Wall, with these [custom questions](https://support.zeffy.com/custom-questions-and-custom-contact-fields-9ai9s):
   - the veteran's prefix, first name (required), middle name and last name (required);
   - branch of service (required): US Army, US Marines, US Navy, US Air Force, Coast Guard or US Space Force;
   - the name and full mailing address for the poppy (required).

   The WordPress form offers \$1 to \$5 or another amount up to \$2,500, and an annual repeat.

Then the Post sends the address of each form, and confirms that each belongs to its own Zeffy account and pays into its own bank account.

## How the site picks a form

`src/data/post-64/zeffy-campaigns.json` names each form's Zeffy address. With all three in place it reads:

```json
{
  "donate": { "slug": "<general donation form>" },
  "memorial": { "slug": "<Memorial Wall form>", "height": 1500 },
  "contact": { "slug": "american-legion-23" }
}
```

`donate` and `memorial` take a donation form's slug, the last part of `https://www.zeffy.com/en-US/donation-form/<slug>`, and an optional `height` (400 to 4,000 pixels, 1,200 by default). `contact` takes the Post's Zeffy page slug, the last part of `https://www.zeffy.com/en-US/organizations/<slug>`. Each form switches on its own.

Three tests record that Donate and Memorial Wall are still on WordPress: `__tests__/lib/post-64-zeffy.test.ts`, `tests/migration.spec.ts` and `tests/post-64-forms.spec.ts`. Update them when a form is named.

The build stops on an unknown form, a full address instead of a slug, one form used for both Donate and Memorial Wall, a campaign with another purpose (Peter H. Meier, Spring Fling, the Free For Charity endowment), or a fictional test campaign. It cannot see what a Zeffy form asks, so check the Memorial Wall questions on the form itself before naming it.

Under each embedded form are a link to the same form on Zeffy and the Post's email, for when the embed does not appear.

`bash scripts/test-post-64-fixtures.sh` builds the site with the fictional campaigns in `tests/fixtures/post-64-zeffy-campaigns.json` and checks Donate and Memorial Wall at the root and at the Pages project path. It answers every request for the fictional campaigns itself and blocks every other outside request, so it says nothing about the real forms. CI does not run it.

## A form that is still on WordPress

WordPress renders its forms only for a page served from `https://americanlegionpost64.org`. Anywhere else (a local preview, `staging.americanlegionpost64.org` or `github.io`), and on GitHub Pages after the domain moves, the page shows a note with the Post's email instead. With JavaScript off there is no form and no note, as on WordPress. On the Memorial Wall the note also asks for the veteran's name and branch and the mailing address for the poppy. `tests/smoke/post-64-giving.spec.ts` fails on the Post's own domain while either form is missing. So the domain should not move until both forms above are named, unless the paths listed in `src/components/post-64/WordPressForms.tsx` still reach WordPress.

Past WordPress entries stay in WordPress. Nothing is imported.
