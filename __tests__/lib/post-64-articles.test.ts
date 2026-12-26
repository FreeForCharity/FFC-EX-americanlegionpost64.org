import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  activeContent,
  archiveEntry,
  publicArticle,
  readArchiveEntry,
  readArticle,
} from '@/lib/post-64-articles'

const root = process.env.NEXT_PUBLIC_BASE_PATH

afterEach(() => {
  if (root === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH
  else process.env.NEXT_PUBLIC_BASE_PATH = root
})

// Synthetic bodies only; nothing here reads or requests the live site.
const unsafe = [
  "<a href='javascript:alert(1)'>quoted with apostrophes</a>",
  '<a href=javascript:alert(1)>unquoted</a>',
  '<a href=" JaVaScRiPt:alert(1)">spaced and mixed case</a>',
  '<a href="java&#x09;script:alert(1)">tab as a character reference</a>',
  '<a href="&#106;avascript:alert(1)">letter as a character reference</a>',
  '<a href="java\nscript:alert(1)">newline inside the scheme</a>',
  '<a href="vbscript:msgbox(1)">another script scheme</a>',
  '<a href="data:text/html,hello">data link</a>',
  '<a href="//example.com/">protocol-relative</a>',
  '<a href="/\\example.com/">backslash read as a second slash</a>',
  '<a href="relative/page/">path outside the site root</a>',
  '<img src=x onerror=alert(1)>',
  '<img/src="/a.png"/onerror="alert(1)">',
  '<img src="http://example.com/a.png" alt="">',
  '<img src="#top" alt="">',
  '<p ONCLICK="alert(1)">upper-case handler</p>',
  '<iframe srcdoc="hello"></iframe>',
  '<iframe src="javascript:alert(1)"></iframe>',
  '<script>alert(1)</script>',
  '<SCRIPT SRC="/a.js"></SCRIPT>',
  '<svg><a href="/x">vector link</a></svg>',
  '<math><mi>x</mi></math>',
  '<form action="/x"><button>Send</button></form>',
  '<input name="q">',
  '<style>p{}</style>',
  '<object data="/a.swf"></object>',
  '<embed src="/a.swf">',
  '<link rel="stylesheet" href="/a.css">',
  '<meta http-equiv="refresh" content="0;url=/x">',
  '<base href="/x/">',
  '<template><script>alert(1)</script></template>',
  '<noscript><p>fallback</p></noscript>',
]

test.each(unsafe)('rejects active or unreviewed content on both mounts: %s', (body) => {
  const wrapped = '<article><p>Before</p>' + body + '<p>After</p></article>'
  expect(activeContent(wrapped)).not.toBe('')
  for (const base of ['', '/FFC-EX-americanlegionpost64.org']) {
    process.env.NEXT_PUBLIC_BASE_PATH = base
    expect(() => publicArticle('synthetic', wrapped)).toThrow('Unsafe public article: synthetic')
  }
})

const safe = `<article id="post-1">
<p>Questions? <a href="/who-we-are/contact-us/">Contact Us</a>, <a href="https://www.legion.org">The American Legion</a>,
<a href="mailto:admin@americanlegionpost64.org">email</a>, <a href="tel:+14807577779">call</a>
or go <a href="#top">back to the top</a>. Typing javascript: or onclick= in prose is only text.</p>
<p><a href="/memorial-wall/">Memorial Wall</a></p>
<figure><img src="/wp-content/uploads/2024/10/flag.jpg" alt="Flag" width="300" height="200" loading="lazy">
<figcaption>Flag</figcaption></figure>
<iframe src="https://www.youtube-nocookie.com/embed/abc?feature=oembed" title="Video" allowfullscreen></iframe>
<div class="post-wordpress-form" data-wordpress-form="987530557" aria-label="Contact form"></div>
</article>`

test.each(['', '/FFC-EX-americanlegionpost64.org'])(
  'keeps normal links, images and embeds working on %s',
  (base) => {
    process.env.NEXT_PUBLIC_BASE_PATH = base
    expect(activeContent(safe)).toBe('')
    const article = publicArticle('synthetic', safe)
    expect(article).toContain('<a href="' + base + '/who-we-are/contact-us/">Contact Us</a>')
    expect(article).toContain('src="' + base + '/wp-content/uploads/2024/10/flag.jpg"')
    expect(article).toContain('<a href="' + base + '/memorial-wall/">Memorial Wall</a>')
    expect(article).toContain('href="https://www.legion.org"')
    expect(article).toContain('href="mailto:admin@americanlegionpost64.org"')
    expect(article).toContain('href="tel:+14807577779"')
    expect(article).toContain('href="#top"')
    expect(article).toContain('src="https://www.youtube-nocookie.com/embed/abc?feature=oembed"')
    expect(article).toContain('data-wordpress-form="987530557"')
  }
)

// An archive lists a post by cutting its body out of the page at a text marker.
// Text that is inert in the whole page (a comment, an attribute) must not become
// active once cut, so the cut-out body is checked as well.
test.each([
  '<article id="post-1"><!-- <div class="entry-content"><script>alert(1)</script> -->' +
    '<div class="entry-content"><p>x</p><!-- end-post-body --></article>',
  '<article id="post-1"><p title=\'<div class="entry-content"><a href=javascript:alert(1)>x</a>\'>t</p>' +
    '<div class="entry-content"><p>x</p><!-- end-post-body --></article>',
])('rejects an archive body that only becomes active once cut out: %s', (page) => {
  expect(activeContent(page)).toBe('')
  expect(() => archiveEntry('synthetic', publicArticle('synthetic', page))).toThrow(
    'Unsafe public article: synthetic'
  )
})

// The project-path rewrite reads plain double-quoted site paths. Any other
// spelling would stay outside the mount, so it stops the build instead.
test.each([
  "<a href='/memorial-wall/'>x</a>",
  '<a href=/memorial-wall/>x</a>',
  '<img src="&#47;a.png" alt="">',
  // Dot segments climb out of the project path once the browser resolves them.
  '<a href="/../contact/">x</a>',
  '<a href="/%2e%2e/contact/">x</a>',
  '<a href="/news/.%2E/%2E%2e/contact/">x</a>',
])('rejects a site path the project mount would miss: %s', (link) => {
  process.env.NEXT_PUBLIC_BASE_PATH = ''
  expect(() => publicArticle('synthetic', '<p>' + link + '</p>')).not.toThrow()
  process.env.NEXT_PUBLIC_BASE_PATH = '/FFC-EX-americanlegionpost64.org'
  expect(() => publicArticle('synthetic', '<p>' + link + '</p>')).toThrow(
    'Unsafe public article: synthetic'
  )
})

// parse5 before 8.1.1 threw on this pair (GHSA-wp8c-jm64-5g84).
test('stray surrogates neither stop the check nor hide what follows them', () => {
  const stray = '<p>\uDC00\uDC00</p>'
  expect(activeContent(stray)).toBe('')
  expect(activeContent(stray + '<script>alert(1)</script>')).toBe('<script>')
})

test('every reviewed article and the shared sidebar pass the check', () => {
  const files = readdirSync(join(process.cwd(), 'src/data/post-64')).filter((file) =>
    file.endsWith('.html')
  )
  expect(files.length).toBeGreaterThan(100)
  for (const file of files) expect(() => readArticle(file.replace(/\.html$/, ''))).not.toThrow()
})

// These posts asked visitors to submit a form that neither WordPress nor this
// site shows below them. They point to the Contact Us page instead.
test.each(['', '/FFC-EX-americanlegionpost64.org'])(
  'Questions? sections link to Contact Us on %s',
  (base) => {
    process.env.NEXT_PUBLIC_BASE_PATH = base
    const link =
      'Get In Touch on our <a href="' + base + '/who-we-are/contact-us/">Contact Us</a> page.'
    for (const [id, count] of [
      ['fall-fest-2024', 1],
      ['veteran-social-mixer-january-31-2025', 1],
      ['newsroom--ahwatukee-post-64-press-releases-and-blogs--page--2', 2],
    ] as const) {
      const article = readArticle(id)
      expect(article.split(link)).toHaveLength(count + 1)
      expect(article).not.toMatch(/form below/i)
    }
    for (const id of ['fall-fest-2024', 'veteran-social-mixer-january-31-2025']) {
      expect(readArchiveEntry(id).body).toContain(link)
    }
  }
)
