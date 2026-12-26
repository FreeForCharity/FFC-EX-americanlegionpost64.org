const fs = require('fs'), path = require('path')
const { chromium, firefox, webkit } = require('@playwright/test')
const axeSource = fs.readFileSync(
  require.resolve('axe-core/axe.min.js', { paths: [fs.realpathSync('node_modules/jest-axe'), process.cwd()] }), 'utf8')
const base = 'http://127.0.0.1:3000'
const routes = []
;(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) walk(p)
    else if (f.name === 'index.html') routes.push('/' + path.relative('out', d).replaceAll(path.sep, '/') + (d === 'out' ? '' : '/'))
  }
})('out')
routes.sort()
const key = ['/', '/who-we-are/', '/who-we-are/our-organization/', '/who-we-are/our-leadership/', '/who-we-are/contact-us/', '/support-veterans/donate/', '/memorial-wall/', '/support-veterans/peter-h-meier/', '/membership/', '/newsroom/', '/spring-fling/', '/project/post-64-calendar/', '/donate/', '/contact/', '/leadership/', '/calendar/', '/about/', '/news/', '/members/', '/newsletter/', '/history/', '/sitemap/', '/privacy-policy/', '/topics/2026/', '/fall-fest-2024/', '/what-we-do/', '/how-we-can-help/post-resources/']
const out = { routes, pages: [] }
async function pass(type, name, list, width, height, axe, shots) {
  const browser = await type.launch()
  const ctx = await browser.newContext({ viewport: { width, height }, ...(name !== 'firefox' && width < 500 ? { isMobile: true, hasTouch: true } : {}) })
  let i = 0
  await ctx.addCookies([{ name: 'et_bloom_subscribed_to_optin_29d31dd9d1c', value: 'true', url: base }])
  async function worker() {
    const tool = await ctx.newPage()
    while (i < list.length) {
      const route = list[i++]
      const page = await ctx.newPage()
      const r = { browser: name, width, route, console: [], failed: [], bad: [], external: [] }
      page.on('console', (m) => ['error', 'warning'].includes(m.type()) && r.console.push(m.type() + ': ' + m.text().slice(0, 300)))
      page.on('pageerror', (e) => r.console.push('pageerror: ' + String(e).slice(0, 300)))
      page.on('response', (x) => x.status() >= 400 && r.bad.push(x.status() + ' ' + x.url()))
      page.on('request', (q) => { if (!q.url().startsWith(base) && !q.url().startsWith('data:')) r.external.push(q.method() + ' ' + q.url().slice(0, 160)) })
      page.on('requestfailed', (q) => r.failed.push(q.url().slice(0, 200) + ' ' + (q.failure() || {}).errorText))
      try {
        const resp = await page.goto(base + route, { waitUntil: 'load', timeout: 45000 })
        r.status = resp.status()
        await page.waitForTimeout(400)
        const decline = page.getByRole('button', { name: 'Decline All' })
        if (await decline.isVisible().catch(() => false)) await decline.click()
        await page.waitForTimeout(150)
        Object.assign(r, await page.evaluate(() => {
          const vis = (e) => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' }
          const sel = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + '.' + String(e.className).split(' ').slice(0, 3).join('.')
          const over = document.documentElement.scrollWidth - innerWidth
          const wide = over > 0 ? [...document.querySelectorAll('body *')].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map(sel) : []
          const clipped = [...document.querySelectorAll('main h1,main h2,main h3,main p,main a,main li')].filter((e) => vis(e) && (e.getBoundingClientRect().right > innerWidth + 2 || e.getBoundingClientRect().left < -2) && e.textContent.trim() && !e.closest('.et_pb_slides,[class*=carousel],[class*=gallery]')).slice(0, 5).map((e) => sel(e) + ' "' + e.textContent.trim().slice(0, 50) + '"')
          const tiny = [...document.querySelectorAll('main p, main li, main a, main span')].filter((e) => vis(e) && e.childElementCount === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 12).slice(0, 5).map((e) => sel(e) + ' ' + getComputedStyle(e).fontSize + ' "' + e.textContent.trim().slice(0, 40) + '"')
          const heads = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map((e) => e.tagName[1] + ':' + e.textContent.trim().slice(0, 60))
          const imgs = [...document.images].filter((e) => !e.hasAttribute('alt')).map((e) => e.src).slice(0, 5)
          const broken = [...document.images].filter((e) => e.complete && e.naturalWidth === 0 && e.currentSrc).map((e) => e.src).slice(0, 5)
          return { over, wide, clipped, tiny, heads, noalt: imgs, broken, title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content, canonical: (document.querySelector('link[rel=canonical]') || {}).href, h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length, dom: document.querySelectorAll('*').length }
        }))
        if (axe) {
          await page.evaluate(axeSource)
          const res = await page.evaluate(() => axe.run(document, { resultTypes: ['violations', 'incomplete'], runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }))
          const bgn = res.incomplete.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes).filter((n) => n.any.some((c) => c.data && c.data.messageKey !== 'equalRatio' && c.data.messageKey !== 'shortTextContent')).slice(0, 90)
          await page.evaluate(() => { for (const e of document.querySelectorAll('header, [aria-label="Cookie consent notice"], [role=dialog]')) if (!e.closest('main')) e.style.setProperty('display', 'none', 'important') })
          r.photo = []
          for (const n of bgn) {
            try {
              const l = page.locator(n.target[0]).first()
              const fg = await l.evaluate((e) => getComputedStyle(e).color)
              const b64 = (await l.screenshot({ timeout: 2500, type: 'png', animations: 'disabled' })).toString('base64')
              const q = await tool.evaluate(async ([b, fg]) => {
                const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode()
                const c = document.createElement('canvas'); c.width = im.width; c.height = im.height
                const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0)
                const d = x.getImageData(0, 0, c.width, c.height).data
                const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
                const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
                const m = fg.match(/[\d.]+/g).map(Number), f = L(m[0], m[1], m[2])
                const cr = []
                for (let i = 0; i < d.length; i += 4 * Math.max(1, Math.floor(d.length / 4 / 6000))) { const k = L(d[i], d[i + 1], d[i + 2]); cr.push((Math.max(k, f) + 0.05) / (Math.min(k, f) + 0.05)) }
                cr.sort((a, b) => a - b)
                return [cr[Math.floor(cr.length / 2)], cr[Math.floor(cr.length * 0.85)]]
              }, [b64, fg])
              if (q[0] < 3) r.photo.push({ t: n.target.join(' ').slice(0, 200), h: n.html.slice(0, 220), fg, med: +q[0].toFixed(2), hi: +q[1].toFixed(2), k: n.any[0].data && n.any[0].data.messageKey })
            } catch (e) { r.photoErr = (r.photoErr || 0) + 1 }
          }
          r.same = res.incomplete.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes).filter((n) => n.any.some((c) => c.data && c.data.messageKey === 'equalRatio')).map((n) => ({ t: n.target.join(' ').slice(0, 200), h: n.html.slice(0, 200), d: n.any[0].data.fgColor }))
          r.axe = res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 80).map((n) => ({ t: n.target.join(' ').slice(0, 160), h: n.html.slice(0, 160), s: (n.any[0] || n.all[0] || n.none[0] || {}).message }) ) }))
        }
        if (shots) { fs.mkdirSync('audit-out/shots', { recursive: true }); await page.screenshot({ path: 'audit-out/shots/' + name + width + route.replaceAll('/', '_') + '.jpg', type: 'jpeg', quality: 55, fullPage: true }).catch((e) => (r.shot = String(e).slice(0, 100))) }
      } catch (e) { r.error = String(e).slice(0, 300) }
      out.pages.push(r)
      await page.close()
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  await browser.close()
  fs.writeFileSync('audit-out/browser.json', JSON.stringify(out))
  console.log(name, width, 'done', list.length)
}
;(async () => {
  const extra = ['/newsroom/ahwatukee-post-64-press-releases-and-blogs/page/3/','/newsroom/ahwatukee-post-64-press-releases-and-blogs/page/4/','/how-we-can-help/','/how-we-can-help/helping-you-access-va-healthcare/','/how-we-can-help/national-resources/national-temporary-financial-assistance/','/landing-page/','/membership/benefits-of-membership/','/newsroom/post-64-in-the-news/','/newsroom/post-64s-monthly-newsletter/','/how-we-can-help/benefits-from-the-department-of-veterans-affairs/','/who-we-are/our-partnerships/','/project/quaterly-phoenix-street-cleaning/','/memorial-day-2023/','/adopt-a-street-1st-quarter-2024/','/newsroom/ahwatukee-post-64-press-releases-and-blogs/page/7/','/newsroom/ahwatukee-post-64-press-releases-and-blogs/page/5/','/membership/','/newsroom/','/who-we-are/contact-us/','/memorial-wall/','/','/who-we-are/','/who-we-are/our-organization/','/how-we-can-help/post-resources/']
  const have = extra.filter((k) => routes.includes(k))
  const [part, sh] = process.env.PART.split('-')
  const mine = routes.filter((_, i) => i % 4 === Number(sh))
  if (part === 'desktop') await pass(chromium, 'chromium', mine, 1366, 900, true, false)
  if (part === 'phone') await pass(chromium, 'chromium', mine, 390, 740, true, false)
  if (part === 'shots') {
    await pass(chromium, 'chromium', have, 1366, 900, false, true)
    await pass(chromium, 'chromium', have, 390, 844, false, true)
  }
  if (part === 'webkit') {
    await pass(firefox, 'firefox', have, 1366, 900, false, false)
    await pass(webkit, 'webkit', have, 1366, 900, false, true)
    await pass(webkit, 'webkit', have, 390, 844, false, true)
  }
})()
