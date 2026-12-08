// Downloads one small logo per AI tool into public/logos/<slug>.webp, so the directory serves
// logos from its own domain instead of waiting on third-party favicon services in the browser.
//
//   npm run logos            fetch logos that are missing
//   npm run logos -- --force fetch every logo again
//
// Source: Google's favicon service at 128px. When that only has a tiny icon (under 32px, often a
// generic globe), the site's own apple-touch-icon, the icon its homepage declares and icon.horse (which
// also reads .ico files) are tried in turn. Every logo is resized to 64x64 WebP. Tools with no icon anywhere get the page's letter fallback.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DATA = path.join(ROOT, 'public', 'data', 'ai-tools.json')
const OUT = path.join(ROOT, 'public', 'logos')
const FORCE = process.argv.includes('--force')
const CONCURRENCY = 8
const SIZE = 64

async function download(url) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (logo fetcher)' } })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const type = res.headers.get('content-type') || ''
  if (!type.startsWith('image/')) throw new Error(`not an image (${type || 'no type'})`)
  // icon.horse answers every domain; a generated letter is marked with this header and is no better than the page's own letter.
  if (res.headers.get('x-icon-fallback') === 'true') throw new Error('placeholder icon')
  return Buffer.from(await res.arrayBuffer())
}

/** The best icon a site's homepage declares in <link rel="icon"> or <link rel="apple-touch-icon"> (ICO files skipped: sharp cannot read them). */
async function declaredIcon(site) {
  try {
    const res = await fetch(site.href, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (logo fetcher)' } })
    if (!res.ok) return null
    const html = (await res.text()).slice(0, 200000)
    const links = [...html.matchAll(/<link\s[^>]*>/gi)].map((m) => m[0]).filter((tag) => /rel=["'][^"']*(icon|apple-touch-icon)[^"']*["']/i.test(tag))
    const hrefs = links.map((tag) => {
      const href = tag.match(/href=["']([^"']+)["']/i)?.[1]
      const size = Number(tag.match(/sizes=["'](\d+)x/i)?.[1] ?? (/apple-touch-icon/i.test(tag) ? 180 : 0))
      return href && !/\.ico(\?|$)/i.test(href) && !href.startsWith('data:') ? { url: new URL(href, res.url).href, size } : null
    }).filter(Boolean)
    hrefs.sort((a, b) => b.size - a.size)
    return hrefs[0]?.url ?? null
  } catch {
    return null
  }
}

async function width(buffer) {
  try {
    return (await sharp(buffer).metadata()).width ?? 0
  } catch {
    return 0
  }
}

async function fetchLogo(tool) {
  const site = new URL(tool.website.startsWith('http') ? tool.website : `https://${tool.website}`)
  const host = site.hostname.replace(/^www\./, '')
  let best = null
  let bestWidth = 0
  const sources = [
    `https://www.google.com/s2/favicons?domain=${host}&sz=128`,
    `${site.origin}/apple-touch-icon.png`,
    () => declaredIcon(site),
    `https://icon.horse/icon/${host}`,
  ]
  for (const source of sources) {
    const url = typeof source === 'function' ? await source() : source
    if (!url) continue
    try {
      const buffer = await download(url)
      const w = await width(buffer)
      if (w > bestWidth) { best = buffer; bestWidth = w }
      if (w >= 32) break
    } catch {
      // try the next source
    }
  }
  if (!best) throw new Error('no source returned an image')
  const webp = await sharp(best).resize(SIZE, SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 82 }).toBuffer()
  await fs.writeFile(path.join(OUT, `${tool.slug}.webp`), webp)
  return bestWidth
}

const tools = JSON.parse(await fs.readFile(DATA, 'utf8'))
await fs.mkdir(OUT, { recursive: true })
const existing = new Set(await fs.readdir(OUT))
const queue = tools.filter((t) => FORCE || !existing.has(`${t.slug}.webp`))
const failed = []
const small = []
let done = 0

async function worker() {
  for (let tool = queue.shift(); tool; tool = queue.shift()) {
    try {
      const w = await fetchLogo(tool)
      if (w < 32) small.push(`${tool.slug} (${w}px)`)
    } catch (error) {
      failed.push(`${tool.slug}: ${error.message}`)
    }
    done += 1
  }
}

const total = queue.length
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
console.log(`Logos: ${done - failed.length} saved, ${failed.length} failed, ${tools.length - total} already present.`)
if (small.length) console.log(`Only a small icon was found for ${small.length}: ${small.join(', ')}`)
if (failed.length) console.log(`Failed:\n  ${failed.join('\n  ')}`)

// Which tools have a local logo, so pages ask for /logos/<slug>.webp only when it exists and show the
// letter straight away for the few tools no source has an icon for.
const files = new Set(await fs.readdir(OUT))
const have = tools.filter((t) => files.has(`${t.slug}.webp`)).map((t) => t.slug).sort()
const none = tools.filter((t) => !files.has(`${t.slug}.webp`)).map((t) => t.slug).sort()
await fs.writeFile(path.join(ROOT, 'src', 'data', 'tool-logos.json'), `${JSON.stringify({ have, none })}\n`)
console.log(`Wrote src/data/tool-logos.json: ${have.length} with a logo, ${none.length} without.`)
