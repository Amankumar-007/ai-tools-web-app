/** Pure text helpers for the newer Daily Tools. No DOM, no network: safe to unit-test and to run anywhere. */

export const MAX_INPUT = 1_000_000

// ───────────────────────── Line breaks, repeat, scramble, invisible characters

export function removeLineBreaks(text: string, mode: 'space' | 'none' | 'paragraphs' | 'comma'): string {
  const t = text.replace(/\r\n?/g, '\n')
  if (mode === 'paragraphs') return t.split(/\n\s*\n+/).map((p) => p.replace(/\s*\n\s*/g, ' ').replace(/[ \t]{2,}/g, ' ').trim()).filter(Boolean).join('\n\n')
  if (mode === 'comma') return t.split('\n').map((l) => l.trim()).filter(Boolean).join(', ')
  return t.replace(/-\n(?=[a-z])/g, '').replace(/\s*\n\s*/g, mode === 'space' ? ' ' : '').replace(/[ \t]{2,}/g, ' ').trim()
}

export function repeatText(text: string, times: number, separator: string): string {
  const n = Math.max(0, Math.min(10_000, Math.floor(times)))
  const sep = separator === '\\n' ? '\n' : separator === 'space' ? ' ' : separator === 'none' ? '' : separator === 'newline' ? '\n' : separator
  const out = Array.from({ length: n }, () => text).join(sep)
  if (out.length > 2_000_000) throw new Error('That would be over 2 million characters. Use fewer repeats or shorter text.')
  return out
}

function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Scrambles words in a sentence, letters inside words (keeping the first and last), or whole lines. */
export function scramble(text: string, mode: 'words' | 'inner' | 'letters' | 'lines', rand: () => number = Math.random): string {
  if (mode === 'lines') return shuffle(text.split('\n'), rand).join('\n')
  if (mode === 'words') return text.split('\n').map((line) => shuffle(line.split(/\s+/).filter(Boolean), rand).join(' ')).join('\n')
  return text.replace(/\p{L}+/gu, (w) => {
    const chars = Array.from(w)
    if (mode === 'letters') return shuffle(chars, rand).join('')
    if (chars.length < 4) return w
    return chars[0] + shuffle(chars.slice(1, -1), rand).join('') + chars[chars.length - 1]
  })
}

export const INVISIBLE_CHARS = [
  { id: 'hangul', char: 'ㅤ', name: 'Hangul filler (U+3164)', use: 'Blank names and messages in games, WhatsApp and Instagram' },
  { id: 'braille', char: '⠀', name: 'Braille blank (U+2800)', use: 'Empty lines in Instagram captions and bios' },
  { id: 'zwsp', char: '​', name: 'Zero-width space (U+200B)', use: 'Allow a line break inside a long word or URL' },
  { id: 'zwnj', char: '‌', name: 'Zero-width non-joiner (U+200C)', use: 'Stop two letters joining (Hindi, Persian, emoji)' },
  { id: 'nbsp', char: ' ', name: 'No-break space (U+00A0)', use: 'Keep two words on the same line' },
  { id: 'emsp', char: ' ', name: 'Em space (U+2003)', use: 'A wide gap that apps do not collapse' },
] as const

/** Finds hidden and look-alike characters (zero-width, BOM, unusual spaces). */
export function findHidden(text: string): Array<{ code: string; name: string; count: number }> {
  const names: Record<number, string> = {
    0x200b: 'Zero-width space', 0x200c: 'Zero-width non-joiner', 0x200d: 'Zero-width joiner', 0x2060: 'Word joiner', 0xfeff: 'Byte-order mark / zero-width no-break space',
    0x00a0: 'No-break space', 0x2800: 'Braille blank', 0x3164: 'Hangul filler', 0x115f: 'Hangul choseong filler', 0x00ad: 'Soft hyphen', 0x202f: 'Narrow no-break space',
    0x2002: 'En space', 0x2003: 'Em space', 0x2009: 'Thin space', 0x200a: 'Hair space', 0x200e: 'Left-to-right mark', 0x200f: 'Right-to-left mark', 0x202e: 'Right-to-left override',
  }
  const counts = new Map<number, number>()
  for (const ch of text) { const c = ch.codePointAt(0)!; if (names[c]) counts.set(c, (counts.get(c) ?? 0) + 1) }
  return [...counts].map(([c, count]) => ({ code: `U+${c.toString(16).toUpperCase().padStart(4, '0')}`, name: names[c], count }))
}

export function stripHidden(text: string): string {
  return text.replace(/[​-‏⁠﻿­‮ㅤᅟ⠀]/g, '').replace(/[  -  ]/g, ' ')
}

// ───────────────────────── Lorem ipsum

const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum'.split(' ')
const HINGLISH = 'aaj kal sab log bahut busy hain lekin thoda sa time nikal kar kaam karna zaroori hai chai peete hue naye idea aate hain aur dost saath ho to safar aasaan lagta hai ghar ka khana sabse accha hota hai'.split(' ')

export function lorem(kind: 'paragraphs' | 'sentences' | 'words' | 'list', count: number, opts: { classic: boolean; flavour: 'latin' | 'hinglish'; html: boolean }, rand: () => number = Math.random): string {
  const bank = opts.flavour === 'hinglish' ? HINGLISH : LOREM
  const n = Math.max(1, Math.min(kind === 'words' ? 5000 : 200, Math.floor(count) || 1))
  const word = () => bank[Math.floor(rand() * bank.length)]
  const sentence = () => {
    const len = 6 + Math.floor(rand() * 10)
    const w = Array.from({ length: len }, word)
    if (len > 9) w[Math.floor(len / 2)] += ','
    const s = w.join(' ')
    return s[0].toUpperCase() + s.slice(1) + '.'
  }
  const para = () => Array.from({ length: 4 + Math.floor(rand() * 4) }, sentence).join(' ')
  const classic = opts.classic && opts.flavour === 'latin' ? 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. ' : ''
  if (kind === 'words') { const w = Array.from({ length: n }, word); if (classic) w.splice(0, 2, 'Lorem', 'ipsum'); return w.join(' ') }
  if (kind === 'sentences') return (classic + Array.from({ length: n }, sentence).join(' ')).trim()
  if (kind === 'list') { const items = Array.from({ length: n }, () => sentence().replace(/\.$/, '')); return opts.html ? `<ul>\n${items.map((i) => `  <li>${i}</li>`).join('\n')}\n</ul>` : items.map((i) => `- ${i}`).join('\n') }
  const ps = Array.from({ length: n }, para)
  if (classic) ps[0] = classic + ps[0]
  return opts.html ? ps.map((p) => `<p>${p}</p>`).join('\n') : ps.join('\n\n')
}

// ───────────────────────── Readability

export function syllables(word: string): number {
  let w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return 0
  if (w.length <= 3) return 1
  w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '')
  const m = w.match(/[aeiouy]{1,2}/g)
  return Math.max(1, m ? m.length : 1)
}

export interface Readability {
  words: number; sentences: number; syllables: number; complexWords: number; characters: number
  fleschEase: number; fkGrade: number; fog: number; smog: number; colemanLiau: number; ari: number; avgGrade: number
  avgSentence: number; longSentences: string[]; passive: number; adverbs: number; readingMinutes: number
  level: string; audience: string
}

export function readability(text: string): Readability | null {
  const clean = text.replace(/\s+/g, ' ').trim()
  const words = clean.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []
  if (words.length < 3) return null
  const sentenceList = clean.split(/(?<=[.!?])\s+(?=[A-Z0-9"“'‘(])/).map((s) => s.trim()).filter((s) => /[A-Za-z]/.test(s))
  const sentences = Math.max(1, sentenceList.length)
  const syl = words.reduce((n, w) => n + syllables(w), 0)
  const complex = words.filter((w) => syllables(w) >= 3 && !/^[A-Z]/.test(w)).length
  const letters = words.join('').replace(/[^A-Za-z]/g, '').length
  const W = words.length, S = sentences
  const fleschEase = 206.835 - 1.015 * (W / S) - 84.6 * (syl / W)
  const fkGrade = 0.39 * (W / S) + 11.8 * (syl / W) - 15.59
  const fog = 0.4 * (W / S + 100 * (complex / W))
  const smog = 1.043 * Math.sqrt(complex * (30 / S)) + 3.1291
  const colemanLiau = 0.0588 * (letters / W * 100) - 0.296 * (S / W * 100) - 15.8
  const ari = 4.71 * (letters / W) + 0.5 * (W / S) - 21.43
  const grades = [fkGrade, fog, smog, colemanLiau, ari].map((g) => Math.max(0, g))
  const avgGrade = grades.reduce((a, b) => a + b, 0) / grades.length
  const passive = (clean.match(/\b(?:am|is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?\w+(?:ed|en)\b/gi) ?? []).length
  const adverbs = words.filter((w) => /ly$/i.test(w) && w.length > 4 && !/^(only|family|reply|apply|supply|early|daily|holy|ugly|july|italy|fly|rely|belly|jelly|bully|lovely)$/i.test(w)).length
  const longSentences = sentenceList.filter((s) => (s.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []).length > 25).slice(0, 5)
  const e = fleschEase
  const level = e >= 90 ? 'Very easy' : e >= 80 ? 'Easy' : e >= 70 ? 'Fairly easy' : e >= 60 ? 'Plain English' : e >= 50 ? 'Fairly difficult' : e >= 30 ? 'Difficult' : 'Very difficult'
  const audience = e >= 80 ? 'Readers aged 11 and up' : e >= 60 ? 'Most adults (13 to 15 year olds can follow it)' : e >= 30 ? 'College-level readers' : 'University graduates and specialists'
  return { words: W, sentences: S, syllables: syl, complexWords: complex, characters: clean.length, fleschEase, fkGrade, fog, smog, colemanLiau, ari, avgGrade, avgSentence: W / S, longSentences, passive, adverbs, readingMinutes: W / 230, level, audience }
}

// ───────────────────────── Headline analyzer

const POWER = new Set('amazing best biggest brilliant cheap complete crucial easy effortless essential exclusive expert fast free guaranteed hidden honest huge instant insider killer latest lazy legendary little-known master mistakes money must never new now perfect powerful proven quick rare remarkable revealed safe secret shocking simple smart startling stunning surprising today top truth ultimate unbelievable unique urgent vital warning weird win wonderful worst you your why how what when'.split(' '))
const EMOTION = new Set('love hate fear angry happy sad crazy insane mind-blowing heartbreaking hilarious inspiring painful scary shocking terrifying thrilling unforgettable worried beautiful brave dangerous dream epic fail fun heart hope horrible joy lonely magic miracle panic pride rage regret risky shame struggle success tears tragic triumph'.split(' '))
const COMMON = new Set('a about after all also an and any are as at be because been but by can could do for from get got had has have he her his i if in into is it its just like make many me more most my no not of on one only or other our out over people say see she so some take than that the their them then there these they this time to up us use was way we were what when which who will with would'.split(' '))

export interface HeadlineReport { score: number; words: number; chars: number; type: string; power: string[]; emotional: string[]; common: number; uncommon: number; checks: Array<{ ok: boolean; text: string }>; serp: string }

export function analyzeHeadline(raw: string): HeadlineReport | null {
  const h = raw.trim().replace(/\s+/g, ' ')
  const words = h.match(/[\p{L}\p{N}'’-]+/gu) ?? []
  if (words.length === 0) return null
  const lower = words.map((w) => w.toLowerCase())
  const power = [...new Set(lower.filter((w) => POWER.has(w)))]
  const emotional = [...new Set(lower.filter((w) => EMOTION.has(w)))]
  const common = lower.filter((w) => COMMON.has(w)).length
  const uncommon = lower.length - common
  const hasNumber = /\d/.test(h)
  const type = /^\d+\b|\b\d+\s+(ways|tips|reasons|things|ideas|steps|mistakes|tools|examples)\b/i.test(h) ? 'List' : /^how\b|\bhow to\b/i.test(h) ? 'How-to' : /\?$/.test(h) ? 'Question' : /\b(vs\.?|versus)\b/i.test(h) ? 'Comparison' : /\b(guide|explained|everything you need)\b/i.test(h) ? 'Guide' : 'General'
  const checks = [
    { ok: words.length >= 6 && words.length <= 13, text: `${words.length} words: 6 to 13 words tends to get the most clicks.` },
    { ok: h.length <= 60, text: `${h.length} characters: Google usually shows about 55 to 60 before cutting a title.` },
    { ok: hasNumber, text: hasNumber ? 'Has a number: numbers make the benefit concrete.' : 'No number: a specific number ("7 ways", "in 10 minutes") often lifts clicks.' },
    { ok: power.length > 0, text: power.length ? `Power words: ${power.join(', ')}.` : 'No power words such as "proven", "simple", "free" or "you".' },
    { ok: emotional.length > 0 || type === 'Question', text: emotional.length ? `Emotional words: ${emotional.join(', ')}.` : 'Little emotion: a feeling word or a question draws readers in.' },
    { ok: common / words.length >= 0.2 && common / words.length <= 0.6, text: `${Math.round((common / words.length) * 100)}% common words: 20 to 60% reads naturally.` },
    { ok: !/!{2,}|\?{2,}/.test(h) && h !== h.toUpperCase(), text: h === h.toUpperCase() && /[A-Z]/.test(h) ? 'ALL CAPS reads as shouting.' : 'No shouting (all caps or !!!).' },
  ]
  let score = 30
  score += words.length >= 6 && words.length <= 13 ? 15 : words.length >= 4 && words.length <= 16 ? 7 : 0
  score += h.length <= 60 ? 10 : h.length <= 70 ? 5 : 0
  score += hasNumber ? 8 : 0
  score += Math.min(15, power.length * 6)
  score += Math.min(10, emotional.length * 5) + (type === 'Question' ? 3 : 0)
  score += type !== 'General' ? 7 : 0
  score += checks[5].ok ? 5 : 0
  score -= checks[6].ok ? 0 : 10
  const serp = h.length > 60 ? `${h.slice(0, 57).replace(/\s+\S*$/, '')}...` : h
  return { score: Math.max(0, Math.min(100, Math.round(score))), words: words.length, chars: h.length, type, power, emotional, common, uncommon, checks, serp }
}

// ───────────────────────── Keyword density

export const STOP_WORDS = new Set([...COMMON, ...'am an are aren\'t being both did does doing down during each few further here how its itself let me myself nor off once ours ourselves own same should such theirs themselves those through too under until very what\'s where while whom why you your yours yourself'.split(' ')])

export function keywordDensity(text: string, n: 1 | 2 | 3, opts: { skipStop: boolean; min: number }): { total: number; rows: Array<{ phrase: string; count: number; density: number }> } {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [])
  const counts = new Map<string, number>()
  for (let i = 0; i + n <= words.length; i++) {
    const gram = words.slice(i, i + n)
    if (opts.skipStop && (STOP_WORDS.has(gram[0]) || STOP_WORDS.has(gram[n - 1]))) continue
    if (gram.some((g) => g.length < 2 && !/\d/.test(g))) continue
    const k = gram.join(' ')
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  const rows = [...counts].filter(([, c]) => c >= opts.min).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 50).map(([phrase, count]) => ({ phrase, count, density: words.length ? (count * n * 100) / words.length : 0 }))
  return { total: words.length, rows }
}

// ───────────────────────── Social character counting

const seg = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null
export function graphemes(text: string): string[] {
  return seg ? Array.from(seg.segment(text), (s) => s.segment) : Array.from(text)
}

/** X (Twitter) weighted length: most Latin text counts 1, CJK and emoji count 2, every link counts 23. */
export function xLength(text: string): number {
  const urlRe = /\bhttps?:\/\/[^\s]+|\b(?:[a-z0-9-]+\.)+(?:com|in|org|net|io|co|ai|dev|app|me)\b(?:\/[^\s]*)?/gi
  let len = 0
  const withoutUrls = text.replace(urlRe, () => { len += 23; return '' })
  for (const g of graphemes(withoutUrls)) {
    if (/\p{Extended_Pictographic}/u.test(g)) { len += 2; continue }
    for (const ch of g) {
      const c = ch.codePointAt(0)!
      len += (c <= 4351 || (c >= 8192 && c <= 8205) || (c >= 8208 && c <= 8223) || (c >= 8242 && c <= 8247)) ? 1 : 2
    }
  }
  return len
}

export const SOCIAL_LIMITS = [
  { id: 'x', name: 'X post', limit: 280, weighted: true },
  { id: 'xpremium', name: 'X Premium post', limit: 25000, weighted: true },
  { id: 'threads', name: 'Threads', limit: 500 },
  { id: 'instagram', name: 'Instagram caption', limit: 2200, hashtags: 30 },
  { id: 'igbio', name: 'Instagram bio', limit: 150 },
  { id: 'linkedin', name: 'LinkedIn post', limit: 3000 },
  { id: 'liheadline', name: 'LinkedIn headline', limit: 220 },
  { id: 'facebook', name: 'Facebook post', limit: 63206 },
  { id: 'youtubeTitle', name: 'YouTube title', limit: 100 },
  { id: 'youtubeDesc', name: 'YouTube description', limit: 5000 },
  { id: 'tiktok', name: 'TikTok caption', limit: 4000 },
  { id: 'pinterest', name: 'Pinterest description', limit: 500 },
  { id: 'sms', name: 'SMS (one message)', limit: 160 },
  { id: 'meta', name: 'Google meta description', limit: 160 },
] as const

export function hashtagsOf(text: string): string[] { return text.match(/(?:^|\s)#[\p{L}\p{N}_]+/gu)?.map((h) => h.trim()) ?? [] }
export function mentionsOf(text: string): string[] { return text.match(/(?:^|\s)@[\w.]+/g)?.map((h) => h.trim()) ?? [] }

// ───────────────────────── Caption formatter

/** Keeps blank lines in Instagram/LinkedIn captions (apps collapse them) and tidies spacing and hashtags. */
export function formatCaption(text: string, o: { blank: 'braille' | 'dot' | 'none'; hashtagsAtEnd: boolean; dedupeTags: boolean; trimSpaces: boolean; bullets: 'keep' | 'dot' | 'arrow' | 'check' }): string {
  let t = text.replace(/\r\n?/g, '\n')
  if (o.trimSpaces) t = t.split('\n').map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n')
  if (o.bullets !== 'keep') { const b = o.bullets === 'dot' ? '•' : o.bullets === 'arrow' ? '➜' : '✅'; t = t.replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, `${b} `) }
  let tags: string[] = []
  if (o.hashtagsAtEnd || o.dedupeTags) {
    tags = hashtagsOf(t)
    if (o.dedupeTags) { const seen = new Set<string>(); tags = tags.filter((h) => { const k = h.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true }) }
    if (o.hashtagsAtEnd) t = t.replace(/(?:^|[ \t])#[\p{L}\p{N}_]+/gmu, '').split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n{3,}/g, '\n\n').trim()
  }
  const filler = o.blank === 'braille' ? '⠀' : o.blank === 'dot' ? '.' : ''
  if (filler) t = t.replace(/\n[ \t]*\n/g, `\n${filler}\n`)
  if (o.hashtagsAtEnd && tags.length) t = `${t}\n${filler ? `${filler}\n` : '\n'}${tags.join(' ')}`
  return t.trim()
}

// ───────────────────────── HTML entities

const NAMED: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', ' ': '&nbsp;', '©': '&copy;', '®': '&reg;', '™': '&trade;', '₹': '&#8377;', '€': '&euro;', '£': '&pound;', '—': '&mdash;', '–': '&ndash;', '…': '&hellip;', '“': '&ldquo;', '”': '&rdquo;', '‘': '&lsquo;', '’': '&rsquo;' }
const DECODE: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', reg: '®', trade: '™', euro: '€', pound: '£', mdash: '—', ndash: '–', hellip: '…', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', times: '×', divide: '÷', deg: '°', rupee: '₹', laquo: '«', raquo: '»', bull: '•', middot: '·', cent: '¢', yen: '¥', sect: '§', para: '¶', plusmn: '±', frac12: '½', frac14: '¼', frac34: '¾' }

export function encodeEntities(text: string, mode: 'basic' | 'named' | 'all'): string {
  let out = ''
  for (const ch of text) {
    const c = ch.codePointAt(0)!
    if (mode === 'basic') out += ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[ch] ?? ch
    else if (NAMED[ch]) out += NAMED[ch]
    else if (mode === 'all' && c > 126) out += `&#${c};`
    else out += ch
  }
  return out
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, body: string) => {
    if (body[0] === '#') {
      const n = body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10)
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m
    }
    return DECODE[body.toLowerCase()] ?? m
  })
}

// ───────────────────────── Text ⇄ binary / hex / octal / decimal

export type CodeBase = 'binary' | 'hex' | 'octal' | 'decimal'
const RADIX: Record<CodeBase, number> = { binary: 2, hex: 16, octal: 8, decimal: 10 }
const PAD: Record<CodeBase, number> = { binary: 8, hex: 2, octal: 3, decimal: 0 }

export function textToCodes(text: string, base: CodeBase, sep = ' '): string {
  return Array.from(new TextEncoder().encode(text), (b) => b.toString(RADIX[base]).padStart(PAD[base], '0').toUpperCase()).join(sep)
}

export function codesToText(codes: string, base: CodeBase): string {
  let parts = codes.trim().split(/[\s,]+/).filter(Boolean)
  if (base === 'binary' && parts.length === 1 && parts[0].length > 8 && parts[0].length % 8 === 0) parts = parts[0].match(/.{8}/g)!
  if (base === 'hex' && parts.length === 1 && parts[0].length > 2 && parts[0].length % 2 === 0) parts = parts[0].replace(/^0x/i, '').match(/.{2}/g)!
  const bytes = parts.map((p) => {
    const clean = p.replace(/^0[xbo]/i, '')
    const valid = { binary: /^[01]+$/, hex: /^[0-9a-f]+$/i, octal: /^[0-7]+$/, decimal: /^\d+$/ }[base]
    if (!valid.test(clean)) throw new Error(`"${p}" is not a valid ${base} number.`)
    const n = parseInt(clean, RADIX[base])
    if (n > 255) throw new Error(`"${p}" is bigger than one byte (255). Separate each byte with a space.`)
    return n
  })
  return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes))
}

// ───────────────────────── Number bases (any size)

export function convertBase(input: string, from: number): { ok: true; value: bigint; negative: boolean } | { ok: false; error: string } {
  let s = input.trim().replace(/[\s_,]/g, '').toLowerCase()
  if (!s) return { ok: false, error: '' }
  const negative = s.startsWith('-')
  if (negative) s = s.slice(1)
  if (from === 16) s = s.replace(/^0x/, ''); else if (from === 2) s = s.replace(/^0b/, ''); else if (from === 8) s = s.replace(/^0o/, '')
  const digits = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, from)
  if (!s || [...s].some((c) => !digits.includes(c))) return { ok: false, error: `Only the digits ${digits.length <= 10 ? digits : `0-9 and a-${digits[digits.length - 1]}`} are allowed in base ${from}.` }
  if (s.length > 300) return { ok: false, error: 'Up to 300 digits.' }
  let v = BigInt(0)
  const B = BigInt(from)
  for (const c of s) v = v * B + BigInt(digits.indexOf(c))
  return { ok: true, value: v, negative }
}

export function bigToBase(v: bigint, base: number, negative = false): string {
  return (negative && v !== BigInt(0) ? '-' : '') + v.toString(base).toUpperCase()
}

// ───────────────────────── Words ⇄ numbers

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function below1000(n: number): string {
  const h = Math.floor(n / 100), r = n % 100
  const parts: string[] = []
  if (h) parts.push(`${ONES[h]} hundred`)
  if (r) parts.push(r < 20 ? ONES[r] : TENS[Math.floor(r / 10)] + (r % 10 ? `-${ONES[r % 10]}` : ''))
  return parts.join(' ')
}

/** Whole numbers to words, Indian (lakh, crore) or international (million, billion) grouping. */
export function numberToWords(value: bigint, system: 'indian' | 'international'): string {
  if (value === BigInt(0)) return 'zero'
  const neg = value < BigInt(0)
  let n = neg ? -value : value
  const parts: string[] = []
  if (system === 'indian') {
    const crore = BigInt(10_000_000)
    const c = n / crore
    n = n % crore
    if (c > BigInt(0)) parts.push(`${numberToWords(c, 'indian')} crore`)
    const rest = Number(n)
    const lakh = Math.floor(rest / 100000), thousand = Math.floor((rest % 100000) / 1000), under = rest % 1000
    if (lakh) parts.push(`${below1000(lakh)} lakh`)
    if (thousand) parts.push(`${below1000(thousand)} thousand`)
    if (under) parts.push(below1000(under))
  } else {
    const scales = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion']
    const groups: number[] = []
    const K = BigInt(1000)
    while (n > BigInt(0)) { groups.push(Number(n % K)); n = n / K }
    if (groups.length > scales.length) throw new Error('That number is too large to write in words.')
    for (let i = groups.length - 1; i >= 0; i--) if (groups[i]) parts.push(`${below1000(groups[i])}${scales[i] ? ` ${scales[i]}` : ''}`)
  }
  return (neg ? 'minus ' : '') + parts.join(' ')
}

const WORD_VALUES: Record<string, number> = Object.fromEntries([...ONES.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, i * 10]).filter(([w]) => w)])
const SCALES: Record<string, bigint> = { thousand: BigInt(1e3), lakh: BigInt(1e5), lakhs: BigInt(1e5), lac: BigInt(1e5), lacs: BigInt(1e5), million: BigInt(1e6), crore: BigInt(1e7), crores: BigInt(1e7), billion: BigInt(1e9), arab: BigInt(1e9), trillion: BigInt(1e12) }

/** "two lakh fifty thousand and twelve" → 250012. Handles Indian and international scale words. */
export function wordsToNumber(text: string): { ok: true; value: bigint } | { ok: false; error: string } {
  const tokens = text.toLowerCase().replace(/rupees?|only|paise.*$/g, ' ').replace(/[,-]/g, ' ').split(/\s+/).filter((t) => t && t !== 'and' && t !== 'a')
  if (!tokens.length) return { ok: false, error: '' }
  let neg = false
  if (tokens[0] === 'minus' || tokens[0] === 'negative') { neg = true; tokens.shift() }
  // Parse greedily: a big scale word applies to everything before it that is smaller.
  const stack: Array<{ value: bigint; scale: bigint }> = []
  let current = BigInt(0)
  for (const t of tokens) {
    if (t in WORD_VALUES) current += BigInt(WORD_VALUES[t])
    else if (/^\d+(\.\d+)?$/.test(t)) current += BigInt(Math.round(Number(t)))
    else if (t === 'hundred') current = (current || BigInt(1)) * BigInt(100)
    else if (SCALES[t] !== undefined) {
      const scale = SCALES[t]
      let chunk = current
      while (stack.length && stack[stack.length - 1].scale < scale) chunk += stack.pop()!.value
      if (chunk === BigInt(0)) chunk = BigInt(1)
      stack.push({ value: chunk * scale, scale })
      current = BigInt(0)
    } else return { ok: false, error: `I do not know the word "${t}". Use words like "three lakh twenty thousand five hundred".` }
  }
  let total = current
  for (const s of stack) total += s.value
  return { ok: true, value: neg ? -total : total }
}

// ───────────────────────── Morse code

const MORSE: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.', '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-', '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-', '+': '.-.-.', '-': '-....-', _: '..--.-', '"': '.-..-.', $: '...-..-', '@': '.--.-.',
}
const FROM_MORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]))

export function toMorse(text: string): { code: string; skipped: string[] } {
  const skipped = new Set<string>()
  const code = text.toUpperCase().trim().split(/\s+/).map((w) => Array.from(w).map((c) => { const m = MORSE[c]; if (!m) skipped.add(c); return m }).filter(Boolean).join(' ')).filter(Boolean).join(' / ')
  return { code, skipped: [...skipped] }
}

export function fromMorse(code: string): string {
  return code.trim().replace(/[•·]/g, '.').replace(/[—–_]/g, '-').split(/\s*(?:\/|\|| {3,})\s*/).map((w) => w.split(/\s+/).map((l) => FROM_MORSE[l] ?? (l ? '�' : '')).join('')).join(' ')
}

export const isMorse = (s: string) => /^[\s.\-/|•·—–_]+$/.test(s.trim()) && /[.\-]/.test(s)

// ───────────────────────── Citations

export interface CitationInput {
  type: 'website' | 'book' | 'journal' | 'video'
  authors: string; title: string; container: string; publisher: string; year: string; month: string; day: string
  url: string; accessed: string; volume: string; issue: string; pages: string; edition: string; doi: string
}

interface Name { first: string; last: string }
function parseAuthors(s: string): Name[] {
  return s.split(/\n|;| and /).map((x) => x.trim()).filter(Boolean).map((x) => {
    if (x.includes(',')) { const [last, first] = x.split(',').map((y) => y.trim()); return { first: first ?? '', last } }
    const parts = x.split(/\s+/)
    if (parts.length === 1) return { first: '', last: parts[0] }
    return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] }
  })
}
const initials = (first: string) => first.split(/[\s-]+/).filter(Boolean).map((p) => `${p[0].toUpperCase()}.`).join(' ')
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const monthName = (m: string) => { const n = Number(m); return n >= 1 && n <= 12 ? MONTHS[n - 1] : m }
const sentenceCase = (t: string) => t.replace(/(^|[:.?!]\s+)(\p{L})|(\p{L}[\p{L}'’]*)/gu, (m, pre, first, word) => (first ? pre + first.toUpperCase() : /^[A-Z]{2,}$/.test(word) || /^[A-Z][a-z]+[A-Z]/.test(word) ? word : word.toLowerCase()))
const titleCase = (t: string) => t.replace(/\p{L}[\p{L}'’]*/gu, (w, i: number) => (i > 0 && /^(a|an|the|and|but|or|for|nor|on|at|to|by|of|in|up|as|vs?)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)))
const end = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`)
function fmtDate(c: CitationInput, style: 'apa' | 'mla' | 'chicago'): string {
  if (!c.year) return style === 'apa' ? 'n.d.' : ''
  if (style === 'apa') return [c.year, c.month ? monthName(c.month) + (c.day ? ` ${Number(c.day)}` : '') : ''].filter(Boolean).join(', ')
  if (style === 'mla') return [c.day ? Number(c.day) : '', c.month ? monthName(c.month).slice(0, c.month && monthName(c.month).length > 4 ? 3 : 9) + (c.month && monthName(c.month).length > 4 ? '.' : '') : '', c.year].filter(Boolean).join(' ')
  return [c.month ? monthName(c.month) + (c.day ? ` ${Number(c.day)},` : '') : '', c.year].filter(Boolean).join(' ')
}
function accessedOn(c: CitationInput): Date | null { const d = c.accessed ? new Date(c.accessed) : null; return d && !Number.isNaN(d.getTime()) ? d : null }

export function cite(c: CitationInput, style: 'apa' | 'mla' | 'chicago' | 'harvard'): string {
  const names = parseAuthors(c.authors)
  const title = c.title.trim()
  const url = c.doi ? `https://doi.org/${c.doi.replace(/^https?:\/\/doi\.org\//, '')}` : c.url.trim()
  const acc = accessedOn(c)
  if (style === 'apa' || style === 'harvard') {
    const list = names.map((n) => `${n.last}${n.first ? `, ${initials(n.first)}` : ''}`)
    const authors = list.length === 0 ? '' : list.length === 1 ? list[0] : list.length <= 20 ? `${list.slice(0, -1).join(', ')}${style === 'apa' ? ',' : ''} ${style === 'apa' ? '&' : 'and'} ${list[list.length - 1]}` : `${list.slice(0, 19).join(', ')}, ... ${list[list.length - 1]}`
    const date = style === 'apa' ? `(${fmtDate(c, 'apa')})` : `(${c.year || 'n.d.'})`
    const t = c.type === 'journal' ? sentenceCase(title) : `*${sentenceCase(title)}*`
    const head = authors ? `${end(authors)} ${date}. ` : `${t}. ${date}. `
    const titlePart = authors ? `${end(t)} ` : ''
    if (c.type === 'journal') {
      const vol = [c.container ? `*${titleCase(c.container)}*` : '', c.volume ? `*${c.volume}*${c.issue ? `(${c.issue})` : ''}` : '', c.pages].filter(Boolean).join(', ')
      return `${head}${titlePart}${vol ? end(vol) + ' ' : ''}${url}`.trim()
    }
    if (c.type === 'book') return `${head}${titlePart.replace(/\*\. $/, `${c.edition ? ` (${c.edition} ed.)` : ''}*. `)}${c.publisher ? end(c.publisher) + ' ' : ''}${url}`.trim()
    const site = c.container && c.container !== authors ? end(c.container) + ' ' : ''
    const harvardAccess = style === 'harvard' && acc ? ` (Accessed: ${acc.getDate()} ${MONTHS[acc.getMonth()]} ${acc.getFullYear()})` : ''
    return `${head}${titlePart}${c.type === 'video' ? '[Video]. ' : ''}${site}${style === 'harvard' && url ? `Available at: ${url}${harvardAccess}.` : url}`.trim()
  }
  if (style === 'mla') {
    const authors = names.length === 0 ? '' : names.length === 1 ? `${names[0].last}${names[0].first ? `, ${names[0].first}` : ''}` : names.length === 2 ? `${names[0].last}, ${names[0].first}, and ${names[1].first} ${names[1].last}` : `${names[0].last}, ${names[0].first}, et al`
    const t = c.type === 'book' ? `*${titleCase(title)}*` : `"${end(titleCase(title))}"`
    const parts = [c.type === 'book' ? '' : c.container ? `*${titleCase(c.container)}*` : '', c.type === 'book' && c.edition ? `${c.edition} ed.` : '', c.volume ? `vol. ${c.volume}` : '', c.issue ? `no. ${c.issue}` : '', c.publisher, fmtDate(c, 'mla'), c.pages ? `pp. ${c.pages}` : '', url.replace(/^https?:\/\//, '')].filter(Boolean)
    const accessed = acc && c.type !== 'book' ? ` Accessed ${acc.getDate()} ${MONTHS[acc.getMonth()].slice(0, 3)}. ${acc.getFullYear()}.` : ''
    return `${authors ? end(authors) + ' ' : ''}${c.type === 'book' ? end(t) : t} ${parts.length ? end(parts.join(', ')) : ''}${accessed}`.replace(/\s+/g, ' ').trim()
  }
  // Chicago (notes-bibliography, bibliography entry)
  const authors = names.length === 0 ? '' : names.length === 1 ? `${names[0].last}${names[0].first ? `, ${names[0].first}` : ''}` : `${names[0].last}, ${names[0].first}, ${names.slice(1, -1).map((n) => `${n.first} ${n.last}`).join(', ')}${names.length > 2 ? ',' : ''} and ${names[names.length - 1].first} ${names[names.length - 1].last}`.replace(/, ,/g, ',')
  const t = c.type === 'book' ? `*${titleCase(title)}*` : `"${end(titleCase(title))}"`
  if (c.type === 'book') return `${authors ? end(authors) + ' ' : ''}${end(t)} ${[c.publisher, c.year].filter(Boolean).join(', ')}${c.publisher || c.year ? '. ' : ''}${url}`.trim()
  if (c.type === 'journal') return `${authors ? end(authors) + ' ' : ''}${t} *${titleCase(c.container)}* ${c.volume}${c.issue ? `, no. ${c.issue}` : ''} (${c.year})${c.pages ? `: ${c.pages}` : ''}. ${url}`.replace(/\s+/g, ' ').trim()
  const accessed = acc && !c.year ? `Accessed ${MONTHS[acc.getMonth()]} ${acc.getDate()}, ${acc.getFullYear()}. ` : ''
  return `${authors ? end(authors) + ' ' : ''}${t} ${c.container ? end(c.container) + ' ' : ''}${c.year ? end(fmtDate(c, 'chicago')) + ' ' : ''}${accessed}${url}`.replace(/\s+/g, ' ').trim()
}
