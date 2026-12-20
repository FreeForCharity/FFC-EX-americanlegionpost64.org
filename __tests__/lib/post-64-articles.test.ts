import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { activeContent, publicArticle, readArchiveEntry, readArticle } from '@/lib/post-64-articles'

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

test.each(unsafe)('rejects active or unreviewed content: %s', (body) => {
  const wrapped = '<article><p>Before</p>' + body + '<p>After</p></article>'
  expect(activeContent(wrapped)).not.toBe('')
  expect(() => publicArticle('synthetic', wrapped)).toThrow('Unsafe public article: synthetic')
})

const safe = `<article id="post-1">
<p>Questions? <a href="/who-we-are/contact-us/">Contact Us</a>, <a href="https://www.legion.org">The American Legion</a>,
<a href="mailto:admin@americanlegionpost64.org">email</a>, <a href="tel:+14807577779">call</a>
or go <a href="#top">back to the top</a>. Typing javascript: or onclick= in prose is only text.</p>
<p><a href='/memorial-wall/'>Memorial Wall</a></p>
<figure><img src="/wp-content/uploads/2024/10/flag.jpg" alt="Flag" width="300" height="200" loading="lazy">
<figcaption>Flag</figcaption></figure>
<iframe src="https://www.youtube.com/embed/abc?feature=oembed" title="Video" allowfullscreen></iframe>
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
    expect(article).toContain('href="https://www.legion.org"')
    expect(article).toContain('href="mailto:admin@americanlegionpost64.org"')
    expect(article).toContain('href="tel:+14807577779"')
    expect(article).toContain('href="#top"')
    expect(article).toContain('src="https://www.youtube.com/embed/abc?feature=oembed"')
    expect(article).toContain('data-wordpress-form="987530557"')
  }
)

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
