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

Contact and newsletter actions open email drafts. The visitor must send the message and the Post handles the request. These actions provide no delivery or subscription confirmation. Use the archive request link for past issues. Review historical newsletter files separately with the Post before republishing any personal details. MyLegion handles member access externally.

General online giving and new Memorial Wall submissions need Post-approved destinations. The Peter H. Meier memorial and Spring Fling campaign links belong only to those campaigns. An embedded payment script, privacy page or campaign link cannot satisfy the general giving check. Keep that release check active. When a general checkout is approved, review the destination, wire it into the Online section, update the exact approved URL list in `tests/smoke/post-64-giving.spec.ts` and test the link without making a transaction.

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
