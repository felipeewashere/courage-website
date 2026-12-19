// Pulls the site's outside data and saves it under public/data/.
// Runs before `npm run dev` and `npm run build`; the Pages workflow reruns it on a schedule so the site stays fresh.
//   showcases.json  latest uploads of our YouTube channels, newest first
//   executors.json  executor list and current Roblox versions from the WEAO tracker (the page also asks WEAO live and
//                   falls back to this copy), plus the website icon of every executor WEAO has no logo for
//   rates.json      what one US dollar is worth, for the currency switch
//   covers.json     Roblox game thumbnails by script slug, copied to public/covers/
//   stock.json      keys left per SellAuth product. Needs SELLAUTH_API_KEY (a restricted key: Products = View, nothing else)
// A source that fails keeps its previous file, so a bad network never empties a page.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const CHANNELS = ['UCzMISdSXFr2z4Z-Uvv5NnNQ', 'UCSkjIHvTx1SSaMorzjsgkeg'] // Courage Hub, AstroSama
const UNIVERSE = Object.fromEntries(JSON.parse(fs.readFileSync(new URL('../src/games.json', import.meta.url), 'utf8')).map((g) => [g.slug, g.universe]))

const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data')
fs.mkdirSync(out, { recursive: true })
const save = (name, data) => fs.writeFileSync(path.join(out, name), JSON.stringify(data))
const keep = (name, fallback) => { if (!fs.existsSync(path.join(out, name))) save(name, fallback) }
const get = async (url, headers = {}) => {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r
}
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")

/** The newest 15 uploads of a channel. YouTube's feed is down now and then; the channel's page is the second way in. */
async function uploads(channel, known) {
  try {
    const xml = await (await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel}`)).text()
    return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
      id: e.match(/<yt:videoId>([^<]+)/)[1], title: unescape(e.match(/<title>([^<]*)/)[1]), published: e.match(/<published>([^<]+)/)[1], channel,
    }))
  } catch { /* on to the page */ }
  const page = async (path) => (await get(`https://www.youtube.com/${path}`, { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0', 'Accept-Language': 'en', Cookie: 'SOCS=CAI' })).text()
  const ids = [...new Set([...(await page(`channel/${channel}/videos`)).matchAll(/"(?:contentId|videoId)":"([\w-]{11})"/g)].map((m) => m[1]))].slice(0, 15)
  if (!ids.length) throw new Error(`no videos found for ${channel}`)
  const list = []
  for (const id of ids) { // the title and the exact date are on the video's own page
    const old = known.find((v) => v.id === id)
    if (old) { list.push({ id, title: old.title, published: old.published, channel }); continue }
    const html = await page(`watch?v=${id}`), of = (name) => html.match(new RegExp(`<meta (?:itemprop|name)="${name}" content="([^"]*)"`))?.[1]
    if (html.includes(`"externalChannelId":"${channel}"`) && of('datePublished')) list.push({ id, title: unescape(of('title')), published: of('datePublished'), channel })
  }
  return list
}

async function showcases() {
  const file = path.join(out, 'showcases.json'), known = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : []
  const lists = await Promise.all(CHANNELS.map((c) => uploads(c, known).catch((e) => { console.warn(`showcases: ${e.message}`); return known.filter((v) => v.channel === c) })))
  save('showcases.json', lists.flat().sort((a, b) => new Date(b.published) - new Date(a.published)))
  return lists.map((l) => `${l.length} videos`).join(' + ')
}

async function executors() {
  const ua = { 'User-Agent': 'WEAO-3PService' }
  const [all, versions] = await Promise.all([
    get('https://weao.xyz/api/status/exploits', ua).then((r) => r.json()),
    get('https://weao.xyz/api/versions/current', ua).then((r) => r.json()).catch(() => null),
  ])
  const list = all.filter((e) => !e.hidden).map(({ purchaselink, roleId, trackerId, __v, ...e }) => e)
  const icons = {}
  await Promise.all(list.filter((e) => !e.slug?.logo && e.websitelink).map(async (e) => {
    const host = new URL(e.websitelink).hostname
    if (/(^|\.)(discord\.(gg|com)|github\.com)$/.test(host)) return
    const r = await get(`https://www.google.com/s2/favicons?sz=128&domain=${host}`).catch(() => null) // 404 when the site has no icon
    const body = r && Buffer.from(await r.arrayBuffer())
    if (body?.length > 300) icons[e.title] = `data:${r.headers.get('content-type')};base64,${body.toString('base64')}`
  }))
  save('executors.json', { fetched: new Date().toISOString(), versions, list, icons })
  return `${list.length} executors, ${Object.keys(icons).length} site icons`
}

async function rates() {
  const { rates: all } = await (await get('https://open.er-api.com/v6/latest/USD')).json()
  save('rates.json', Object.fromEntries(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'BRL', 'MXN', 'TRY', 'PLN', 'INR', 'PHP', 'JPY'].map((c) => [c, all[c]])))
  return 'ok'
}

async function covers() {
  const ids = Object.values(UNIVERSE).join(',')
  const { data } = await (await get(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${ids}&countPerUniverse=1&defaults=true&size=768x432&format=Webp&isCircular=false`)).json()
  const byId = Object.fromEntries(data.map((d) => [d.universeId, d.thumbnails?.[0]?.imageUrl]))
  const dir = new URL('../public/covers/', import.meta.url), map = {}
  fs.mkdirSync(dir, { recursive: true })
  await Promise.all(Object.entries(UNIVERSE).map(async ([slug, id]) => { // copies: Roblox's own links expire
    if (!byId[id]) return
    fs.writeFileSync(new URL(`${slug}.webp`, dir), Buffer.from(await (await get(byId[id])).arrayBuffer()))
    map[slug] = `covers/${slug}.webp`
  }))
  save('covers.json', map)
  return `${Object.keys(map).length} covers`
}

/** Without a key, or when the shop does not answer, the site shows no stock instead of an old number. */
async function stock() {
  const key = process.env.SELLAUTH_API_KEY, left = {}
  try {
    if (!key) return 'no SELLAUTH_API_KEY, not shown'
    const config = fs.readFileSync(new URL('../src/config.ts', import.meta.url), 'utf8'), shop = config.match(/shopId: (\d+)/)[1]
    for (const [, product, variant] of config.matchAll(/product: (\d+), variant: (\d+)/g)) {
      const p = await (await get(`https://api.sellauth.com/v1/shops/${shop}/products/${product}`, { Authorization: `Bearer ${key}`, Accept: 'application/json' })).json()
      const n = (p.data ?? p).variants?.find((v) => v.id === +variant)?.stock
      if (typeof n !== 'number') throw new Error(`no stock in the answer for product ${product}`)
      if (n >= 0) left[product] = n // -1 is unlimited
    }
    return JSON.stringify(left)
  } catch (e) { for (const k in left) delete left[k]; throw e } finally { save('stock.json', left) }
}

for (const [name, job, fallback] of [['stock.json', stock, {}], ['showcases.json', showcases, []], ['executors.json', executors, { fetched: null, versions: null, list: [], icons: {} }], ['rates.json', rates, { USD: 1 }], ['covers.json', covers, {}]]) {
  try { console.log(`${name}: ${await job()}`) } catch (e) { keep(name, fallback); console.warn(`${name}: kept the old file (${e.message})`) }
}
