'use client'

import { useState } from 'react'
import QRCode from 'qrcode'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { formatIN } from '@/lib/daily-tools/calc/format'
import { hslToRgb, parseColor, rgbToHsl, toHex, type RGB } from '@/lib/daily-tools/color'
import { beautifyCss, decodeJwt, describeCron, formatSql, md5, minifyCss, minifyHtml, minifySql, nextRuns, parseCron } from '@/lib/daily-tools/more/dev'
import { formatBytes } from '../download'
import { copyText } from '../ui'
import FormTool from './FormTool'
import type { Output, ToolDef, Values } from './types'

const esc = (s: string) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const lines = (s: string) => String(s ?? '').split('\n').map((l) => l.trim()).filter(Boolean)
const isUrl = (s: string) => { try { const u = new URL(s); return u.protocol === 'http:' || u.protocol === 'https:' } catch { return false } }

/** One object URL per uploaded file, reused across re-renders so previews do not leak memory. */
const fileUrls = new WeakMap<File, string>()
const urlOf = (f: unknown) => { if (!(f instanceof File)) return ''; let u = fileUrls.get(f); if (!u) { u = URL.createObjectURL(f); fileUrls.set(f, u) } return u }

// ───────────────────────── YouTube helpers

export function youtubeId(input: string): string | null {
  const s = input.trim()
  if (/^[\w-]{11}$/.test(s)) return s
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`)
    if (u.hostname === 'youtu.be') return u.pathname.slice(1, 12) || null
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) {
      const v = u.searchParams.get('v'); if (v && /^[\w-]{11}$/.test(v)) return v
      const m = u.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{11})/); if (m) return m[1]
    }
  } catch { /* not a URL */ }
  return null
}
const toSeconds = (t: string) => { const p = t.trim().split(':').map(Number); if (!p.length || p.some((x) => !Number.isFinite(x) || x < 0)) return NaN; return p.reduce((a, b) => a * 60 + b, 0) }
const fmtTime = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60); return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}` }

// ───────────────────────── Text measuring for the SERP preview (Google truncates by pixel width)

let measureCtx: CanvasRenderingContext2D | null = null
function textWidth(text: string, font: string): number {
  if (typeof document === 'undefined') return text.length * 9
  measureCtx ??= document.createElement('canvas').getContext('2d')
  if (!measureCtx) return text.length * 9
  measureCtx.font = font
  return measureCtx.measureText(text).width
}
function truncatePx(text: string, max: number, font: string): { text: string; cut: boolean } {
  if (textWidth(text, font) <= max) return { text, cut: false }
  let lo = 0, hi = text.length
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (textWidth(text.slice(0, mid) + '…', font) <= max) lo = mid; else hi = mid - 1 }
  return { text: text.slice(0, lo).replace(/\s+\S*$/, '') + ' …', cut: true }
}

// ───────────────────────── Colour names (CSS named colours)

const CSS_COLORS = 'aliceblue:f0f8ff,antiquewhite:faebd7,aqua:00ffff,aquamarine:7fffd4,azure:f0ffff,beige:f5f5dc,bisque:ffe4c4,black:000000,blanchedalmond:ffebcd,blue:0000ff,blueviolet:8a2be2,brown:a52a2a,burlywood:deb887,cadetblue:5f9ea0,chartreuse:7fff00,chocolate:d2691e,coral:ff7f50,cornflowerblue:6495ed,cornsilk:fff8dc,crimson:dc143c,cyan:00ffff,darkblue:00008b,darkcyan:008b8b,darkgoldenrod:b8860b,darkgray:a9a9a9,darkgreen:006400,darkkhaki:bdb76b,darkmagenta:8b008b,darkolivegreen:556b2f,darkorange:ff8c00,darkorchid:9932cc,darkred:8b0000,darksalmon:e9967a,darkseagreen:8fbc8f,darkslateblue:483d8b,darkslategray:2f4f4f,darkturquoise:00ced1,darkviolet:9400d3,deeppink:ff1493,deepskyblue:00bfff,dimgray:696969,dodgerblue:1e90ff,firebrick:b22222,floralwhite:fffaf0,forestgreen:228b22,fuchsia:ff00ff,gainsboro:dcdcdc,ghostwhite:f8f8ff,gold:ffd700,goldenrod:daa520,gray:808080,green:008000,greenyellow:adff2f,honeydew:f0fff0,hotpink:ff69b4,indianred:cd5c5c,indigo:4b0082,ivory:fffff0,khaki:f0e68c,lavender:e6e6fa,lavenderblush:fff0f5,lawngreen:7cfc00,lemonchiffon:fffacd,lightblue:add8e6,lightcoral:f08080,lightcyan:e0ffff,lightgoldenrodyellow:fafad2,lightgray:d3d3d3,lightgreen:90ee90,lightpink:ffb6c1,lightsalmon:ffa07a,lightseagreen:20b2aa,lightskyblue:87cefa,lightslategray:778899,lightsteelblue:b0c4de,lightyellow:ffffe0,lime:00ff00,limegreen:32cd32,linen:faf0e6,magenta:ff00ff,maroon:800000,mediumaquamarine:66cdaa,mediumblue:0000cd,mediumorchid:ba55d3,mediumpurple:9370db,mediumseagreen:3cb371,mediumslateblue:7b68ee,mediumspringgreen:00fa9a,mediumturquoise:48d1cc,mediumvioletred:c71585,midnightblue:191970,mintcream:f5fffa,mistyrose:ffe4e1,moccasin:ffe4b5,navajowhite:ffdead,navy:000080,oldlace:fdf5e6,olive:808000,olivedrab:6b8e23,orange:ffa500,orangered:ff4500,orchid:da70d6,palegoldenrod:eee8aa,palegreen:98fb98,paleturquoise:afeeee,palevioletred:db7093,papayawhip:ffefd5,peachpuff:ffdab9,peru:cd853f,pink:ffc0cb,plum:dda0dd,powderblue:b0e0e6,purple:800080,rebeccapurple:663399,red:ff0000,rosybrown:bc8f8f,royalblue:4169e1,saddlebrown:8b4513,salmon:fa8072,sandybrown:f4a460,seagreen:2e8b57,seashell:fff5ee,sienna:a0522d,silver:c0c0c0,skyblue:87ceeb,slateblue:6a5acd,slategray:708090,snow:fffafa,springgreen:00ff7f,steelblue:4682b4,tan:d2b48c,teal:008080,thistle:d8bfd8,tomato:ff6347,turquoise:40e0d0,violet:ee82ee,wheat:f5deb3,white:ffffff,whitesmoke:f5f5f5,yellow:ffff00,yellowgreen:9acd32'
  .split(',').map((x) => { const [n, h] = x.split(':'); return { name: n, hex: `#${h.toUpperCase()}`, rgb: parseColor(`#${h}`)! } })
const EXTRA_COLORS = 'Saffron:F4C430,Haldi Yellow:E3A857,Mehendi Green:6E7F3A,Peacock Blue:005F69,Rani Pink:E0218A,Sindoor Red:C41E3A,Mustard:FFDB58,Terracotta:E2725B,Navy Blue:1F3A5F,Teal Blue:367588,Mint:98FF98,Lilac:C8A2C8,Peach:FFE5B4,Maroon Red:7B1E1E,Rust:B7410E,Olive Green:708238,Charcoal:36454F,Off White:FAF9F6,Cream:FFFDD0,Sky Blue:87CEEB,Emerald:50C878,Ruby:E0115F,Sapphire:0F52BA,Champagne:F7E7CE,Burgundy:800020,Mauve:E0B0FF,Sage:B2AC88,Blush:DE5D83,Indigo Dye:091F92,Cobalt:0047AB,Coral Pink:F88379,Copper:B87333,Bronze:CD7F32,Pearl:EAE0C8,Lemon:FFF44F,Pista Green:93C572,Onion Pink:E8A0A6,Bottle Green:006A4E,Royal Purple:7851A9,Midnight:191970'
  .split(',').map((x) => { const [n, h] = x.split(':'); return { name: n, hex: `#${h}`, rgb: parseColor(`#${h}`)! } })
const ALL_COLORS = [...CSS_COLORS.map((c) => ({ ...c, name: c.name.replace(/(dark|light|medium|pale|deep|hot|dim|dodger|fire|forest|ghost|lawn|lemon|mint|misty|navajo|old|olive|orange|papaya|peach|powder|rosy|royal|saddle|sandy|sea|spring|steel|yellow|green|blue|white|gray|red|violet|slate|sky|cornflower|cadet|blanched|floral|golden|indian|lime|antique|alice|midnight|rebecca|honey|lavender)(?=[a-z])/g, '$1 ').replace(/\b\w/g, (m) => m.toUpperCase()) })), ...EXTRA_COLORS]

function labDistance(a: RGB, b: RGB): number {
  // CIE76 in Lab space: close enough to how people judge "nearest colour".
  const lab = ({ r, g, b: bb }: RGB) => {
    const f = (c: number) => { c /= 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92 }
    const R = f(r), G = f(g), B = f(bb)
    const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883
    const t = (x: number) => (x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116)
    return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))]
  }
  const [l1, a1, b1] = lab(a), [l2, a2, b2] = lab(b)
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2)
}

// ───────────────────────── Palette generation

function paletteFrom(base: RGB | null, mode: string, count: number): string[] {
  const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
  const hsl = base ? rgbToHsl(base) : { h: rnd() * 360, s: 55 + rnd() * 30, l: 45 + rnd() * 15 }
  const H = (h: number) => ((h % 360) + 360) % 360
  const mk = (h: number, s: number, l: number) => toHex(hslToRgb(H(h), Math.max(0, Math.min(100, s)), Math.max(0, Math.min(100, l))))
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1)
    switch (mode) {
      case 'analogous': out.push(mk(hsl.h - 40 + 80 * t, hsl.s, hsl.l + (t - 0.5) * 20)); break
      case 'monochrome': out.push(mk(hsl.h, hsl.s, 15 + 70 * t)); break
      case 'complementary': out.push(i % 2 ? mk(hsl.h + 180, hsl.s, 30 + 50 * t) : mk(hsl.h, hsl.s, 30 + 50 * t)); break
      case 'triadic': out.push(mk(hsl.h + 120 * (i % 3), hsl.s, hsl.l + (Math.floor(i / 3) % 2 ? 18 : 0))); break
      case 'pastel': out.push(mk(hsl.h + (360 / count) * i, 60 + rnd() * 20, 80 + rnd() * 8)); break
      case 'earthy': out.push(mk(20 + rnd() * 60, 25 + rnd() * 30, 25 + rnd() * 45)); break
      case 'vibrant': out.push(mk(hsl.h + (360 / count) * i, 80 + rnd() * 15, 50 + rnd() * 8)); break
      default: out.push(mk(hsl.h + (rnd() - 0.5) * 140, hsl.s + (rnd() - 0.5) * 30, 20 + rnd() * 65))
    }
  }
  return mode === 'monochrome' ? out : out
}

const textOn = (hex: string) => { const c = parseColor(hex)!; return (c.r * 299 + c.g * 587 + c.b * 114) / 1000 > 150 ? '#111' : '#fff' }

// ───────────────────────── Views

function JsonNode({ k, v, depth, filter }: { k: string; v: unknown; depth: number; filter: string }) {
  const isObj = v !== null && typeof v === 'object'
  const color = typeof v === 'string' ? 'text-emerald-700 dark:text-emerald-400' : typeof v === 'number' ? 'text-blue-700 dark:text-blue-400' : typeof v === 'boolean' ? 'text-purple-700 dark:text-purple-400' : 'text-zinc-500'
  if (!isObj) {
    const text = typeof v === 'string' ? `"${v}"` : String(v)
    if (filter && !`${k} ${text}`.toLowerCase().includes(filter)) return null
    return <div className="py-0.5 pl-4"><span className="text-rose-700 dark:text-rose-300">{k}</span>{k && ': '}<span className={`${color} break-all`}>{text}</span></div>
  }
  const entries = Object.entries(v as object)
  const label = Array.isArray(v) ? `[${entries.length}]` : `{${entries.length}}`
  return (
    <details open={depth < 2 || !!filter} className="pl-4">
      <summary className="cursor-pointer select-none py-0.5"><span className="text-rose-700 dark:text-rose-300">{k}</span>{k && ' '}<span className="text-zinc-500">{label}</span></summary>
      <div className="border-l border-zinc-200 dark:border-zinc-800">{entries.slice(0, 2000).map(([ck, cv]) => <JsonNode key={ck} k={Array.isArray(v) ? `${ck}` : ck} v={cv} depth={depth + 1} filter={filter} />)}{entries.length > 2000 && <div className="pl-4 text-zinc-500">… {entries.length - 2000} more</div>}</div>
    </details>
  )
}

function HighlightedMatches({ text, re }: { text: string; re: RegExp }) {
  const parts: Array<{ t: string; m: boolean }> = []
  let last = 0, guard = 0
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)
  for (const m of text.matchAll(g)) {
    if (++guard > 5000) break
    const i = m.index ?? 0
    if (i > last) parts.push({ t: text.slice(last, i), m: false })
    parts.push({ t: m[0] || '​', m: true })
    last = i + m[0].length
  }
  if (last < text.length) parts.push({ t: text.slice(last), m: false })
  return <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-zinc-200 bg-zinc-50 p-4 font-mono text-[13px] dark:border-zinc-800 dark:bg-zinc-950/50">{parts.map((p, i) => (p.m ? <mark key={i} className="rounded bg-orange-200 px-0.5 text-zinc-900 dark:bg-orange-500/50 dark:text-white">{p.t}</mark> : <span key={i}>{p.t}</span>))}</pre>
}

function RichCopy({ html, label }: { html: string; label: string }) {
  return (
    <button type="button" className="rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600" onClick={async () => {
      try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([html.replace(/<[^>]+>/g, ' ')], { type: 'text/plain' }) })]); (await import('sonner')).toast.success('Copied. Paste it into your email signature settings.') }
      catch { void copyText(html, 'HTML copied') }
    }}>{label}</button>
  )
}

function MarkdownLive({ md }: { md: string }) {
  return <div className="prose prose-zinc max-w-none rounded-2xl border border-zinc-200 p-5 dark:prose-invert dark:border-zinc-800"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml>{md}</ReactMarkdown></div>
}

function PaletteView({ colors }: { colors: string[] }) {
  const [copied, setCopied] = useState('')
  return (
    <div className="flex h-48 overflow-hidden rounded-2xl sm:h-56">
      {colors.map((c) => (
        <button key={c} type="button" onClick={() => { void copyText(c, `${c} copied`); setCopied(c) }} className="group flex flex-1 flex-col justify-end p-2 text-left transition-[flex] hover:flex-[1.4]" style={{ background: c, color: textOn(c) }}>
          <span className="font-mono text-xs font-semibold sm:text-sm">{copied === c ? 'Copied' : c}</span>
        </button>
      ))}
    </div>
  )
}

const DISPOSABLE = new Set('mailinator.com guerrillamail.com 10minutemail.com tempmail.com temp-mail.org yopmail.com trashmail.com getnada.com sharklasers.com dispostable.com maildrop.cc throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com tempail.com moakt.com burnermail.io'.split(' '))
const COMMON_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'icloud.com', 'rediffmail.com', 'protonmail.com', 'live.com', 'aol.com', 'zoho.com']
function lev(a: string, b: string): number { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length] }

async function sha(algo: string, data: Uint8Array): Promise<string> { const buf = await crypto.subtle.digest(algo, data as BufferSource); return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('') }
async function hmac(algo: string, key: string, data: Uint8Array): Promise<string> { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: algo }, false, ['sign']); const s = await crypto.subtle.sign('HMAC', k, data as BufferSource); return Array.from(new Uint8Array(s), (b) => b.toString(16).padStart(2, '0')).join('') }
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0))
async function aesKey(pass: string, salt: Uint8Array) { const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 310_000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) }

const GRADIENT_PRESETS: Record<string, string> = { Sunset: '#ff7e5f 0%\n#feb47b 100%', 'Tomato glow': '#f97316 0%\n#ef4444 50%\n#ec4899 100%', Ocean: '#2193b0 0%\n#6dd5ed 100%', 'Purple haze': '#7f00ff 0%\n#e100ff 100%', Mint: '#00b09b 0%\n#96c93d 100%', Midnight: '#0f2027 0%\n#203a43 50%\n#2c5364 100%', Peach: '#ffecd2 0%\n#fcb69f 100%', Tiranga: '#FF9933 0%\n#FFFFFF 50%\n#138808 100%' }

export const DEFS: Record<string, ToolDef> = {
  'meta-tag-generator': {
    fields: [
      { id: 'title', label: 'Page title', kind: 'text', default: '', wide: true, placeholder: 'Free GST Calculator – Add or Remove GST | Brand' },
      { id: 'desc', label: 'Meta description', kind: 'textarea', rows: 3, default: '' },
      { id: 'url', label: 'Canonical URL', kind: 'text', default: '', placeholder: 'https://example.com/page' },
      { id: 'image', label: 'Share image URL (1200 × 630)', kind: 'text', default: '' },
      { id: 'site', label: 'Site name', kind: 'text', default: '' },
      { id: 'twitter', label: 'X / Twitter handle', kind: 'text', default: '', placeholder: '@brand' },
      { id: 'type', label: 'Page type', kind: 'select', options: ['website', 'article', 'product', 'profile'], default: 'website' },
      { id: 'lang', label: 'Language / locale', kind: 'select', options: ['en_IN', 'en_US', 'en_GB', 'hi_IN'], default: 'en_IN' },
      { id: 'robots', label: 'Search engines', kind: 'select', options: [{ value: 'index, follow', label: 'Index and follow links' }, { value: 'noindex, follow', label: 'Do not index (noindex)' }, { value: 'noindex, nofollow', label: 'Do not index or follow' }], default: 'index, follow' },
      { id: 'theme', label: 'Theme colour (mobile browser bar)', kind: 'color', default: '#f97316' },
    ],
    example: { title: 'Free GST Calculator – Add or Remove GST Instantly', desc: 'Add or remove GST at 5%, 12%, 18% or 28% in one click. See CGST, SGST and IGST split. Free, no sign-up.', url: 'https://example.com/gst-calculator', image: 'https://example.com/og/gst.png', site: 'Example Tools', twitter: '@example' },
    run: (v) => {
      if (!v.title && !v.desc) return { note: 'Start typing a title and description; the tags appear as you type.' }
      const t = esc(v.title), d = esc(v.desc), url = esc(v.url), img = esc(v.image)
      const tags = [
        '<meta charset="utf-8" />', '<meta name="viewport" content="width=device-width, initial-scale=1" />',
        t && `<title>${t}</title>`, d && `<meta name="description" content="${d}" />`, url && `<link rel="canonical" href="${url}" />`,
        `<meta name="robots" content="${v.robots}" />`, v.theme && `<meta name="theme-color" content="${esc(v.theme)}" />`, '',
        '<!-- Open Graph (Facebook, LinkedIn, WhatsApp) -->', `<meta property="og:type" content="${v.type}" />`, t && `<meta property="og:title" content="${t}" />`, d && `<meta property="og:description" content="${d}" />`,
        url && `<meta property="og:url" content="${url}" />`, img && `<meta property="og:image" content="${img}" />`, img && '<meta property="og:image:width" content="1200" />', img && '<meta property="og:image:height" content="630" />',
        v.site && `<meta property="og:site_name" content="${esc(v.site)}" />`, `<meta property="og:locale" content="${v.lang}" />`, '',
        '<!-- X (Twitter) -->', `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}" />`, v.twitter && `<meta name="twitter:site" content="${esc(v.twitter.startsWith('@') ? v.twitter : `@${v.twitter}`)}" />`, t && `<meta name="twitter:title" content="${t}" />`, d && `<meta name="twitter:description" content="${d}" />`, img && `<meta name="twitter:image" content="${img}" />`,
      ].filter((x) => x !== false && x !== undefined && x !== null)
      const tl = String(v.title).length, dl = String(v.desc).length
      return {
        stats: [{ label: 'Title length', value: `${tl} chars`, tone: tl === 0 ? 'bad' : tl > 60 ? 'warn' : tl < 30 ? 'warn' : 'good', sub: '30 to 60 is ideal' }, { label: 'Description length', value: `${dl} chars`, tone: dl === 0 ? 'bad' : dl > 160 || dl < 70 ? 'warn' : 'good', sub: '70 to 160 is ideal' }],
        blocks: [{ label: 'Paste inside <head>', text: tags.join('\n').replace(/\n{3,}/g, '\n\n'), filename: 'meta-tags.html', mime: 'text/html' }],
        note: v.url && !isUrl(v.url) ? 'The canonical URL should be a full address starting with https://.' : 'The keywords meta tag is left out on purpose: Google ignores it.',
      }
    },
  },

  'schema-markup-generator': {
    fields: [
      { id: 'type', label: 'Schema type', kind: 'select', options: ['Organization', 'LocalBusiness', 'Article', 'Product', 'FAQPage', 'BreadcrumbList', 'Event', 'Person', 'WebSite'], default: 'LocalBusiness' },
      { id: 'name', label: 'Name / headline', kind: 'text', default: '' },
      { id: 'url', label: 'URL', kind: 'text', default: '' },
      { id: 'image', label: 'Image or logo URL', kind: 'text', default: '', show: (v) => !['BreadcrumbList', 'FAQPage', 'WebSite'].includes(v.type) },
      { id: 'desc', label: 'Description', kind: 'textarea', rows: 2, default: '', show: (v) => !['BreadcrumbList', 'FAQPage'].includes(v.type) },
      { id: 'phone', label: 'Phone', kind: 'text', default: '', show: (v) => ['Organization', 'LocalBusiness'].includes(v.type) },
      { id: 'street', label: 'Street address', kind: 'text', default: '', show: (v) => ['LocalBusiness', 'Event'].includes(v.type) },
      { id: 'city', label: 'City', kind: 'text', default: '', show: (v) => ['LocalBusiness', 'Event'].includes(v.type) },
      { id: 'region', label: 'State', kind: 'text', default: '', show: (v) => v.type === 'LocalBusiness' },
      { id: 'pin', label: 'PIN code', kind: 'text', default: '', show: (v) => v.type === 'LocalBusiness' },
      { id: 'hours', label: 'Opening hours', kind: 'text', default: 'Mo-Sa 10:00-20:00', show: (v) => v.type === 'LocalBusiness' },
      { id: 'price', label: 'Price range / price', kind: 'text', default: '', placeholder: '₹₹ or 1499', show: (v) => ['LocalBusiness', 'Product', 'Event'].includes(v.type) },
      { id: 'author', label: 'Author', kind: 'text', default: '', show: (v) => v.type === 'Article' },
      { id: 'date', label: 'Published / start date', kind: 'date', default: '', show: (v) => ['Article', 'Event'].includes(v.type) },
      { id: 'brand', label: 'Brand', kind: 'text', default: '', show: (v) => v.type === 'Product' },
      { id: 'rating', label: 'Average rating (optional)', kind: 'text', default: '', placeholder: '4.6', show: (v) => ['Product', 'LocalBusiness'].includes(v.type) },
      { id: 'reviews', label: 'Number of reviews', kind: 'text', default: '', show: (v) => ['Product', 'LocalBusiness'].includes(v.type) },
      { id: 'same', label: 'Social profile URLs, one per line', kind: 'textarea', rows: 2, default: '', show: (v) => ['Organization', 'LocalBusiness', 'Person'].includes(v.type) },
      { id: 'faq', label: 'Questions and answers ("Q: ..." then "A: ...")', kind: 'textarea', rows: 6, default: 'Q: Do you deliver on Sundays?\nA: Yes, between 10 am and 6 pm.\nQ: Can I pay by UPI?\nA: Yes, all UPI apps are accepted.', show: (v) => v.type === 'FAQPage' },
      { id: 'crumbs', label: 'Breadcrumb trail: "Name | URL" per line', kind: 'textarea', rows: 4, default: 'Home | https://example.com/\nTools | https://example.com/tools\nGST Calculator | https://example.com/tools/gst', show: (v) => v.type === 'BreadcrumbList' },
    ],
    run: (v) => {
      const o: Record<string, unknown> = { '@context': 'https://schema.org', '@type': v.type }
      const put = (k: string, x: unknown) => { if (x !== '' && x !== undefined && x !== null && !(Array.isArray(x) && !x.length)) o[k] = x }
      if (v.type === 'FAQPage') {
        const qa: Array<{ q: string; a: string }> = []
        for (const l of String(v.faq).split('\n')) { const m = l.match(/^\s*(Q|A)\s*[:.-]\s*(.+)$/i); if (!m) continue; if (m[1].toUpperCase() === 'Q') qa.push({ q: m[2].trim(), a: '' }); else if (qa.length) qa[qa.length - 1].a += (qa[qa.length - 1].a ? ' ' : '') + m[2].trim() }
        put('mainEntity', qa.filter((x) => x.a).map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })))
      } else if (v.type === 'BreadcrumbList') {
        put('itemListElement', lines(v.crumbs).map((l, i) => { const [name, item] = l.split('|').map((s) => s.trim()); return { '@type': 'ListItem', position: i + 1, name, ...(item ? { item } : {}) } }))
      } else {
        put(v.type === 'Article' ? 'headline' : 'name', v.name); put('url', v.url); put(v.type === 'Organization' ? 'logo' : 'image', v.image); put('description', v.desc); put('telephone', v.phone)
        if (v.type === 'LocalBusiness' || v.type === 'Event') {
          const addr = { '@type': 'PostalAddress', streetAddress: v.street || undefined, addressLocality: v.city || undefined, addressRegion: v.region || undefined, postalCode: v.pin || undefined, addressCountry: 'IN' }
          if (v.type === 'LocalBusiness') put('address', addr); else put('location', { '@type': 'Place', name: v.city || v.street, address: addr })
        }
        if (v.type === 'LocalBusiness') { put('openingHours', v.hours); put('priceRange', v.price) }
        if (v.type === 'Article') { put('author', v.author ? { '@type': 'Person', name: v.author } : ''); put('datePublished', v.date) }
        if (v.type === 'Event') { put('startDate', v.date); put('eventStatus', 'https://schema.org/EventScheduled'); if (v.price) put('offers', { '@type': 'Offer', price: v.price, priceCurrency: 'INR', url: v.url || undefined }) }
        if (v.type === 'Product') { put('brand', v.brand ? { '@type': 'Brand', name: v.brand } : ''); if (v.price) put('offers', { '@type': 'Offer', price: String(v.price).replace(/[^\d.]/g, ''), priceCurrency: 'INR', availability: 'https://schema.org/InStock', url: v.url || undefined }) }
        if (v.rating && v.reviews) put('aggregateRating', { '@type': 'AggregateRating', ratingValue: v.rating, reviewCount: v.reviews })
        put('sameAs', lines(v.same))
        if (v.type === 'WebSite' && v.url) put('potentialAction', { '@type': 'SearchAction', target: `${String(v.url).replace(/\/$/, '')}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' })
      }
      const json = JSON.stringify(o, null, 2)
      return {
        blocks: [{ label: 'JSON-LD (paste into the page <head> or <body>)', text: `<script type="application/ld+json">\n${json}\n</script>`, filename: 'schema.html', mime: 'text/html', rows: 16 }],
        note: v.type === 'FAQPage' ? 'Valid schema, but Google stopped showing FAQ rich results in 2026. It still helps other search and AI systems understand your Q&A. Only mark up questions that are visible on the page.' : v.rating ? 'Only add ratings that come from real reviews shown on the page; made-up ratings can earn a manual penalty.' : 'Test it with Google’s Rich Results Test or the Schema Markup Validator (validator.schema.org) before publishing.',
      }
    },
  },

  'robots-txt-generator': {
    fields: [
      { id: 'preset', label: 'Start from', kind: 'select', options: [{ value: 'allow', label: 'Allow everything' }, { value: 'wp', label: 'WordPress site' }, { value: 'shop', label: 'Online store' }, { value: 'block', label: 'Block everything (staging site)' }], default: 'allow' },
      { id: 'disallow', label: 'Paths to block, one per line', kind: 'textarea', rows: 4, default: '/admin/\n/cart\n/search', mono: true },
      { id: 'allow', label: 'Paths to allow inside blocked ones (optional)', kind: 'textarea', rows: 2, default: '', mono: true },
      { id: 'sitemap', label: 'Sitemap URL', kind: 'text', default: '', placeholder: 'https://example.com/sitemap.xml' },
      { id: 'ai', label: 'AI crawlers', kind: 'segmented', options: [{ value: 'allow', label: 'Allow' }, { value: 'train', label: 'Block AI training only' }, { value: 'all', label: 'Block all AI bots' }], default: 'allow', hint: 'Blocking training bots keeps you visible in AI search answers (they use separate search crawlers).' },
      { id: 'delay', label: 'Crawl-delay for Bing/Yandex (seconds, optional)', kind: 'text', default: '' },
    ],
    run: (v) => {
      const out: string[] = []
      const presetDis = v.preset === 'wp' ? ['/wp-admin/', '/?s=', '/search/'] : v.preset === 'shop' ? ['/cart', '/checkout', '/account', '/*?sort=', '/*?filter='] : []
      const dis = v.preset === 'block' ? ['/'] : [...new Set([...presetDis, ...lines(v.disallow)])]
      const allow = v.preset === 'wp' ? ['/wp-admin/admin-ajax.php', ...lines(v.allow)] : lines(v.allow)
      out.push('User-agent: *')
      for (const a of allow) out.push(`Allow: ${a}`)
      for (const d of dis) out.push(`Disallow: ${d}`)
      if (!dis.length) out.push('Disallow:')
      if (v.delay && /^\d+$/.test(v.delay)) out.push('', 'User-agent: bingbot', `Crawl-delay: ${v.delay}`, '', 'User-agent: Yandex', `Crawl-delay: ${v.delay}`)
      const training = ['GPTBot', 'Google-Extended', 'CCBot', 'ClaudeBot', 'anthropic-ai', 'Bytespider', 'Applebot-Extended', 'meta-externalagent', 'cohere-ai', 'Diffbot', 'Omgilibot']
      const search = ['OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'Perplexity-User', 'Claude-SearchBot', 'Claude-User']
      if (v.ai !== 'allow') for (const bot of v.ai === 'all' ? [...training, ...search] : training) out.push('', `User-agent: ${bot}`, 'Disallow: /')
      if (v.sitemap) out.push('', `Sitemap: ${v.sitemap}`)
      const warn = dis.includes('/') && v.preset !== 'block' ? 'You are blocking the whole site with "Disallow: /". Remove it unless that is what you want.' : ''
      return { blocks: [{ label: 'robots.txt', text: out.join('\n') + '\n', filename: 'robots.txt', mime: 'text/plain' }], note: warn || 'Upload it to the root of your domain (example.com/robots.txt). robots.txt stops crawling, not indexing: to keep a page out of Google, use a noindex tag and let Google crawl it. Do not block CSS or JS files.' }
    },
  },

  'htaccess-generator': {
    fields: [
      { id: 'https', label: 'Force HTTPS', kind: 'checkbox', default: true },
      { id: 'www', label: 'Preferred domain', kind: 'segmented', options: [{ value: 'keep', label: 'Leave as is' }, { value: 'www', label: 'Always www' }, { value: 'nowww', label: 'Never www' }], default: 'keep' },
      { id: 'ext', label: 'Hide .html / .php extensions', kind: 'checkbox', default: false },
      { id: 'slash', label: 'Remove trailing slashes', kind: 'checkbox', default: false },
      { id: 'gzip', label: 'Compress text files (gzip / deflate)', kind: 'checkbox', default: true },
      { id: 'cache', label: 'Browser caching for images, CSS and JS', kind: 'checkbox', default: true },
      { id: 'sec', label: 'Security headers and no directory listing', kind: 'checkbox', default: true },
      { id: 'e404', label: 'Custom 404 page path (optional)', kind: 'text', default: '', placeholder: '/404.html', mono: true },
      { id: 'redirects', label: '301 redirects: "old-path new-url" per line', kind: 'textarea', rows: 3, default: '', mono: true, placeholder: '/old-page.html https://example.com/new-page' },
      { id: 'block', label: 'Block IP addresses, one per line', kind: 'textarea', rows: 2, default: '', mono: true },
    ],
    run: (v) => {
      const o: string[] = ['# Generated by TomatoAI .htaccess generator. Test on a staging copy first.', '<IfModule mod_rewrite.c>', 'RewriteEngine On']
      if (v.https) o.push('', '# Force HTTPS', 'RewriteCond %{HTTPS} off', 'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]')
      if (v.www === 'www') o.push('', '# Always use www', 'RewriteCond %{HTTP_HOST} !^www\\. [NC]', 'RewriteRule ^ https://www.%{HTTP_HOST}%{REQUEST_URI} [L,R=301]')
      if (v.www === 'nowww') o.push('', '# Remove www', 'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]', 'RewriteRule ^ https://%1%{REQUEST_URI} [L,R=301]')
      if (v.slash) o.push('', '# Remove trailing slash (not for folders)', 'RewriteCond %{REQUEST_FILENAME} !-d', 'RewriteRule ^(.*)/$ /$1 [L,R=301]')
      if (v.ext) o.push('', '# Pretty URLs without .html / .php', 'RewriteCond %{THE_REQUEST} \\s/+(.+?)\\.(html|php)[\\s?] [NC]', 'RewriteRule ^ /%1 [R=301,L]', 'RewriteCond %{REQUEST_FILENAME} !-d', 'RewriteCond %{REQUEST_FILENAME}.html -f', 'RewriteRule ^(.+?)/?$ $1.html [L]', 'RewriteCond %{REQUEST_FILENAME} !-d', 'RewriteCond %{REQUEST_FILENAME}.php -f', 'RewriteRule ^(.+?)/?$ $1.php [L]')
      o.push('</IfModule>')
      const reds = lines(v.redirects).map((l) => l.split(/\s+/)).filter((p) => p.length >= 2)
      if (reds.length) o.push('', '# 301 redirects', ...reds.map(([a, b]) => `Redirect 301 ${a.startsWith('/') ? a : `/${a}`} ${b}`))
      if (v.e404) o.push('', `ErrorDocument 404 ${v.e404}`)
      if (v.sec) o.push('', '# Security', 'Options -Indexes', '<IfModule mod_headers.c>', '  Header always set X-Content-Type-Options "nosniff"', '  Header always set X-Frame-Options "SAMEORIGIN"', '  Header always set Referrer-Policy "strict-origin-when-cross-origin"', `  ${v.https ? '' : '# '}Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"`, '</IfModule>', '<FilesMatch "^\\.(htaccess|htpasswd|env|git)">', '  Require all denied', '</FilesMatch>')
      const ips = lines(v.block).filter((ip) => /^[\d.:a-f/]+$/i.test(ip))
      if (ips.length) o.push('', '# Blocked IPs', '<RequireAll>', '  Require all granted', ...ips.map((ip) => `  Require not ip ${ip}`), '</RequireAll>')
      if (v.gzip) o.push('', '# Compression', '<IfModule mod_deflate.c>', '  AddOutputFilterByType DEFLATE text/html text/plain text/css text/xml application/javascript application/json application/xml image/svg+xml', '</IfModule>')
      if (v.cache) o.push('', '# Browser caching', '<IfModule mod_expires.c>', '  ExpiresActive On', '  ExpiresByType image/webp "access plus 1 year"', '  ExpiresByType image/jpeg "access plus 1 year"', '  ExpiresByType image/png "access plus 1 year"', '  ExpiresByType image/svg+xml "access plus 1 year"', '  ExpiresByType font/woff2 "access plus 1 year"', '  ExpiresByType text/css "access plus 1 month"', '  ExpiresByType application/javascript "access plus 1 month"', '  ExpiresByType text/html "access plus 0 seconds"', '</IfModule>')
      return { blocks: [{ label: '.htaccess', text: o.join('\n') + '\n', filename: 'htaccess.txt', mime: 'text/plain', rows: 18 }], note: 'For Apache and LiteSpeed hosting (most cPanel hosts). Back up your current .htaccess first: a typo can take the site down with a 500 error. Rename the downloaded file to ".htaccess". Nginx, Vercel and Netlify use their own config instead.' }
    },
  },

  'utm-builder': {
    fields: [
      { id: 'url', label: 'Website URL', kind: 'text', default: '', placeholder: 'https://example.com/offer', wide: true },
      { id: 'source', label: 'Source (utm_source)', kind: 'text', default: '', placeholder: 'instagram, newsletter, google' },
      { id: 'medium', label: 'Medium (utm_medium)', kind: 'select', options: ['', 'social', 'paid_social', 'email', 'cpc', 'display', 'affiliate', 'referral', 'qr', 'sms', 'whatsapp', 'influencer'].map((x) => ({ value: x, label: x || 'Choose…' })), default: '' },
      { id: 'campaign', label: 'Campaign (utm_campaign)', kind: 'text', default: '', placeholder: 'diwali_sale_2026' },
      { id: 'term', label: 'Term (utm_term, optional)', kind: 'text', default: '' },
      { id: 'content', label: 'Content (utm_content, optional)', kind: 'text', default: '', placeholder: 'story_link, banner_a' },
      { id: 'lower', label: 'Make values lowercase and use _ for spaces (keeps reports clean)', kind: 'checkbox', default: true },
    ],
    example: { url: 'https://example.com/diwali-offer', source: 'instagram', medium: 'social', campaign: 'Diwali Sale 2026', content: 'story link' },
    run: async (v) => {
      if (!v.url) return { note: 'Enter your page URL and at least a source, medium and campaign.' }
      if (!isUrl(v.url)) return { error: 'Enter a full URL starting with https://' }
      const u = new URL(v.url)
      const clean = (s: string) => (v.lower ? s.trim().toLowerCase().replace(/\s+/g, '_') : s.trim())
      for (const k of ['source', 'medium', 'campaign', 'term', 'content']) if (v[k]) u.searchParams.set(`utm_${k}`, clean(v[k]))
      const link = u.toString()
      const missing = ['source', 'medium', 'campaign'].filter((k) => !v[k])
      const qr = await QRCode.toDataURL(link, { margin: 1, width: 360 })
      return { blocks: [{ label: 'Campaign URL', text: link }], images: [{ url: qr, alt: 'QR code for the campaign URL', caption: 'QR code (right-click to save) for posters and print' }], note: missing.length ? `Add ${missing.join(', ')}: Google Analytics needs source, medium and campaign to attribute visits properly.` : 'Use the same spellings every time: "Instagram" and "instagram" show up as two different sources in reports.' }
    },
  },

  'whatsapp-link-generator': {
    fields: [
      { id: 'cc', label: 'Country code', kind: 'select', options: [{ value: '91', label: '+91 India' }, { value: '1', label: '+1 US / Canada' }, { value: '44', label: '+44 UK' }, { value: '971', label: '+971 UAE' }, { value: '65', label: '+65 Singapore' }, { value: '61', label: '+61 Australia' }, { value: '977', label: '+977 Nepal' }, { value: '880', label: '+880 Bangladesh' }, { value: '', label: 'Other (type it in the number)' }], default: '91' },
      { id: 'phone', label: 'WhatsApp number', kind: 'text', default: '', placeholder: '98765 43210' },
      { id: 'msg', label: 'Pre-filled message (optional)', kind: 'textarea', rows: 3, default: 'Hi! I saw your post and want to know more.' },
    ],
    run: async (v) => {
      const digits = `${v.cc}${String(v.phone).replace(/\D/g, '').replace(/^0+/, '')}`.replace(/^(91)(91)(\d{10})$/, '$1$3')
      if (String(v.phone).replace(/\D/g, '').length < 6) return { note: 'Enter the phone number to build the link.' }
      const link = `https://wa.me/${digits}${v.msg ? `?text=${encodeURIComponent(v.msg)}` : ''}`
      const qr = await QRCode.toDataURL(link, { margin: 1, width: 360 })
      return {
        blocks: [{ label: 'Click-to-chat link', text: link }, { label: 'Website button (HTML)', text: `<a href="${link}" target="_blank" rel="noopener" style="display:inline-block;background:#25D366;color:#fff;padding:12px 20px;border-radius:999px;font-weight:600;text-decoration:none;font-family:sans-serif">Chat on WhatsApp</a>` }],
        images: [{ url: qr, alt: 'QR code that opens the WhatsApp chat', caption: 'Scan to chat: print it on your shop counter, visiting card or menu' }],
        view: <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-full bg-[#25D366] px-5 py-2 text-sm font-semibold text-white">Test the link ↗</a>,
        note: v.cc === '91' && String(v.phone).replace(/\D/g, '').replace(/^0+/, '').length !== 10 ? 'Indian mobile numbers have 10 digits after +91.' : 'Anyone who opens it starts a chat with this number; they do not need to save it first.',
      }
    },
  },

  'youtube-timestamp-link': {
    fields: [
      { id: 'url', label: 'YouTube video link', kind: 'text', default: '', wide: true, placeholder: 'https://www.youtube.com/watch?v=...' },
      { id: 'time', label: 'Start at (m:ss or h:mm:ss)', kind: 'text', default: '1:30' },
      { id: 'chapters', label: 'Chapters for your description (optional): "0:00 Intro" per line', kind: 'textarea', rows: 5, default: '' },
    ],
    run: (v) => {
      const id = youtubeId(v.url ?? '')
      if (!v.url) return { note: 'Paste a YouTube video link.' }
      if (!id) return { error: 'That does not look like a YouTube video link.' }
      const s = toSeconds(v.time || '0')
      if (!Number.isFinite(s)) return { error: 'Write the time like 1:30 or 1:02:45.' }
      const out: Output = { blocks: [{ label: 'Share link', text: `https://youtu.be/${id}${s ? `?t=${s}` : ''}` }, { label: 'Long link', text: `https://www.youtube.com/watch?v=${id}${s ? `&t=${s}s` : ''}` }] }
      const ch = lines(v.chapters).map((l) => { const m = l.match(/^(\d{1,2}(?::\d{1,2}){1,2})\s*[-–:]?\s*(.*)$/); return m ? { t: toSeconds(m[1]), raw: m[1], title: m[2] } : null })
      if (ch.length) {
        const ok = ch.filter((x): x is { t: number; raw: string; title: string } => !!x)
        const problems: string[] = []
        if (ok.length !== ch.length) problems.push('Every line must start with a time like 0:00.')
        if (ok[0] && ok[0].t !== 0) problems.push('The first chapter must start at 0:00.')
        if (ok.length < 3) problems.push('YouTube needs at least 3 chapters.')
        ok.forEach((c, i) => { if (i && c.t - ok[i - 1].t < 10) problems.push(`"${c.title}" starts less than 10 seconds after the previous chapter.`); if (i && c.t <= ok[i - 1].t) problems.push(`"${c.title}" is not in time order.`) })
        out.table = { head: ['Time', 'Chapter', 'Link'], rows: ok.map((c) => [fmtTime(c.t), c.title, `youtu.be/${id}?t=${c.t}`]) }
        out.blocks!.push({ label: 'Chapters, formatted for the description', text: ok.map((c) => `${fmtTime(c.t)} ${c.title}`).join('\n'), mono: false })
        out.note = problems.length ? <><b>YouTube will not show these as chapters until you fix:</b><ul className="mt-1 list-disc pl-5">{[...new Set(problems)].map((p) => <li key={p}>{p}</li>)}</ul></> : 'Valid chapters: paste them into the video description.'
      }
      return out
    },
  },

  'youtube-embed-code-generator': {
    fields: [
      { id: 'url', label: 'YouTube video or Shorts link', kind: 'text', default: '', wide: true },
      { id: 'size', label: 'Size', kind: 'segmented', options: [{ value: 'responsive', label: 'Responsive (full width)' }, { value: 'fixed', label: 'Fixed size' }], default: 'responsive' },
      { id: 'w', label: 'Width', kind: 'number', default: '560', suffix: 'px', show: (v) => v.size === 'fixed' },
      { id: 'h', label: 'Height', kind: 'number', default: '315', suffix: 'px', show: (v) => v.size === 'fixed' },
      { id: 'start', label: 'Start at (m:ss)', kind: 'text', default: '' },
      { id: 'end', label: 'Stop at (m:ss)', kind: 'text', default: '' },
      { id: 'privacy', label: 'Privacy-enhanced mode (youtube-nocookie.com)', kind: 'checkbox', default: true },
      { id: 'autoplay', label: 'Autoplay (muted: browsers block sound)', kind: 'checkbox', default: false },
      { id: 'loop', label: 'Loop', kind: 'checkbox', default: false },
      { id: 'controls', label: 'Show player controls', kind: 'checkbox', default: true },
      { id: 'cc', label: 'Show captions by default', kind: 'checkbox', default: false },
      { id: 'lazy', label: 'Lazy-load (faster pages)', kind: 'checkbox', default: true },
    ],
    run: (v) => {
      if (!v.url) return { note: 'Paste a YouTube link.' }
      const id = youtubeId(v.url)
      if (!id) return { error: 'That does not look like a YouTube video link.' }
      const p = new URLSearchParams()
      const s = toSeconds(v.start || ''), e = toSeconds(v.end || '')
      if (Number.isFinite(s) && s > 0) p.set('start', String(s))
      if (Number.isFinite(e) && e > 0) p.set('end', String(e))
      if (v.autoplay) { p.set('autoplay', '1'); p.set('mute', '1') }
      if (v.loop) { p.set('loop', '1'); p.set('playlist', id) }
      if (!v.controls) p.set('controls', '0')
      if (v.cc) p.set('cc_load_policy', '1')
      p.set('rel', '0')
      const src = `https://www.${v.privacy ? 'youtube-nocookie' : 'youtube'}.com/embed/${id}${p.toString() ? `?${p}` : ''}`
      const attrs = `src="${src}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen${v.lazy ? ' loading="lazy"' : ''}`
      const short = /\/shorts\//.test(v.url)
      const code = v.size === 'responsive'
        ? `<div style="position:relative;width:100%;aspect-ratio:${short ? '9/16' : '16/9'};${short ? 'max-width:360px;' : ''}">\n  <iframe style="position:absolute;inset:0;width:100%;height:100%;border:0" ${attrs}></iframe>\n</div>`
        : `<iframe width="${parseInt(v.w) || 560}" height="${parseInt(v.h) || 315}" ${attrs}></iframe>`
      return { blocks: [{ label: 'Embed code', text: code }, { label: 'Embed URL only', text: src }], images: [{ url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, alt: 'Video thumbnail', caption: 'The video you are embedding' }], note: 'rel=0 shows related videos from the same channel only (YouTube no longer lets you hide them completely).' }
    },
  },

  'serp-preview': {
    fields: [
      { id: 'title', label: 'Title tag', kind: 'text', default: '', wide: true },
      { id: 'url', label: 'Page URL', kind: 'text', default: '', wide: true },
      { id: 'desc', label: 'Meta description', kind: 'textarea', rows: 3, default: '' },
      { id: 'device', label: 'Device', kind: 'segmented', options: [{ value: 'desktop', label: 'Desktop' }, { value: 'mobile', label: 'Mobile' }], default: 'desktop' },
      { id: 'date', label: 'Show a date before the description', kind: 'checkbox', default: false },
    ],
    example: { title: 'EMI Calculator – Home, Car & Personal Loan EMI with Schedule', url: 'https://www.example.com/tools/emi-calculator', desc: 'Calculate your loan EMI, total interest and full amortisation schedule in seconds. Compare tenures and prepayments. Free and works offline.' },
    run: (v) => {
      if (!v.title && !v.desc) return { note: 'Type a title and description to see the Google result.' }
      const mobile = v.device === 'mobile'
      const tFont = mobile ? '400 18px Arial' : '400 20px Arial', dFont = '400 14px Arial'
      const t = truncatePx(v.title || 'Untitled', mobile ? 500 : 600, tFont)
      const date = v.date ? `${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} — ` : ''
      const d = truncatePx(date + (v.desc || ''), mobile ? 690 : 920, dFont)
      let host = 'example.com', path = ''
      try { const u = new URL(v.url); host = u.hostname.replace(/^www\./, ''); path = u.pathname.split('/').filter(Boolean).join(' › ') } catch { /* keep defaults */ }
      return {
        view: (
          <div className={`rounded-2xl border border-zinc-200 bg-white p-5 font-[arial,sans-serif] dark:border-zinc-700 ${mobile ? 'max-w-[400px]' : ''}`}>
            <div className="flex items-center gap-3"><div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-600">{host[0]?.toUpperCase()}</div><div className="leading-tight"><div className="text-sm text-[#202124]">{host}</div><div className="text-xs text-[#4d5156]">{`https://${host}${path ? ` › ${path}` : ''}`}</div></div></div>
            <div className={`mt-2 ${mobile ? 'text-[18px]' : 'text-[20px]'} leading-snug text-[#1a0dab] hover:underline`}>{t.text}</div>
            <div className="mt-1 text-sm leading-[1.58] text-[#4d5156]">{date && <span className="text-[#70757a]">{date}</span>}{d.text.slice(date.length)}</div>
          </div>
        ),
        stats: [
          { label: 'Title width', value: `${Math.round(textWidth(v.title || '', tFont))} px`, tone: t.cut ? 'warn' : 'good', sub: t.cut ? 'Google will cut it off' : `Fits (${mobile ? 500 : 600} px max)` },
          { label: 'Description', value: `${String(v.desc).length} chars`, tone: d.cut ? 'warn' : 'good', sub: d.cut ? 'Will be truncated' : 'Fits' },
        ],
        note: 'Google rewrites titles and descriptions for many searches, so treat this as the best case. Truncation is worked out in pixels, the way Google does it, not characters.',
      }
    },
  },

  'social-post-preview': {
    fields: [
      { id: 'platform', label: 'Platform', kind: 'segmented', options: ['X', 'LinkedIn', 'Facebook', 'Instagram'], default: 'LinkedIn' },
      { id: 'name', label: 'Display name', kind: 'text', default: 'Asha Rao' },
      { id: 'handle', label: 'Handle or headline', kind: 'text', default: 'Growth marketer · Pune' },
      { id: 'text', label: 'Post text', kind: 'textarea', rows: 6, default: '' },
      { id: 'img', label: 'Image (optional)', kind: 'file', accept: 'image/*' },
    ],
    example: { text: 'We grew our newsletter from 0 to 10,000 readers in 9 months.\n\nNo ads. No hacks. Just 3 habits:\n\n1. Publish every Tuesday at 9 am\n2. Answer every reply\n3. Share one useful template each issue\n\nWhich one would you start with? 👇\n\n#marketing #newsletter #growth' },
    run: (v) => {
      const p = v.platform as string
      const text: string = v.text || ''
      const foldAt = p === 'LinkedIn' ? 210 : p === 'Facebook' ? 480 : p === 'Instagram' ? 125 : 280
      const shown = text.length > foldAt ? text.slice(0, foldAt).replace(/\s+\S*$/, '') : text
      const more = p === 'X' ? '' : text.length > foldAt ? (p === 'LinkedIn' ? '…see more' : p === 'Instagram' ? '… more' : '… See more') : ''
      const img = urlOf(v.img)
      const avatar = <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-400 to-pink-500 font-bold text-white">{String(v.name || '?')[0]}</div>
      const body = <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed">{p === 'X' && text.length > 280 ? <>{text.slice(0, 280)}<span className="bg-red-200 dark:bg-red-900/60">{text.slice(280)}</span></> : shown}{more && <span className="text-zinc-500"> {more}</span>}</p>
      return {
        view: (
          <div className="mx-auto max-w-[520px] rounded-2xl border border-zinc-200 bg-white p-4 text-zinc-900 shadow-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100">
            <div className="mb-3 flex items-center gap-3">{avatar}<div className="min-w-0"><div className="truncate text-sm font-semibold">{v.name}</div><div className="truncate text-xs text-zinc-500">{p === 'X' ? `@${String(v.handle).replace(/^@/, '').replace(/\s.*/, '')}` : v.handle} · now</div></div></div>
            {p === 'Instagram' ? (<>{img ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="-mx-4 mb-3 aspect-square w-[calc(100%+2rem)] max-w-none object-cover" /> : <div className="-mx-4 mb-3 flex aspect-square items-center justify-center bg-zinc-100 text-sm text-zinc-400 dark:bg-zinc-900">Instagram posts need an image</div>}<p className="text-[14px]"><b>{String(v.name).toLowerCase().replace(/\s+/g, '')}</b> {shown}{more && <span className="text-zinc-500">{more}</span>}</p></>) : (<>{body}{img && /* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="mt-3 max-h-96 w-full rounded-xl object-cover" />}</>)}
            <div className="mt-3 flex justify-between border-t border-zinc-100 pt-2 text-xs text-zinc-500 dark:border-zinc-800">{(p === 'X' ? ['Reply', 'Repost', 'Like', 'Share'] : p === 'Instagram' ? ['♡', '💬', '↗', '🔖'] : ['Like', 'Comment', 'Repost', 'Send']).map((a) => <span key={a}>{a}</span>)}</div>
          </div>
        ),
        stats: [{ label: 'Shown before “more”', value: `${shown.length} / ${text.length} chars`, sub: text.length > foldAt ? `${p} folds after about ${foldAt} characters: put the hook first` : 'Everything is visible', tone: text.length > foldAt ? 'warn' : 'good' }],
        note: 'Approximate previews: each app changes its layout often and folds by lines as well as characters. Your image stays on this device.',
      }
    },
  },

  'email-signature-generator': {
    fields: [
      { id: 'name', label: 'Full name', kind: 'text', default: 'Asha Rao' },
      { id: 'title', label: 'Job title', kind: 'text', default: 'Marketing Manager' },
      { id: 'company', label: 'Company', kind: 'text', default: 'Bright Labs Pvt Ltd' },
      { id: 'phone', label: 'Phone', kind: 'text', default: '+91 98765 43210' },
      { id: 'email', label: 'Email', kind: 'text', default: 'asha@brightlabs.in' },
      { id: 'web', label: 'Website', kind: 'text', default: 'brightlabs.in' },
      { id: 'linkedin', label: 'LinkedIn URL (optional)', kind: 'text', default: '' },
      { id: 'photo', label: 'Photo or logo URL (optional, must be online)', kind: 'text', default: '' },
      { id: 'color', label: 'Accent colour', kind: 'color', default: '#f97316' },
      { id: 'layout', label: 'Layout', kind: 'segmented', options: [{ value: 'side', label: 'Photo left' }, { value: 'stack', label: 'Stacked' }, { value: 'minimal', label: 'Minimal' }], default: 'side' },
      { id: 'note', label: 'Line at the bottom (optional)', kind: 'text', default: '', placeholder: 'Please consider the environment before printing' },
    ],
    run: (v) => {
      const c = /^#[0-9a-f]{6}$/i.test(v.color) ? v.color : '#f97316'
      const web = v.web ? (String(v.web).startsWith('http') ? v.web : `https://${v.web}`) : ''
      const link = (href: string, text: string) => `<a href="${esc(href)}" style="color:${c};text-decoration:none">${esc(text)}</a>`
      const contact = [v.phone && link(`tel:${String(v.phone).replace(/[^\d+]/g, '')}`, v.phone), v.email && link(`mailto:${v.email}`, v.email), web && link(web, String(v.web).replace(/^https?:\/\//, '')), v.linkedin && link(v.linkedin, 'LinkedIn')].filter(Boolean).join(' &nbsp;|&nbsp; ')
      const font = 'font-family:Arial,Helvetica,sans-serif;'
      const info = `<div style="${font}font-size:16px;font-weight:bold;color:#111">${esc(v.name)}</div><div style="${font}font-size:13px;color:#555">${esc(v.title)}${v.company ? ` · ${esc(v.company)}` : ''}</div><div style="${font}font-size:13px;margin-top:6px">${contact}</div>${v.note ? `<div style="${font}font-size:11px;color:#888;margin-top:8px">${esc(v.note)}</div>` : ''}`
      const photo = v.photo && isUrl(v.photo) ? `<img src="${esc(v.photo)}" alt="${esc(v.name)}" width="72" height="72" style="border-radius:50%;display:block;object-fit:cover" />` : ''
      const html = v.layout === 'minimal'
        ? `<table cellpadding="0" cellspacing="0" border="0"><tr><td style="border-left:3px solid ${c};padding-left:10px">${info}</td></tr></table>`
        : v.layout === 'stack'
          ? `<table cellpadding="0" cellspacing="0" border="0"><tr><td>${photo ? `${photo}<div style="height:8px"></div>` : ''}${info}<div style="height:3px;width:60px;background:${c};margin-top:10px"></div></td></tr></table>`
          : `<table cellpadding="0" cellspacing="0" border="0"><tr>${photo ? `<td style="padding-right:14px;vertical-align:top">${photo}</td>` : ''}<td style="border-left:2px solid ${c};padding-left:14px;vertical-align:top">${info}</td></tr></table>`
      return {
        view: (
          <div className="space-y-3">
            <iframe title="Signature preview" sandbox="" srcDoc={`<body style="margin:16px;background:#fff">${html}</body>`} className="h-44 w-full rounded-2xl border border-zinc-200 bg-white dark:border-zinc-700" />
            <RichCopy html={html} label="Copy signature" />
          </div>
        ),
        blocks: [{ label: 'HTML (for Outlook, Thunderbird or your email platform)', text: html, filename: 'email-signature.html', mime: 'text/html' }],
        note: 'Gmail: Settings → See all settings → Signature → paste. Outlook: Settings → Mail → Compose and reply → paste. Images must be hosted online (a link), because email apps do not keep pasted local files.',
      }
    },
  },

  'css-gradient-generator': {
    fields: [
      { id: 'preset', label: 'Preset', kind: 'select', options: ['Custom', ...Object.keys(GRADIENT_PRESETS)], default: 'Tomato glow' },
      { id: 'stops', label: 'Colour stops: "colour position%" per line', kind: 'textarea', rows: 4, default: '', mono: true, show: (v) => v.preset === 'Custom', placeholder: '#f97316 0%\n#ec4899 100%' },
      { id: 'type', label: 'Type', kind: 'segmented', options: [{ value: 'linear', label: 'Linear' }, { value: 'radial', label: 'Radial' }, { value: 'conic', label: 'Conic' }], default: 'linear' },
      { id: 'angle', label: 'Angle', kind: 'range', min: 0, max: 360, default: '135', suffix: '°', show: (v) => v.type !== 'radial' },
      { id: 'shape', label: 'Shape', kind: 'segmented', options: ['circle', 'ellipse'], default: 'circle', show: (v) => v.type === 'radial' },
      { id: 'text', label: 'Also make gradient text CSS', kind: 'checkbox', default: false },
    ],
    run: (v) => {
      const raw = v.preset === 'Custom' ? String(v.stops || '') : GRADIENT_PRESETS[v.preset]
      const stops = lines(raw).map((l) => { const [col, pos] = l.split(/\s+/); return parseColor(col) ? `${col}${pos ? ` ${pos}` : ''}` : null }).filter(Boolean)
      if (stops.length < 2) return { error: 'Add at least two colours, like "#f97316 0%" and "#ec4899 100%".' }
      const g = v.type === 'linear' ? `linear-gradient(${v.angle}deg, ${stops.join(', ')})` : v.type === 'radial' ? `radial-gradient(${v.shape}, ${stops.join(', ')})` : `conic-gradient(from ${v.angle}deg, ${stops.join(', ')})`
      const first = String(stops[0]).split(' ')[0]
      const css = `background: ${first};\nbackground: ${g};`
      const blocks = [{ label: 'CSS', text: css }, { label: 'Tailwind (arbitrary value)', text: `bg-[${g.replace(/\s+/g, '_')}]` }]
      if (v.text) blocks.push({ label: 'Gradient text CSS', text: `background: ${g};\n-webkit-background-clip: text;\nbackground-clip: text;\ncolor: transparent;` })
      return { view: <div className="space-y-3"><div className="h-48 rounded-2xl shadow-inner" style={{ background: g }} />{v.text && <p className="text-4xl font-black" style={{ background: g, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Gradient headline</p>}</div>, blocks }
    },
  },

  'cron-expression-generator': {
    fields: [
      { id: 'preset', label: 'Common schedules', kind: 'select', options: [
        { value: '', label: 'Custom (type below)' }, { value: '* * * * *', label: 'Every minute' }, { value: '*/5 * * * *', label: 'Every 5 minutes' }, { value: '*/15 * * * *', label: 'Every 15 minutes' }, { value: '0 * * * *', label: 'Every hour' },
        { value: '0 0 * * *', label: 'Every day at midnight' }, { value: '30 9 * * 1-5', label: 'Weekdays at 9:30' }, { value: '0 18 * * 5', label: 'Fridays at 18:00' }, { value: '0 0 1 * *', label: 'First day of every month' }, { value: '0 3 * * 0', label: 'Sundays at 03:00' }, { value: '0 9 1 1,4,7,10 *', label: 'Quarterly at 09:00' },
      ], default: '30 9 * * 1-5' },
      { id: 'expr', label: 'Cron expression', kind: 'text', default: '', mono: true, placeholder: 'minute hour day month weekday', show: (v) => !v.preset },
    ],
    run: (v) => {
      const expr = (v.preset || v.expr || '').trim()
      if (!expr) return { note: 'Pick a schedule or type an expression like "0 9 * * 1-5".' }
      const p = parseCron(expr)
      if (!p.ok) return { error: p.error }
      const runs = nextRuns(expr, 6)
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
      return {
        stats: [{ label: 'Means', value: <span className="text-lg">{describeCron(expr)}</span> }],
        blocks: [{ label: 'Expression', text: expr }],
        table: { head: [`Next runs (${tz})`], rows: runs.map((d) => [d.toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })]) },
        note: 'Fields: minute (0–59), hour (0–23), day of month (1–31), month (1–12), day of week (0–6, Sunday = 0). Servers usually run cron in UTC: GitHub Actions and Vercel always do, so 9:30 IST is "0 4 * * *".',
      }
    },
  },

  'jwt-decoder': {
    fields: [{ id: 'token', label: 'JWT', kind: 'textarea', rows: 5, default: '', mono: true, placeholder: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }],
    example: { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFzaGEgUmFvIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzY1NzAwMDAwLCJleHAiOjE3NjU3MDM2MDB9.c2lnbmF0dXJlLW5vdC12ZXJpZmllZA' },
    run: (v) => {
      if (!v.token?.trim()) return null
      const { header, payload, signature } = decodeJwt(v.token)
      const t = (k: string) => (typeof payload[k] === 'number' ? new Date((payload[k] as number) * 1000) : null)
      const exp = t('exp'), iat = t('iat'), nbf = t('nbf')
      const now = Date.now()
      const claims: Array<Array<string>> = []
      const names: Record<string, string> = { iss: 'Issuer', sub: 'Subject', aud: 'Audience', exp: 'Expires', nbf: 'Not before', iat: 'Issued at', jti: 'Token ID' }
      for (const [k, label] of Object.entries(names)) if (payload[k] !== undefined) claims.push([`${label} (${k})`, ['exp', 'iat', 'nbf'].includes(k) && t(k) ? t(k)!.toLocaleString('en-IN') : String(payload[k])])
      return {
        stats: [
          { label: 'Algorithm', value: String(header.alg ?? '—'), tone: header.alg === 'none' ? 'bad' : 'default', sub: header.alg === 'none' ? 'Unsigned token: never accept this' : String(header.typ ?? '') },
          { label: 'Status', value: exp ? (exp.getTime() < now ? 'Expired' : 'Valid time') : 'No expiry', tone: exp ? (exp.getTime() < now ? 'bad' : 'good') : 'warn', sub: exp ? `${exp.getTime() < now ? 'Expired' : 'Expires'} ${exp.toLocaleString('en-IN')}` : 'Tokens without exp never expire' },
          { label: 'Age', value: iat ? `${formatIN((now - iat.getTime()) / 60000, 0)} min` : '—', sub: nbf && nbf.getTime() > now ? 'Not valid yet (nbf)' : undefined },
        ],
        table: claims.length ? { head: ['Claim', 'Value'], rows: claims } : undefined,
        blocks: [{ label: 'Header', text: JSON.stringify(header, null, 2) }, { label: 'Payload', text: JSON.stringify(payload, null, 2) }, { label: 'Signature (not verified)', text: signature }],
        note: 'Decoded in your browser; the token is not sent anywhere. Decoding is not verification: anyone can read a JWT, and only the server with the secret or public key can check the signature.',
      }
    },
  },

  'regex-tester': {
    fields: [
      { id: 'pattern', label: 'Regular expression', kind: 'text', default: '\\b[\\w.+-]+@[\\w-]+\\.[\\w.]+\\b', mono: true, wide: true },
      { id: 'flags', label: 'Flags', kind: 'text', default: 'gi', mono: true, hint: 'g global · i ignore case · m multiline · s dot matches newline · u unicode · y sticky' },
      { id: 'replace', label: 'Replace with (optional, $1 for groups)', kind: 'text', default: '', mono: true },
      { id: 'text', label: 'Test text', kind: 'textarea', rows: 6, default: 'Contact asha@brightlabs.in or support@example.com.\nNot an email: hello@world', mono: true },
    ],
    run: (v) => {
      if (!v.pattern) return null
      if (String(v.text).length > 200_000) return { error: 'Test text is limited to 200,000 characters.' }
      let re: RegExp
      try { re = new RegExp(v.pattern, String(v.flags).replace(/[^dgimsuyv]/g, '')) } catch (e) { return { error: `Invalid pattern: ${(e as Error).message}` } }
      const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)
      const matches = [...String(v.text).matchAll(g)].slice(0, 500)
      const groupCount = matches[0] ? matches[0].length - 1 : 0
      const out: Output = {
        stats: [{ label: 'Matches', value: matches.length, tone: matches.length ? 'good' : 'warn' }, { label: 'Capture groups', value: groupCount }],
        view: <HighlightedMatches text={v.text} re={re} />,
        table: matches.length ? { head: ['#', 'Match', 'Index', ...Array.from({ length: groupCount }, (_, i) => `Group ${i + 1}`)], rows: matches.slice(0, 100).map((m, i) => [i + 1, m[0], m.index ?? 0, ...m.slice(1).map((x) => x ?? '—')]) } : undefined,
      }
      if (v.replace) out.blocks = [{ label: 'After replace', text: String(v.text).replace(re, v.replace) }]
      out.blocks = [...(out.blocks ?? []), { label: 'JavaScript', text: `const re = /${re.source}/${re.flags};` }]
      return out
    },
  },

  'json-tree-viewer': {
    fields: [
      { id: 'text', label: 'JSON', kind: 'textarea', rows: 10, default: '', mono: true },
      { id: 'file', label: 'Or open a .json file', kind: 'file', accept: '.json,application/json' },
      { id: 'filter', label: 'Search keys and values', kind: 'text', default: '' },
    ],
    example: { text: '{"store":"Tomato Mart","open":true,"rating":4.6,"address":{"city":"Pune","pin":"411001"},"items":[{"name":"Masala Chai","price":20,"tags":["hot","popular"]},{"name":"Samosa","price":15,"tags":[]}],"owner":null}' },
    run: async (v) => {
      const text = v.file instanceof File ? await v.file.text() : v.text
      if (!text?.trim()) return null
      let data: unknown
      try { data = JSON.parse(text) } catch (e) {
        const m = (e as Error).message.match(/position (\d+)/)
        const pos = m ? Number(m[1]) : -1
        const line = pos >= 0 ? text.slice(0, pos).split('\n').length : 0
        return { error: `Invalid JSON${line ? ` near line ${line}` : ''}: ${(e as Error).message}` }
      }
      let keys = 0, depth = 0
      const walk = (x: unknown, d: number) => { depth = Math.max(depth, d); if (x && typeof x === 'object') for (const [, c] of Object.entries(x)) { keys++; walk(c, d + 1) } }
      walk(data, 0)
      return {
        stats: [{ label: 'Keys and items', value: formatIN(keys, 0) }, { label: 'Max depth', value: depth }, { label: 'Size', value: formatBytes(new Blob([text]).size) }],
        view: <div className="max-h-[560px] overflow-auto rounded-2xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-[13px] dark:border-zinc-800 dark:bg-zinc-950/50"><JsonNode k="" v={data} depth={0} filter={String(v.filter || '').toLowerCase()} /></div>,
      }
    },
  },

  'sql-formatter': {
    fields: [
      { id: 'sql', label: 'SQL', kind: 'textarea', rows: 9, default: '', mono: true },
      { id: 'mode', label: 'Action', kind: 'segmented', options: [{ value: 'format', label: 'Format' }, { value: 'min', label: 'Minify (one line)' }], default: 'format' },
      { id: 'case', label: 'Keywords', kind: 'segmented', options: [{ value: 'upper', label: 'UPPERCASE' }, { value: 'lower', label: 'lowercase' }], default: 'upper', show: (v) => v.mode === 'format' },
      { id: 'indent', label: 'Indent', kind: 'segmented', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }], default: '2', show: (v) => v.mode === 'format' },
    ],
    example: { sql: "select o.id, c.name, sum(i.qty*i.price) as total from orders o join customers c on c.id=o.customer_id left join order_items i on i.order_id=o.id where o.created_at >= '2026-01-01' and c.city in ('Pune','Mumbai') group by o.id, c.name having sum(i.qty*i.price) > 1000 order by total desc limit 20;" },
    run: (v) => (v.sql?.trim() ? { blocks: [{ label: v.mode === 'format' ? 'Formatted SQL' : 'Minified SQL', text: v.mode === 'format' ? formatSql(v.sql, { indent: Number(v.indent), upper: v.case === 'upper' }) : minifySql(v.sql), filename: 'query.sql', mime: 'application/sql', rows: 16 }], note: 'Works with MySQL, PostgreSQL, SQL Server, SQLite and BigQuery syntax. Strings and comments are never changed.' } : null),
  },

  'code-minifier': {
    live: false, action: 'Minify',
    fields: [
      { id: 'lang', label: 'Language', kind: 'segmented', options: [{ value: 'js', label: 'JavaScript' }, { value: 'css', label: 'CSS' }, { value: 'html', label: 'HTML' }], default: 'js' },
      { id: 'mode', label: 'Action', kind: 'segmented', options: [{ value: 'min', label: 'Minify' }, { value: 'pretty', label: 'Beautify' }], default: 'min', show: (v) => v.lang !== 'html' },
      { id: 'code', label: 'Code', kind: 'textarea', rows: 12, default: '', mono: true },
      { id: 'mangle', label: 'Shorten variable names (JS)', kind: 'checkbox', default: true, show: (v) => v.lang === 'js' && v.mode === 'min' },
      { id: 'console', label: 'Remove console.log calls (JS)', kind: 'checkbox', default: false, show: (v) => v.lang === 'js' && v.mode === 'min' },
      { id: 'inline', label: 'Also minify inline CSS (HTML)', kind: 'checkbox', default: true, show: (v) => v.lang === 'html' },
    ],
    example: { lang: 'js', code: '// Add GST to a price\nfunction addGst(price, rate = 18) {\n  const gst = (price * rate) / 100;\n  console.log("GST is", gst);\n  return { price, gst, total: price + gst };\n}\n\nexport default addGst;\n' },
    run: async (v) => {
      const code = String(v.code || '')
      if (!code.trim()) return { error: 'Paste some code first.' }
      let out: string
      if (v.lang === 'js') {
        const { minify } = (await import('next/dist/compiled/terser')) as unknown as { minify: (c: string, o: object) => Promise<{ code?: string }> }
        try {
          const r = await minify(code, v.mode === 'min' ? { module: /\b(import|export)\b/.test(code), compress: { drop_console: !!v.console, passes: 2 }, mangle: !!v.mangle, format: { comments: /^!|@license|@preserve/ } } : { module: /\b(import|export)\b/.test(code), compress: false, mangle: false, format: { beautify: true, comments: true, indent_level: 2 } })
          out = r.code ?? ''
        } catch (e) { const err = e as { message?: string; line?: number; col?: number }; return { error: `JavaScript error${err.line ? ` at line ${err.line}, column ${err.col}` : ''}: ${err.message ?? 'could not parse'}` } }
      } else if (v.lang === 'css') out = v.mode === 'min' ? minifyCss(code) : beautifyCss(code)
      else out = minifyHtml(code, { comments: true, inlineCss: !!v.inline, attrQuotes: false })
      const before = new Blob([code]).size, after = new Blob([out]).size
      const ext = v.lang === 'js' ? 'js' : v.lang
      return { stats: [{ label: 'Before', value: formatBytes(before) }, { label: 'After', value: formatBytes(after), tone: after < before ? 'good' : 'default' }, { label: 'Saved', value: `${formatIN(Math.max(0, (1 - after / before) * 100), 1)}%` }], blocks: [{ label: 'Result', text: out, filename: `code.min.${ext}`, mime: 'text/plain', rows: 14 }], note: v.lang === 'js' ? 'JavaScript is minified with Terser, the same engine most build tools use. Keep the original: minified code is hard to edit.' : undefined }
    },
  },

  'markdown-editor': {
    columns: 1,
    fields: [{ id: 'md', label: 'Markdown', kind: 'textarea', rows: 14, default: '# My notes\n\nWrite **bold**, *italic* and `code`.\n\n- [x] Lists and task lists\n- [ ] Tables\n\n| Tool | Free |\n| --- | --- |\n| Markdown editor | Yes |\n\n> Your text is saved only while this tab is open.', mono: true }],
    run: (v) => {
      const md = String(v.md || '')
      return {
        view: <MarkdownLive md={md} />,
        stats: [{ label: 'Words', value: md.trim() ? md.trim().split(/\s+/).length : 0 }, { label: 'Characters', value: md.length }],
        blocks: [{ label: 'Markdown', text: md, filename: 'document.md', mime: 'text/markdown', rows: 4 }],
      }
    },
  },

  'hash-generator': {
    fields: [
      { id: 'text', label: 'Text', kind: 'textarea', rows: 4, default: '', mono: true },
      { id: 'file', label: 'Or hash a file (checks downloads)', kind: 'file' },
      { id: 'key', label: 'HMAC secret key (optional)', kind: 'text', default: '', mono: true },
      { id: 'compare', label: 'Compare with a known hash (optional)', kind: 'text', default: '', mono: true },
      { id: 'upper', label: 'Uppercase output', kind: 'checkbox', default: false },
    ],
    run: async (v) => {
      const file = v.file instanceof File ? v.file : null
      if (!file && !v.text) return null
      if (file && file.size > 1024 * 1024 * 1024) return { error: 'Files up to 1 GB.' }
      const data = file ? new Uint8Array(await file.arrayBuffer()) : new TextEncoder().encode(v.text)
      const algos: Array<[string, string]> = [['SHA-1', 'SHA-1'], ['SHA-256', 'SHA-256'], ['SHA-384', 'SHA-384'], ['SHA-512', 'SHA-512']]
      const rows: Array<{ label: string; text: string }> = []
      if (!v.key) rows.push({ label: 'MD5', text: md5(data) })
      for (const [label, algo] of algos) rows.push({ label: v.key ? `HMAC-${label}` : label, text: v.key ? await hmac(algo, v.key, data) : await sha(algo, data) })
      const fmt = (s: string) => (v.upper ? s.toUpperCase() : s)
      const cmp = String(v.compare || '').trim().toLowerCase()
      const match = cmp ? rows.find((r) => r.text === cmp) : undefined
      return {
        stats: cmp ? [{ label: 'Comparison', value: match ? `Matches ${match.label}` : 'No match', tone: match ? 'good' : 'bad' }] : [{ label: 'Input', value: file ? file.name : `${data.length} bytes` }],
        blocks: rows.map((r) => ({ label: r.label, text: fmt(r.text), rows: 2 })),
        note: 'Computed in your browser; nothing is uploaded. MD5 and SHA-1 are fine for checking files but broken for security: use SHA-256 or better, and never use a plain hash to store passwords.',
      }
    },
  },

  'text-encrypt-decrypt': {
    live: false, action: 'Run',
    fields: [
      { id: 'dir', label: 'Action', kind: 'segmented', options: [{ value: 'enc', label: 'Encrypt' }, { value: 'dec', label: 'Decrypt' }], default: 'enc' },
      { id: 'text', label: 'Text (or encrypted code to decrypt)', kind: 'textarea', rows: 5, default: '', mono: true },
      { id: 'pass', label: 'Password', kind: 'text', default: '', mono: true, hint: 'Share it with the other person separately (call or in person), not in the same message.' },
    ],
    run: async (v) => {
      if (!v.text || !v.pass) return { error: 'Enter the text and a password.' }
      if (v.dir === 'enc') {
        const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
        const key = await aesKey(v.pass, salt)
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(v.text)))
        const packed = new Uint8Array(1 + salt.length + iv.length + ct.length); packed[0] = 1; packed.set(salt, 1); packed.set(iv, 17); packed.set(ct, 29)
        const weak = String(v.pass).length < 10
        return { blocks: [{ label: 'Encrypted (safe to send)', text: `TAI1.${b64(packed)}` }], note: `${weak ? 'Your password is short: use 10+ characters or 4 random words, because encrypted text can be attacked offline. ' : ''}AES-256-GCM with a key derived by PBKDF2-SHA256 (310,000 rounds) and a random salt. Without the password nobody, including us, can read it.` }
      }
      try {
        const packed = unb64(String(v.text).trim().replace(/^TAI1\./, ''))
        if (packed[0] !== 1 || packed.length < 30) throw new Error('format')
        const key = await aesKey(v.pass, packed.slice(1, 17))
        const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: packed.slice(17, 29) }, key, packed.slice(29))
        return { blocks: [{ label: 'Decrypted text', text: new TextDecoder().decode(pt), mono: false }] }
      } catch { return { error: 'Could not decrypt. Either the password is wrong or the text was changed or cut off when copying.' } }
    },
  },

  'random-string-generator': {
    live: false, action: 'Generate',
    fields: [
      { id: 'len', label: 'Length', kind: 'number', default: '24' },
      { id: 'count', label: 'How many', kind: 'number', default: '5' },
      { id: 'set', label: 'Characters', kind: 'select', options: [{ value: 'alnum', label: 'Letters and digits' }, { value: 'all', label: 'Letters, digits and symbols' }, { value: 'hex', label: 'Hex (0-9 a-f)' }, { value: 'lower', label: 'Lowercase letters and digits' }, { value: 'digits', label: 'Digits only' }, { value: 'b64url', label: 'URL-safe (A-Z a-z 0-9 - _)' }, { value: 'nice', label: 'No look-alikes (no 0/O, 1/l/I)' }, { value: 'uuid', label: 'UUID v4' }], default: 'alnum' },
      { id: 'prefix', label: 'Prefix (optional)', kind: 'text', default: '', mono: true, placeholder: 'sk_, ord_' },
    ],
    run: (v) => {
      const sets: Record<string, string> = { alnum: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', all: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()-_=+[]{};:,.?', hex: '0123456789abcdef', lower: 'abcdefghijklmnopqrstuvwxyz0123456789', digits: '0123456789', b64url: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', nice: 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789' }
      const len = Math.max(1, Math.min(4096, Math.floor(Number(v.len) || 0))), count = Math.max(1, Math.min(1000, Math.floor(Number(v.count) || 1)))
      const pick = (chars: string) => { const lim = Math.floor(0x100000000 / chars.length) * chars.length; const b = new Uint32Array(1); let x: number; do { crypto.getRandomValues(b); x = b[0] } while (x >= lim); return chars[x % chars.length] }
      const one = () => (v.set === 'uuid' ? crypto.randomUUID() : Array.from({ length: len }, () => pick(sets[v.set])).join(''))
      const list = Array.from({ length: count }, () => `${v.prefix || ''}${one()}`)
      const bits = v.set === 'uuid' ? 122 : Math.floor(len * Math.log2(sets[v.set].length))
      return { stats: [{ label: 'Strength', value: `${bits} bits`, tone: bits >= 128 ? 'good' : bits >= 64 ? 'default' : 'warn', sub: bits >= 128 ? 'Enough for API keys and secrets' : bits >= 64 ? 'Fine for IDs and coupon codes' : 'Too short for anything secret' }], blocks: [{ label: `${count} string${count === 1 ? '' : 's'}`, text: list.join('\n'), filename: 'random-strings.txt' }] }
    },
  },

  'email-validator': {
    live: false, action: 'Check',
    fields: [{ id: 'emails', label: 'Email address(es), one per line (up to 50)', kind: 'textarea', rows: 5, default: '', mono: true, placeholder: 'asha@gmail.com\nrahul@gmial.com\ninfo@example.com' }],
    run: async (v) => {
      const list = lines(v.emails).slice(0, 50)
      if (!list.length) return { error: 'Enter at least one email address.' }
      const re = /^(?!\.)[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}(?<!\.)@(?=.{1,253}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/
      const domains = [...new Set(list.filter((e) => re.test(e) && !e.includes('..')).map((e) => e.split('@')[1].toLowerCase()))]
      let mx: Record<string, { mx: boolean; a: boolean } | null> = {}
      try {
        const res = await fetch('/api/email-check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domains }) })
        if (res.ok) mx = (await res.json()).results ?? {}
      } catch { /* network: show syntax results only */ }
      const rows = list.map((e) => {
        const syntax = re.test(e) && !e.includes('..')
        const domain = e.split('@')[1]?.toLowerCase() ?? ''
        const local = e.split('@')[0]?.toLowerCase() ?? ''
        const d = mx[domain]
        const typo = domain && !COMMON_DOMAINS.includes(domain) ? COMMON_DOMAINS.find((c) => lev(domain, c) <= 2 && Math.abs(c.length - domain.length) <= 2) : undefined
        const issues = [!syntax && 'Invalid format', typo && `Did you mean @${typo}?`, DISPOSABLE.has(domain) && 'Disposable / temporary inbox', /^(info|admin|support|sales|contact|hello|noreply|no-reply|office|hr|billing)$/.test(local) && 'Role address (shared inbox)', d && !d.mx && (d.a ? 'No mail server (MX) record: may still accept mail via its A record' : 'Domain cannot receive email'), d === null && 'Domain does not exist'].filter(Boolean) as string[]
        const verdict = !syntax || d === null || (d && !d.mx && !d.a) ? 'Invalid' : issues.length ? 'Risky' : d ? 'Valid' : 'Format OK'
        return [e, verdict, issues.join(' · ') || (d ? 'Format and mail server look fine' : 'Format looks fine')]
      })
      const good = rows.filter((r) => r[1] === 'Valid').length
      return { stats: [{ label: 'Valid', value: good, tone: 'good' }, { label: 'Risky', value: rows.filter((r) => r[1] === 'Risky').length, tone: 'warn' }, { label: 'Invalid', value: rows.filter((r) => r[1] === 'Invalid').length, tone: 'bad' }], table: { head: ['Email', 'Result', 'Details'], rows }, note: 'Checks the format, typos, throwaway domains and whether the domain has a mail server (DNS lookup). It does not contact the mailbox, so it cannot prove a specific inbox exists: the only sure test is a confirmation email.' }
    },
  },

  'youtube-tag-extractor': {
    live: false, action: 'Get tags',
    fields: [{ id: 'url', label: 'YouTube video link', kind: 'text', default: '', wide: true, placeholder: 'https://www.youtube.com/watch?v=...' }],
    run: async (v) => {
      const id = youtubeId(v.url ?? '')
      if (!id) return { error: 'Paste a YouTube video link (watch, youtu.be or Shorts).' }
      const res = await fetch(`/api/youtube-tags?v=${id}`)
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return { error: data.error ?? 'Could not read that video. Try again in a minute.' }
      const tags: string[] = data.tags ?? []
      const joined = tags.join(', ')
      return {
        stats: [{ label: 'Tags', value: tags.length }, { label: 'Characters', value: joined.length, sub: 'YouTube allows 500' }, { label: 'Video', value: <span className="text-base">{data.title}</span>, sub: data.channel }],
        view: tags.length ? <div className="flex flex-wrap gap-1.5">{tags.map((t) => <button key={t} type="button" onClick={() => void copyText(t, `"${t}" copied`)} className="rounded-full border border-zinc-300 px-3 py-1 text-sm hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800">{t}</button>)}</div> : undefined,
        blocks: tags.length ? [{ label: 'All tags (comma separated)', text: joined, mono: false }] : undefined,
        images: [{ url: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: data.title ?? 'Video thumbnail' }],
        note: tags.length ? 'Tags help YouTube with misspellings and context, but titles, thumbnails and watch time matter far more. Do not copy another creator’s tags wholesale.' : 'This video has no public tags. Many top creators leave tags empty.',
      }
    },
  },

  'color-name-finder': {
    fields: [{ id: 'c', label: 'Colour', kind: 'color', default: '#1E90FF', hint: 'HEX, rgb() or hsl() all work.' }],
    run: (v) => {
      const rgb = parseColor(v.c)
      if (!rgb) return { error: 'Type a colour like #1E90FF or rgb(30, 144, 255).' }
      const ranked = ALL_COLORS.map((c) => ({ ...c, d: labDistance(rgb, c.rgb) })).sort((a, b) => a.d - b.d)
      const best = ranked[0]
      const hsl = rgbToHsl(rgb)
      return {
        view: (
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr]">
            <div className="flex h-36 items-end rounded-2xl p-4 shadow-inner" style={{ background: toHex(rgb), color: textOn(toHex(rgb)) }}><div><div className="text-xs uppercase opacity-80">Your colour</div><div className="font-mono font-semibold">{toHex(rgb)}</div></div></div>
            <div className="flex h-36 items-end rounded-2xl p-4 shadow-inner" style={{ background: best.hex, color: textOn(best.hex) }}><div><div className="text-xs uppercase opacity-80">Closest name</div><div className="text-xl font-bold">{best.name}</div><div className="font-mono text-sm">{best.hex}</div></div></div>
          </div>
        ),
        stats: [{ label: 'Name', value: best.name, sub: best.d < 2.3 ? 'Exact or near-identical match' : best.d < 10 ? 'Very close' : 'Nearest named colour' }, { label: 'RGB', value: `${rgb.r}, ${rgb.g}, ${rgb.b}` }, { label: 'HSL', value: `${Math.round(hsl.h)}°, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%` }],
        table: { head: ['Similar colours', 'HEX', 'CSS name?'], rows: ranked.slice(1, 7).map((c) => [c.name, c.hex, CSS_COLORS.some((x) => x.hex === c.hex) ? c.name.toLowerCase().replace(/\s/g, '') : '—']) },
        note: 'Matched by perceived difference (CIE Lab), not raw RGB numbers, so the name looks right to the eye. Includes all 148 CSS colour names plus common Indian colour names.',
      }
    },
  },

  'color-palette-generator': {
    live: false, action: 'Generate palette',
    fields: [
      { id: 'mode', label: 'Style', kind: 'select', options: [{ value: 'random', label: 'Surprise me' }, { value: 'analogous', label: 'Analogous (calm)' }, { value: 'monochrome', label: 'Monochrome (one hue)' }, { value: 'complementary', label: 'Complementary (contrast)' }, { value: 'triadic', label: 'Triadic (balanced)' }, { value: 'pastel', label: 'Pastel' }, { value: 'vibrant', label: 'Vibrant' }, { value: 'earthy', label: 'Earthy' }], default: 'random' },
      { id: 'base', label: 'Start from a colour (optional)', kind: 'text', default: '', mono: true, placeholder: '#f97316' },
      { id: 'count', label: 'Colours', kind: 'segmented', options: ['3', '4', '5', '6', '8'], default: '5' },
    ],
    run: (v) => {
      const base = v.base ? parseColor(v.base) : null
      if (v.base && !base) return { error: 'Type the base colour like #f97316.' }
      const colors = paletteFrom(base, v.mode, Number(v.count))
      const css = `:root {\n${colors.map((c, i) => `  --color-${i + 1}: ${c};`).join('\n')}\n}`
      const tw = `colors: {\n  brand: {\n${colors.map((c, i) => `    ${(i + 1) * 100}: '${c}',`).join('\n')}\n  },\n}`
      return { view: <PaletteView colors={colors} />, blocks: [{ label: 'CSS variables', text: css }, { label: 'Tailwind config', text: tw }, { label: 'HEX list', text: colors.join(', ') }], note: 'Click a colour to copy it. Press Generate again for a new palette; keep a base colour to stay on brand.' }
    },
  },
}

export default function WebGroup({ slug }: { slug: string }) {
  const def = DEFS[slug]
  return def ? <FormTool key={slug} def={def} /> : null
}

export type { Values }
