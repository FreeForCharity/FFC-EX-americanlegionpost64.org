# Post 64 migration map

> This is the historical base inventory. See the [public export notes](./post-64-export.md) for the migration branch.

Snapshot for [issue #13](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/issues/13) on 13 December 2026. The comparison uses the export from `main` at [7063de396fa4c793882384873559a0e250386a28](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/commit/7063de396fa4c793882384873559a0e250386a28). It includes the foundation from [#18](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/pull/18), news and service pages from [#20](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/pull/20) and the footer update from [#105](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/pull/105).

[Open the URL inventory](./post-64-urls.csv). The first rows follow the [WordPress menu and footer](https://americanlegionpost64.org/). Each path starts at `https://americanlegionpost64.org`. Filter `found_in` for `menu`, `footer`, a sitemap name, `link` for links in public page, article and project HTML, or `static` for the 23 base routes.

## What the base export covers

The root build has 23 public HTML pages, excluding error pages. Its header links to `/`, `/about/`, `/leadership/`, `/news/`, `/calendar/`, `/contact/`, `/members/` and `/donate/`. Other pages are `/history/`, `/newsletter/`, `/ada-compliance/`, `/privacy-policy/`, `/cookie-policy/`, `/terms-of-service/`, `/sitemap/` and eight articles under `/news/`.

All 39 WordPress menu entries returned HTTP 200 across 38 distinct paths. None of those paths has its own HTML file at the base commit. The home logo links to `/` separately. Financial Resources appears in both How We Can Help and Membership and is counted once below.

| WordPress section       | Missing | Needs approved equivalent | Unverified | Existing work to reuse                                 |
| ----------------------- | ------: | ------------------------: | ---------: | ------------------------------------------------------ |
| Who We Are              |       4 |                         2 |          0 | About, history, two listed roles and contact options   |
| What We Do              |       3 |                         0 |          3 | Individual stories, including community events         |
| How We Can Help         |       9 |                         0 |          0 | Some related text on About and Leadership              |
| Membership              |       2 |                         5 |          0 | National portal, join and renew links                  |
| Support Veterans        |       0 |                         5 |          1 | Giving overview and a brief memorial                   |
| Newsroom                |       3 |                         1 |          0 | News listing, eight articles and newsletter email link |
| **Distinct menu paths** |  **21** |                    **13** |      **4** |                                                        |

The [page sitemap](https://americanlegionpost64.org/page-sitemap.xml) includes the homepage and 45 other pages. The [post sitemap](https://americanlegionpost64.org/post-sitemap.xml) includes the homepage and 51 articles. Eight articles have static retellings. Their original root URLs are missing from the export.

I also checked the 23 static paths on WordPress. The homepage loads directly, 14 paths redirect and eight return 404. For example, `/contact/` leads to `/who-we-are/contact-us/` and `/members/` leads to `/membership/members-resources/`. All eight `/news/…` article URLs redirect to their original root paths. The static retellings link back to these paths as “archived originals.” Resolve those links before redirecting the originals to avoid loops.

## How to read the inventory

- **Already covered** means the base serves the same path and core purpose. Individual features may still need review.
- **Missing** means the public page or article lacks its original static path. `related_static_path` points to existing material where available. It implies no redirect or approval.
- **Needs approved equivalent** flags a decision about behavior, destination, disclosure or content ownership.
- **Unverified** includes unchecked links, WordPress errors and pages with empty, inconsistent or placeholder copy. A 200 alone does not establish usable content.

The 651 rows combine the seven child files of the [WordPress sitemap index](https://americanlegionpost64.org/sitemap.xml), [robots.txt](https://americanlegionpost64.org/robots.txt), public links, two discovery probes and the static paths. At the base commit, 12 paths were covered, 72 were missing, 149 needed an approved equivalent and 418 were unverified. The bare origin and `/` count once. Query strings and nonempty link fragments are retained. The map excludes off-site destinations, embedded assets, login flows and private records. It cannot identify every inbound bookmark.

The sitemap files contributed 557 distinct paths, including 358 calendar URLs. Of 33 individual `/event/` paths, 32 returned 404 and one redirected to a news article. WordPress also returns 404 for `/events/`, while `/events/month/` redirects to a meeting page. Avoid assuming that every calendar URL still works.

`wp_http` records the final status for 299 direct visits, including every page, post and project in the corresponding sitemaps. The 221 successful responses include redirects. The other 78 returned 404. Blank cells mark 321 calendar views or feeds, 30 page fragments and one email-protection endpoint that I did not request separately. Member-specific pages were checked for public status and title only.

## Restored paths

[Our Mission](https://americanlegionpost64.org/who-we-are/our-mission/) already has its original path, linked from About and both sitemaps. It follows the existing static design.

[Our Organization](https://americanlegionpost64.org/who-we-are/our-organization/) now opens at its original URL from About, History and both sitemaps. The export has 25 public HTML pages. These two routes cover two of the 21 menu paths marked missing in the base snapshot. The CSV retains the original classifications.

The 14 December 2026 comparison covers the article, five captioned photos, six service emblems, two backgrounds, two brand images, all 39 menu entries and one copy of the footer. The page keeps the 1993 founding date, original wording, public contacts and source destinations. The menu sends Home, Mission and Organization to the export. Other destinations, including Who We Are, the calendar and the newsletter, still open WordPress. Confirm photo reuse before publication.

The export shows one footer where WordPress repeats it. It keeps the template’s consent controls and repository management link when configured. Search covers menu entries only. Narrow screens wrap long contact details inside the viewport. The four footer social icons all lead to LinkedIn, and the article and footer list different phone numbers and email addresses. Check with the Post before changing them.

## Local replay

Run `pnpm install --frozen-lockfile`, `pnpm run build` and `pnpm run preview`. Open `http://127.0.0.1:3000/who-we-are/our-organization/` directly. Tab to the skip link, press Enter and tab through Post Calendar, newsletter and Home. Use the Who We Are submenu to open Mission. Check the inbound links from About, History and the HTML sitemap, plus both canonical entries in `/sitemap.xml`.

To check the GitHub Pages project path, stop that preview and run the following from the project root. The existing policy check builds the export and mounts it only under `/FFC-EX-americanlegionpost64.org/`. The next command runs the Organization checks against that same build.

```bash
bash scripts/test-policy-links-project-path.sh
CI=true NEXT_PUBLIC_BASE_PATH=/FFC-EX-americanlegionpost64.org pnpm run test:e2e tests/our-organization.spec.ts
python3 -m http.server 3000 --bind 127.0.0.1 --directory out
```

Visit `http://127.0.0.1:3000/FFC-EX-americanlegionpost64.org/who-we-are/our-organization/`. Check the mobile menu and reload Mission and Organization. Stop the preview and run `pnpm run build` again to restore a root export.

From the Cookie Policy body, follow Privacy Policy. From Terms of Service, follow the contact page link. Both should stay in the project directory and survive a reload. The links now use Next.js routing. Cookie Policy still lacks a `main` landmark and repeats the Post name in its browser title.

## Decisions for Clarke

| Area               | What needs confirmation                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Calendar           | [Our Organization](https://americanlegionpost64.org/who-we-are/our-organization/) links to the [Post calendar](https://americanlegionpost64.org/project/post-64-calendar/). The legacy `/events/` returns 404. The static calendar lists six May–June 2026 events as upcoming. Who maintains dates and cancellations, and which views or feeds must survive?                             |
| Newsletter         | The [newsletter page](https://americanlegionpost64.org/newsroom/post-64s-monthly-newsletter/) mentions past issues and meeting minutes. The static signup opens email. Which signup and unsubscribe process is approved, and which archives can be public?                                                                                                                               |
| Contact            | WordPress has form and contact links. The static page offers email and phone. Who receives inquiries, which fields and response expectations are approved, and should an external form replace the email link?                                                                                                                                                                           |
| Donations          | The static page links back to WordPress for [donations](https://americanlegionpost64.org/support-veterans/donate/) and [planned giving](https://americanlegionpost64.org/support-veterans/planned-giving/). The [memorial](https://americanlegionpost64.org/support-veterans/peter-h-meier/) has a separate gift link. Confirm each destination and any mail instructions independently. |
| Member access      | The footer’s Member Directory points to leadership. The static Members page links to national services. Which local resources need authentication, and which roles, names and contact details may appear publicly?                                                                                                                                                                       |
| Policy and archive | WordPress footer links for Privacy and Terms lead to the same page, while the sitemap lists separate terms. Confirm approved text, the public archive scope and the treatment of comments and search. Coordinate with [#88](https://github.com/FreeForCharity/FFC-EX-americanlegionpost64.org/pull/88) on consent.                                                                       |

Confirm the next scope, content owner and reviewer before sharing. The [Who We Are landing page](https://americanlegionpost64.org/who-we-are/) is a separate change.
