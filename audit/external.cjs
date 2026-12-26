const fs = require('fs'), path = require('path')
const links = new Map()
;(function walk(d) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name)
    if (f.isDirectory()) walk(p)
    else if (f.name.endsWith('.html')) for (const [, u] of fs.readFileSync(p, 'utf8').matchAll(/\b(?:href|src)="(https?:\/\/[^"]+)"/g)) {
      const url = u.replaceAll('&amp;', '&'); if (!links.has(url)) links.set(url, new Set()); links.get(url).add('/' + path.relative('out', d) + '/')
    }
  }
})('out')
const ua = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'
const get = async (u, o = {}) => fetch(u, { redirect: 'follow', headers: { 'user-agent': ua, accept: 'text/html,*/*' }, signal: AbortSignal.timeout(25000), ...o })
;(async () => {
  if (process.env.PART === 'links') {
  const res = []; const list = [...links.keys()].filter((u) => !/list-manage|\.ics|admin-ajax/.test(u)); let i = 0
  await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) { const u = list[i++]; try { const r = await get(u); await r.body?.cancel(); res.push({ u, s: r.status, to: r.url !== u ? r.url : undefined, on: [...links.get(u)].slice(0, 6), n: links.get(u).size }) } catch (e) { res.push({ u, s: 0, e: String(e.cause || e).slice(0, 120), on: [...links.get(u)].slice(0, 6), n: links.get(u).size }) } } }))
  fs.writeFileSync('audit-out/external.json', JSON.stringify(res)); console.log('links', res.length)
  return }
  // The live site, read only, one page at a time.
  fs.mkdirSync('audit-out/live', { recursive: true })
  const pages = JSON.parse(fs.readFileSync('src/data/post-64/pages.json', 'utf8')).map((p) => p.path).concat('/who-we-are/', '/who-we-are/our-organization/')
  const live = []
  for (const p of new Set(pages)) { try { const r = await get('https://americanlegionpost64.org' + p); const t = await r.text(); live.push({ p, s: r.status, to: r.url }); fs.writeFileSync('audit-out/live/' + (p.replaceAll('/', '_') || '_') + '.html', t) } catch (e) { live.push({ p, s: 0, e: String(e).slice(0, 100) }) } await new Promise((r) => setTimeout(r, 400)) }
  for (const s of ['/sitemap.xml', '/post-sitemap.xml', '/page-sitemap.xml', '/project-sitemap.xml']) { try { const r = await get('https://americanlegionpost64.org' + s); fs.writeFileSync('audit-out/live/sitemap' + s.replaceAll('/', '_'), await r.text()); live.push({ p: s, s: r.status }) } catch (e) { live.push({ p: s, s: 0 }) } }
  fs.writeFileSync('audit-out/live.json', JSON.stringify(live)); console.log('live', live.length)
})()
