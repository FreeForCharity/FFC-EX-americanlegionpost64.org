# Post 64 forms and Zeffy

On [the migration checklist](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/issues/13#issuecomment-7898193305), the Post asked to move the Donate, Memorial Wall and Contact Us forms from WordPress to Zeffy. The site now uses the Post's own Zeffy, [American Legion on Zeffy](https://www.zeffy.com/en-US/organizations/american-legion-23), which lists americanlegionpost64.org as its website.

| Form          | Page                        | On the site now                                                                                                                                                                                 |
| ------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Donate        | `/support-veterans/donate/` | The Post's general donation form (`spring-fling-3`), embedded. The Post's Zeffy page uses this form for its Donate button.                                                                      |
| Memorial Wall | `/memorial-wall/`           | The same general donation form, embedded                                                                                                                                                        |
| Contact Us    | `/who-we-are/contact-us/`   | A link to the Post's Zeffy page, whose "Contact us" button opens Zeffy's message form (email and message). Also on every page that carried the WordPress contact form and the Who We Are dialog |

The Peter H. Meier memorial keeps its own campaign. No page loads anything from the Post's WordPress.

## What changes for the Post

- Donations, receipts and messages arrive in the Post's Zeffy, and the money in its payout account.
- The WordPress Memorial Wall form asked for the service member's prefix, name and branch. The general donation form does not.
- Past WordPress entries stay in WordPress. Nothing is imported.

## The WordPress forms

From the forms' public definitions, saved on December 17, 2026. Required fields are marked \*.

- **Donate (Forminator 987542841):** first name\*, last name, email\* and confirmation\*, phone\*, street address\*, apartment, city\*, state\*, ZIP\*, country; amount \$10, \$20, \$50, \$100 or another amount from \$1 to \$2,500\*; card through Stripe or PayPal; recurring donation yes or no\*; consent\*.
- **Memorial Wall (Forminator 987543095):** the service member's prefix, first name\*, middle name and last name\*; branch of service\*; amount \$1 to \$5 or another amount up to \$2,500\*; the donor's details as on Donate; card through Stripe or PayPal; annual recurring donation yes or no\*; consent\*.
- **Contact Us (Forminator 987530557):** first name\*, last name\*, email\* and confirmation\*, phone\*, message\* (up to 800 characters).

## How the site picks a form

`src/data/post-64/zeffy-campaigns.json` names each form's Zeffy address:

```json
{
  "donate": { "slug": "spring-fling-3" },
  "memorial": { "slug": "spring-fling-3" },
  "contact": { "slug": "american-legion-23" }
}
```

`donate` and `memorial` take a donation form's slug, the last part of `https://www.zeffy.com/en-US/donation-form/<slug>`, and an optional `height` (400 to 4,000 pixels, 1,200 by default). `contact` takes the Post's Zeffy page slug, the last part of `https://www.zeffy.com/en-US/organizations/<slug>`. A form left out keeps its WordPress form. The build stops on an unknown form, a full address instead of a slug, the Peter H. Meier or Free For Charity endowment campaign, or a fictional test campaign.

Under each embedded form are a link to the same form on Zeffy and the Post's email, for when the embed does not appear.

`bash scripts/test-post-64-fixtures.sh` builds the site with the fictional campaigns in `tests/fixtures/post-64-zeffy-campaigns.json` and checks Donate and Memorial Wall at the root and at the Pages project path. It answers every request for the fictional campaigns itself and blocks every other outside request. CI does not run it.
