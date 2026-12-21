# Post 64 public export

The [Post 64 migration checklist](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/issues/13) calls for a static version of the [public WordPress site](https://americanlegionpost64.org/). The [original comparison](./post-64-migration.md) and [URL survey](./post-64-urls.csv) record the starting point. They include obsolete, redirecting and missing addresses.

## Content and routes

The December 14–15, 2026 snapshot covers 46 pages, 51 articles, 21 project pages and six additional newsroom listings. Who We Are and Our Organization use page components. The remaining source pages have reviewed HTML fragments in `src/data/post-64`, scoped styles, local fonts and public media. The shared menu, search and footer link to static destinations. No WordPress account, member records, form handler or comment system is exported.

- The catch-all route exports an explicit list. The nine entries in `aliases.json` render the destination with its canonical URL. The home page resolves only known numeric IDs and category names in the browser. Without JavaScript, historic query links show the static homepage. Ordinary direct paths work without a redirect service.
- The 68 topic, tag, author and project category groups have 86 pages. Their 262 entries reuse the full article and project bodies from the 72 public sources. Preserve the single `<div class="entry-content">` and `<!-- end-post-body -->` boundary when editing a source. Keep the feature, title and byline outside that body. The export scopes in-page links to each entry and binds its own stylesheet. Index pages use the same category sidebar and keyboard gallery controls as the original routes. The newsroom retains seven original lists and a linked index of all 51 stories. The short news summaries also link to the original articles. Edit the publication data and the archive card together.
- Seven legacy XML files retain their original addresses. The HTML and XML site maps list canonical pages. Update the page registry, menu, archive memberships, sharing images and applicable indexes together.
- Use `assetPath` for component images. Fragment links and images start at the site root and receive the mount once at export. CSS uses relative media paths. The 338 original public upload paths are separate from the optimized display images.
- Review fragments as code. Keep CMS scripts, active form controls, private material, third-party tracking snippets, placeholder projects and dummy testimonials out. Retain the original wording, credits and captions. Review any new embed and its direct alternative before adding it.

## Visitor services

The public Outlook calendar and calendar-file links are available from the calendar pages. The static list uses the published Arizona dates in `calendar.json` and the Post’s dated announcements in `src/data/events.ts`. Refresh that snapshot from the public feed when it changes. Honor exceptions, exclusive all-day end dates and recurrence limits. The list filters ended events at build time and in the browser. It directs visitors to confirm conflicting published dates with the Post.

The newsletter action and the `/contact/` page open email drafts. The visitor must send the message and the Post handles the request. These actions provide no delivery or subscription confirmation. Use the archive request link for past issues. Review historical newsletter files separately with the Post before republishing any personal details. MyLegion handles member access externally.

The Post's pages keep the live newsletter pop-up, "Subscribe To Our Newsletter" (`src/components/post-64/NewsletterPopup.tsx`), with the live plugin's markup, stylesheet (`public/post-64/newsletter/`), wording and steps. It appears on every Post page except Donate and Peter H. Meier, as on live. The live site holds the plugin back until the visitor first presses a key, clicks, moves the mouse, scrolls with a wheel or touches the screen, or for 20 seconds, so the pop-up opens 8 seconds after that. It opens sooner if the visitor reaches the end of the post or page, where live has the plugin's bottom marker. The close button hides it until the next page. A sign-up is remembered for a year with the plugin's own cookie, so visitors who signed up on WordPress aren't asked again. The messages are the plugin's own: "Invalid email" for an address WordPress would refuse, "You have Successfully Subscribed!" for a new or existing subscriber, and "An error occurred, please try later." for other problems.

On WordPress the Bloom plugin sends each sign-up to the Post's Mailchimp list `9d31dd9d1c` through the site, with a security token only a WordPress page can carry. A static page sends it to the same list through that list's own Mailchimp sign-up form instead. One difference follows: the plugin is set not to pass the visitor's IP address to Mailchimp, while a sign-up form sent from the visitor's browser lets Mailchimp record it. The pop-up appears once that form's address is in `src/data/post-64/newsletter-signup.json` as `{ "action": "https://<account>.us<N>.list-manage.com/subscribe/post?u=<user>&id=9d31dd9d1c&f_id=<form>" }`. It's in Mailchimp under Audience, Signup forms, Embedded forms: copy the form's `action` from the embed code as it is (`&amp;` is fine). The build accepts only a Mailchimp sign-up form for list `9d31dd9d1c`. `bash scripts/test-post-64-fixtures.sh` checks the pop-up with a fictional form at both mounts, and answers the sign-up request itself.

Donate (`/support-veterans/donate/`), Memorial Wall (`/memorial-wall/`) and Contact Us (`/who-we-are/contact-us/`, also on Membership, the programs archive and the Who We Are dialog) keep the Post’s original WordPress forms. `src/components/post-64/WordPressForms.tsx` asks the Post’s WordPress to render each form in its original place. Entries, notification emails and the Stripe and PayPal payments stay in WordPress; the export changes no recipient or payment account. WordPress renders a form only for a page served from `https://americanlegionpost64.org`: it does not allow other origins to load forms, so a local preview, `staging.americanlegionpost64.org` or a `github.io` preview shows the note with the Post’s email in place of each form. After the domain moves, these paths on `americanlegionpost64.org` must still reach WordPress: `/wp-admin/admin-ajax.php`, `/wp-admin/js/editor.min.js`, `/wp-content/plugins/forminator/`, `/wp-content/plugins/forminator-addons-geolocation/` and `/wp-includes/`. Verify that routing before launch without submitting a form or payment.

The Post has asked to move these forms to Zeffy. [Post 64 forms and Zeffy](./post-64-zeffy.md) maps each form, lists what the Post must confirm, and explains how Donate and Memorial Wall switch to a confirmed campaign one at a time. Until then the WordPress forms above stay in place.

The Peter H. Meier memorial and Spring Fling campaign links belong only to those campaigns. `tests/smoke/post-64-giving.spec.ts` checks that Donate opens the Post’s donate page and its form (the WordPress form, or the configured Zeffy campaign) and that no general Donate link opens the Meier campaign. Keep that release check active.

## Local review

Use the pinned pnpm version. Set `GITHUB_REPOSITORY` to the repository being tested. Leave `NEXT_PUBLIC_BASE_PATH` unset for the root export.

```sh
pnpm install --frozen-lockfile
pnpm run format:check
pnpm run lint
pnpm test
pnpm run build
pnpm run test:e2e
pnpm exec tsc --noEmit
```

For a project path, set `NEXT_PUBLIC_BASE_PATH` to a slash followed by the repository name. Run `bash scripts/test-policy-links-project-path.sh` to build and mount the site inside `out`. Run the entire browser suite again with the same variable. Use a fresh server and keep the other mount empty. For repository names containing a period, the Playwright fixture uses Python 3 to load the project index. The default preview server returns a directory listing for those names. To review the mounted export manually, run `python3 -m http.server 3000 --bind 127.0.0.1 --directory out` and open the project path with its trailing slash. The production build must use `next.config.ts` for trailing slashes. Generator injection during Pages setup can change the output layout.

Inspect direct URLs, both site maps, the dropdowns at short viewport heights, keyboard focus before consent, cookie preferences, media, handoffs and archive pagination. Repeat the visitor journeys with WordPress blocked. Compare desktop and phone screenshots with the relevant source pages. A hosted review needs separate access, publication and cost checks. Leave Pages settings, DNS, WordPress and the inherited staging CNAME untouched during local review.
