# Post 64 forms and Zeffy

On [the migration checklist](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/issues/13#issuecomment-7898193305), the Post asked to move the Donate, Memorial Wall and Contact Us forms from WordPress to Zeffy. The Post's WordPress forms stay live until the Post has checked each replacement.

The site can show a Post-confirmed Zeffy campaign in place of the Donate or Memorial Wall form. No campaign has been confirmed yet, so `src/data/post-64/zeffy-campaigns.json` is empty and every form is still the WordPress form. Contact Us has no confirmed Zeffy replacement.

## The forms today

The field lists come from the forms' public definitions, saved on December 17, 2026. No entries, submissions or donor records were read. Required fields are marked \*.

| Form                                 | Page                        | Also on                                                                                                                                                                                                                                                             | Purpose                                    |
| ------------------------------------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Donate (Forminator 987542841)        | `/support-veterans/donate/` | None                                                                                                                                                                                                                                                                | A general gift to the Post                 |
| Memorial Wall (Forminator 987543095) | `/memorial-wall/`           | None                                                                                                                                                                                                                                                                | A gift in memory of a named service member |
| Contact Us (Forminator 987530557)    | `/who-we-are/contact-us/`   | Membership, Meet Our Members, Renew Your Membership, What We Do, Legislative Priorities, Helping You Access VA Healthcare, Post Resources, Monthly Meetings, Quarterly Phoenix Street Cleaning, the newsletter page, the Programs archive and the Who We Are dialog | A message to the Post, with no payment     |

- **Donate:** first name\*, last name, email\* and confirmation\*, phone\*, street address\*, apartment, city\*, state\*, ZIP\*, country; amount \$10, \$20, \$50, \$100 or another amount from \$1 to \$2,500\*; card through Stripe or PayPal; recurring donation yes or no\*; consent\* ("Confirm that all information provided is accurate and consent to process the donation.").
- **Memorial Wall:** the service member's prefix, first name\*, middle name and last name\*; branch of service\* (US Army, US Marines, US Navy, US Air Force, Coast Guard, US Space Force); amount \$1, \$2, \$3, \$4, \$5 or another amount from \$1 to \$2,500\*; the donor's first name\*, last name\*, email\* and confirmation\*, phone\* and address (as on Donate); card through Stripe or PayPal; annual recurring donation yes or no\*; the same consent\*.
- **Contact Us:** first name\*, last name\*, email\* and confirmation\*, phone\*, message\* (up to 800 characters).

WordPress keeps the entries and sends the notification emails for all three forms. Donate and Memorial Wall payments go to the Post's Stripe and PayPal accounts. Who receives the notifications, and what a visitor sees after submitting, are set in the Post's WordPress administration. They are not part of the public form definitions, so they must be read there before cutover.

## What Zeffy offers

From Zeffy's help center, read on December 21, 2026:

- A campaign's **Share** page gives its link and its embed code. The site embeds `https://www.zeffy.com/embed/donation-form/<slug>`, the same form of address as the Peter H. Meier memorial embed already on the site.
- [Custom questions](https://support.zeffy.com/custom-questions-and-custom-contact-fields-9ai9s) can be short answer, single select, multi-select, checkbox, email, telephone or date, and each can be required. Name, email, and country and state are asked by default, and a full address can be turned on. No paragraph or long-text question is listed.
- [Notifications](https://support.zeffy.com/notifications-for-new-payments-92aub) are set per campaign (Advanced settings, Manage collaborators, "Notifications only - for this campaign"). The address does not need access to the account. The article covers new payments and transactions only.
- Zeffy has no contact form. Its [newsletter sign-up form](https://support.zeffy.com/how-to-create-an-email-sign-up-form-in-zeffy) adds each person to the Post's contact lists. Its [volunteer workaround](https://support.zeffy.com/create-a-volunteering-opportunity-and-receive-volunteer-registrations-3ykgh) is a free event registration with a thank-you email. Neither is a confirmed way to deliver a message to the Post's inbox, so neither is used for Contact Us.

## Proposed replacements

| Form           | Zeffy campaign                                               | Questions to add in Zeffy                                                                                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Donate         | The Post's own general-fund donation form                    | Full address on; phone (telephone, required); the consent statement (checkbox, required); the recurring choice the Post offers                                                                                                                                    |
| Memorial Wall  | A second Post donation form, used only for the Memorial Wall | Service member prefix (single select), first, middle and last name (short answer; first and last required), branch of service (single select, required); donor phone; full address; the consent statement; the amounts and annual recurring choice the Post wants |
| Peter H. Meier | Unchanged: its own memorial campaign                         | None. It is never the general fund or the Memorial Wall.                                                                                                                                                                                                          |
| Contact Us     | None until the Post decides                                  | Stays on WordPress                                                                                                                                                                                                                                                |

## How the site switches a form

Name the campaign in `src/data/post-64/zeffy-campaigns.json`. The slug is the last part of the campaign's address, `https://www.zeffy.com/en-US/donation-form/<slug>`. `height` is optional (400 to 4,000 pixels, 1,200 by default); set it so the embedded form needs no inner scroll bar.

```json
{
  "donate": { "slug": "<general fund slug>" },
  "memorial": { "slug": "<Memorial Wall slug>", "height": 1500 }
}
```

The build puts the campaign in the WordPress form's place on that page. Under it are a link to the same campaign on Zeffy and the Post's email, for when the embed does not appear. That page then loads nothing from WordPress. Each form switches on its own. The build stops on an unknown form, a full address instead of a slug, the same campaign for both forms, a campaign the site already links elsewhere (Peter H. Meier, Spring Fling and the Free For Charity endowment fund), or one of the fictional test campaigns.

`bash scripts/test-post-64-fixtures.sh` builds the site with the fictional campaigns in `tests/fixtures/post-64-zeffy-campaigns.json`. It checks both pages at the root and at the Pages project path: the right campaign on each page, phone widths, keyboard order, the frame's name, a readable fallback without JavaScript or Zeffy, and an in-site visit to Donate from the menu. The test answers every request for the fictional campaigns itself and blocks every other outside request. The script deletes its build when it finishes. `tests/smoke/post-64-giving.spec.ts` follows the configuration: it expects the Donate campaign once one is configured, and the WordPress form until then.

## Who receives what

| Form          | Money                                                                                                              | Entry and notification                                                                                     | Visitor                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Donate        | Today: the Post's Stripe and PayPal. On Zeffy: the payout account of the Zeffy organization that owns the campaign | Today: WordPress and its notification recipients. On Zeffy: the campaign's notification-only collaborators | Zeffy's confirmation email (wording to be checked by the Post) |
| Memorial Wall | As Donate, through its own campaign                                                                                | As Donate; the entry carries the service member's details                                                  | As Donate                                                      |
| Contact Us    | None                                                                                                               | WordPress and its notification recipients, until the Post decides                                          | WordPress's response                                           |

## What the Post checks before cutover

The Post does these in its own Zeffy account. The site needs no access to it.

1. Each campaign belongs to the Post's own Zeffy organization, and its payouts go to the Post's bank account.
2. The questions above are present, the required ones are required, and the amounts, recurring choices and consent wording are as the Post wants.
3. The inbox the Post approves is a notification-only collaborator on each campaign.
4. The Post posts each campaign's public link and embed code on the checklist issue.
5. A maintainer adds the slugs in a pull request. They compare the embed code the Post posted with the site's embed. If Zeffy's code grants the frame a permission the site's embed lacks, such as `allow="payment"` for wallet payments, they add it and review it as a new attribute in the article check. They run `bash scripts/test-post-64-fixtures.sh`, which CI does not run. The Post reviews its preview: the general fund on Donate, the Memorial Wall campaign on the Memorial Wall, the Meier memorial unchanged, and each fallback link opening the same campaign. The site's checks make no donation; any live test payment is the Post's own decision.
6. The WordPress forms stay published until the Post confirms the Zeffy forms. Past WordPress entries stay in WordPress; nothing is imported.

While any form is still on WordPress, the WordPress paths in the [export guide](./post-64-export.md#visitor-services) must keep working after the domain moves.

## Decisions still needed

1. **Donate:** the Post's general-fund campaign link and embed code, and confirmation that the Post's own Zeffy organization owns it and receives its payouts.
2. **Memorial Wall:** the same for a separate Memorial Wall campaign, with its questions, amounts and annual recurring choice.
3. **Inboxes:** which Post inbox receives the Donate and Memorial Wall notifications.
4. **Contact Us:** keep the WordPress form, use a Zeffy free registration despite its limits (no long-text question, a thank-you email, and notifications documented only for payments), or another approach the Post chooses. Also which inbox receives messages.
5. **Ownership:** whose Zeffy organization holds these campaigns. The organization behind the Meier campaign could not be confirmed from its public page during this review.
6. **After submitting:** what Zeffy's confirmation says, and the current WordPress messages to match.
