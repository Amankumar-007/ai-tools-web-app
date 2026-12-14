'use client'

import { formatIN } from '@/lib/daily-tools/calc/format'
import { csvToJson, detectDelimiter, fromYaml, htmlToMarkdown, jsonToCsv, jsonToXml, toYaml, xmlToJson } from '@/lib/daily-tools/more/convert'
import {
  analyzeHeadline, bigToBase, cite, codesToText, convertBase, decodeEntities, encodeEntities, findHidden, formatCaption, fromMorse, graphemes, hashtagsOf,
  INVISIBLE_CHARS, isMorse, keywordDensity, lorem, mentionsOf, numberToWords, readability, removeLineBreaks, repeatText, scramble, SOCIAL_LIMITS, stripHidden,
  textToCodes, toMorse, wordsToNumber, xLength, type CitationInput, type CodeBase,
} from '@/lib/daily-tools/more/text'
import { copyText } from '../ui'
import FormTool from './FormTool'
import type { Output, ToolDef } from './types'

const MAX = 1_000_000
const tooLong = (s: string) => (s.length > MAX ? { error: 'That is over 1,000,000 characters. Split it into smaller parts.' } : null)
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0)

function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const ratio = value / max
  const color = ratio > 1 ? 'bg-red-500' : ratio > 0.9 ? 'bg-amber-500' : 'bg-emerald-500'
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs"><span className="font-medium text-zinc-700 dark:text-zinc-300">{label}</span><span className={`tabular-nums ${ratio > 1 ? 'font-semibold text-red-600' : 'text-zinc-500'}`}>{formatIN(value, 0)} / {formatIN(max, 0)}{ratio > 1 ? ` (${formatIN(value - max, 0)} over)` : ''}</span></div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} /></div>
    </div>
  )
}

function ScoreRing({ score, label }: { score: number; label: string }) {
  const color = score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'
  return (
    <div className="flex items-center gap-4">
      <div className="relative h-24 w-24 shrink-0 rounded-full" style={{ background: `conic-gradient(${color} ${score * 3.6}deg, rgba(161,161,170,.25) 0deg)` }}>
        <div className="absolute inset-2 flex flex-col items-center justify-center rounded-full bg-white dark:bg-zinc-900"><span className="text-2xl font-bold tabular-nums">{score}</span><span className="text-[10px] uppercase tracking-wide text-zinc-500">/ 100</span></div>
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{label}</p>
    </div>
  )
}

const pretty = (x: unknown, indent: string) => JSON.stringify(x, null, indent === 'min' ? undefined : indent === 'tab' ? '\t' : Number(indent))

export const DEFS: Record<string, ToolDef> = {
  'remove-line-breaks': {
    fields: [
      { id: 'text', label: 'Text with unwanted line breaks', kind: 'textarea', rows: 8, default: '', placeholder: 'Paste text copied from a PDF, email or website...' },
      { id: 'mode', label: 'Replace line breaks with', kind: 'segmented', options: [{ value: 'space', label: 'A space' }, { value: 'paragraphs', label: 'Keep paragraphs' }, { value: 'none', label: 'Nothing' }, { value: 'comma', label: 'Comma list' }], default: 'paragraphs' },
      { id: 'hidden', label: 'Also remove hidden characters (zero-width spaces, soft hyphens)', kind: 'checkbox', default: true },
    ],
    example: { text: 'Text copied from a PDF often has a line\nbreak at the end of every line, so it looks\nbroken when you paste it into an email.\n\nThis tool joins the lines back into proper para-\ngraphs while keeping real paragraph breaks.' },
    run: (v) => {
      if (!v.text) return null
      const e = tooLong(v.text); if (e) return e
      const out = removeLineBreaks(v.hidden ? stripHidden(v.text) : v.text, v.mode)
      const before = (v.text.match(/\n/g) ?? []).length, after = (out.match(/\n/g) ?? []).length
      return { stats: [{ label: 'Line breaks removed', value: before - after }, { label: 'Words', value: words(out) }], blocks: [{ label: 'Clean text', text: out, mono: false }] }
    },
  },

  'invisible-character': {
    fields: [
      { id: 'kind', label: 'Invisible character', kind: 'select', options: INVISIBLE_CHARS.map((c) => ({ value: c.id, label: c.name })), default: 'hangul' },
      { id: 'count', label: 'How many', kind: 'number', default: '1' },
      { id: 'check', label: 'Check text for hidden characters (optional)', kind: 'textarea', rows: 3, default: '', placeholder: 'Paste text here to find and remove invisible characters' },
    ],
    run: (v) => {
      const c = INVISIBLE_CHARS.find((x) => x.id === v.kind)!
      const n = Math.max(1, Math.min(500, Math.floor(Number(v.count) || 1)))
      const text = c.char.repeat(n)
      const out: Output = {
        view: (
          <div className="flex flex-col items-center gap-3 py-2">
            <button type="button" onClick={() => void copyText(text, 'Invisible character copied')} className="rounded-2xl bg-orange-500 px-8 py-4 text-lg font-semibold text-white shadow-sm hover:bg-orange-600">Copy {n > 1 ? `${n} invisible characters` : 'invisible character'}</button>
            <p className="text-center text-sm text-zinc-500">{c.use}. Between the brackets: [<span className="bg-orange-200 dark:bg-orange-500/40">{text}</span>]</p>
          </div>
        ),
        note: 'Some apps block blank names or strip certain characters. If one does not work, try the Hangul filler or Braille blank.',
      }
      if (v.check) {
        const found = findHidden(v.check)
        out.table = found.length ? { head: ['Hidden character', 'Code', 'Found'], rows: found.map((f) => [f.name, f.code, f.count]) } : undefined
        out.blocks = [{ label: found.length ? 'Text with hidden characters removed' : 'No hidden characters found', text: stripHidden(v.check), mono: false }]
      }
      return out
    },
  },

  'text-repeater': {
    fields: [
      { id: 'text', label: 'Text to repeat', kind: 'textarea', rows: 3, default: 'Happy Birthday! 🎉' },
      { id: 'times', label: 'Repeat', kind: 'number', suffix: 'times', default: '10' },
      { id: 'sep', label: 'Separate with', kind: 'segmented', options: [{ value: 'newline', label: 'New line' }, { value: 'space', label: 'Space' }, { value: 'none', label: 'Nothing' }, { value: ', ', label: 'Comma' }], default: 'newline' },
      { id: 'number', label: 'Number each line', kind: 'checkbox', default: false },
    ],
    run: (v) => {
      if (!v.text) return null
      let out = repeatText(v.text, Number(v.times) || 0, v.sep)
      if (v.number && v.sep === 'newline') out = out.split('\n').map((l: string, i: number) => `${i + 1}. ${l}`).join('\n')
      return { stats: [{ label: 'Characters', value: formatIN(out.length, 0) }, { label: 'Words', value: formatIN(words(out), 0) }], blocks: [{ label: 'Repeated text', text: out, rows: 10, mono: false, filename: 'repeated.txt' }], note: out.length > 4096 ? 'WhatsApp messages over about 65,000 characters may be cut or refused, and sending floods of text can get you blocked.' : undefined }
    },
  },

  'word-scrambler': {
    live: false, action: 'Scramble',
    fields: [
      { id: 'text', label: 'Text', kind: 'textarea', rows: 5, default: 'The quick brown fox jumps over the lazy dog' },
      { id: 'mode', label: 'Scramble', kind: 'segmented', options: [{ value: 'words', label: 'Word order' }, { value: 'inner', label: 'Letters (keep first & last)' }, { value: 'letters', label: 'All letters' }, { value: 'lines', label: 'Line order' }], default: 'words' },
    ],
    run: (v) => (v.text ? { blocks: [{ label: 'Scrambled', text: scramble(v.text, v.mode), mono: false }], note: v.mode === 'inner' ? 'Most people can still read words when only the middle letters are shuffled.' : 'Press Scramble again for a new order. Good for word puzzles, jumbles and classroom games.' } : null),
  },

  'lorem-ipsum-generator': {
    live: false, action: 'Generate',
    fields: [
      { id: 'kind', label: 'Generate', kind: 'segmented', options: [{ value: 'paragraphs', label: 'Paragraphs' }, { value: 'sentences', label: 'Sentences' }, { value: 'words', label: 'Words' }, { value: 'list', label: 'List items' }], default: 'paragraphs' },
      { id: 'count', label: 'How many', kind: 'number', default: '3' },
      { id: 'flavour', label: 'Style', kind: 'select', options: [{ value: 'latin', label: 'Classic Latin (lorem ipsum)' }, { value: 'hinglish', label: 'Hinglish dummy text' }], default: 'latin' },
      { id: 'classic', label: 'Start with “Lorem ipsum dolor sit amet”', kind: 'checkbox', default: true },
      { id: 'html', label: 'Wrap in HTML tags (<p>, <li>)', kind: 'checkbox', default: false },
    ],
    run: (v) => {
      const t = lorem(v.kind, Number(v.count), { classic: !!v.classic, flavour: v.flavour, html: !!v.html })
      return { stats: [{ label: 'Words', value: words(t.replace(/<[^>]+>/g, ' ')) }, { label: 'Characters', value: t.length }], blocks: [{ label: 'Placeholder text', text: t, rows: 10, mono: !!v.html }] }
    },
    example: { kind: 'paragraphs', count: '2' },
  },

  'readability-checker': {
    fields: [{ id: 'text', label: 'Your text (English)', kind: 'textarea', rows: 10, default: '', placeholder: 'Paste an article, email, essay or web page copy...' }],
    example: { text: 'Readability scores estimate how easy your writing is to read. They count words, sentences and syllables. Short sentences and common words score better. That matters because most people skim online. If your page is hard to read, visitors leave before they reach the point. Aim for a Flesch score above 60 for general readers and keep most sentences under twenty words.' },
    run: (v) => {
      if (!v.text) return null
      const r = readability(v.text)
      if (!r) return { error: 'Add a few complete English sentences to score.' }
      const ease = Math.max(0, Math.min(100, Math.round(r.fleschEase)))
      return {
        view: <ScoreRing score={ease} label={`Flesch Reading Ease: ${r.level}. ${r.audience}. Higher is easier; 60 to 70 is plain English.`} />,
        stats: [
          { label: 'Grade level (average)', value: formatIN(r.avgGrade, 1), sub: 'US school grade needed to follow it' },
          { label: 'Average sentence', value: `${formatIN(r.avgSentence, 1)} words`, tone: r.avgSentence > 20 ? 'warn' : 'good', sub: 'Aim for under 20' },
          { label: 'Reading time', value: `${Math.max(1, Math.round(r.readingMinutes))} min`, sub: `${r.words} words · ${r.sentences} sentences` },
        ],
        table: { head: ['Formula', 'Score'], rows: [['Flesch Reading Ease', formatIN(r.fleschEase, 1)], ['Flesch-Kincaid Grade', formatIN(r.fkGrade, 1)], ['Gunning Fog', formatIN(r.fog, 1)], ['SMOG', formatIN(r.smog, 1)], ['Coleman-Liau', formatIN(r.colemanLiau, 1)], ['Automated Readability (ARI)', formatIN(r.ari, 1)], ['Complex words (3+ syllables)', `${r.complexWords} (${formatIN((r.complexWords / r.words) * 100, 1)}%)`], ['Possible passive voice', r.passive], ['Adverbs ending in -ly', r.adverbs]] },
        note: r.longSentences.length ? <><b>Long sentences to split:</b><ul className="mt-1 list-disc space-y-1 pl-5">{r.longSentences.map((s, i) => <li key={i}>{s.length > 220 ? `${s.slice(0, 220)}…` : s}</li>)}</ul></> : 'No sentences over 25 words. Nice and readable.',
      }
    },
  },

  'headline-analyzer': {
    fields: [{ id: 'h', label: 'Your headline or title', kind: 'text', default: '', placeholder: 'e.g. 7 Simple Ways to Save Tax in 2026 (That Most People Miss)', wide: true }],
    example: { h: '7 Simple Ways to Save Tax in 2026 That Most People Miss' },
    run: (v) => {
      const r = analyzeHeadline(v.h)
      if (!r) return null
      return {
        view: (
          <div className="space-y-4">
            <ScoreRing score={r.score} label={`${r.type} headline · ${r.words} words · ${r.chars} characters`} />
            <div className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <p className="text-xs text-zinc-500">How it may look on Google</p>
              <p className="mt-1 truncate text-lg text-[#1a0dab] dark:text-[#8ab4f8]">{r.serp}</p>
            </div>
            <ul className="space-y-1.5 text-sm">{r.checks.map((c, i) => <li key={i} className="flex gap-2"><span className={c.ok ? 'text-emerald-600' : 'text-amber-600'}>{c.ok ? '✓' : '!'}</span>{c.text}</li>)}</ul>
          </div>
        ),
        note: 'A score is a guide built from patterns that tend to work (length, numbers, power and emotional words), not a prediction. The best headline is clear and honest about what the reader gets.',
      }
    },
  },

  'keyword-density-checker': {
    fields: [
      { id: 'text', label: 'Page text', kind: 'textarea', rows: 9, default: '', placeholder: 'Paste the article or page copy' },
      { id: 'n', label: 'Phrase length', kind: 'segmented', options: [{ value: '1', label: '1 word' }, { value: '2', label: '2 words' }, { value: '3', label: '3 words' }], default: '1' },
      { id: 'focus', label: 'Focus keyword (optional)', kind: 'text', default: '' },
      { id: 'stop', label: 'Ignore common words (the, and, of...)', kind: 'checkbox', default: true },
    ],
    run: (v) => {
      if (!v.text) return null
      const e = tooLong(v.text); if (e) return e
      const n = Number(v.n) as 1 | 2 | 3
      const r = keywordDensity(v.text, n, { skipStop: !!v.stop, min: 2 })
      const out: Output = { stats: [{ label: 'Total words', value: formatIN(r.total, 0) }, { label: 'Unique phrases (2+ uses)', value: r.rows.length }], table: r.rows.length ? { head: ['Phrase', 'Count', 'Density'], rows: r.rows.slice(0, 30).map((x) => [x.phrase, x.count, `${formatIN(x.density, 2)}%`]) } : undefined }
      const f = String(v.focus).trim().toLowerCase()
      if (f) {
        const fw = f.split(/\s+/).length
        const re = new RegExp(`(?<![\\p{L}\\p{N}])${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')}(?![\\p{L}\\p{N}])`, 'giu')
        const count = (v.text.match(re) ?? []).length
        const d = r.total ? (count * fw * 100) / r.total : 0
        out.stats!.push({ label: `“${f}”`, value: `${formatIN(d, 2)}%`, sub: `${count} times`, tone: d === 0 ? 'bad' : d > 3 ? 'warn' : 'good' })
        out.note = d === 0 ? 'Your focus keyword does not appear. Use it naturally in the title, first paragraph and a heading.' : d > 3 ? 'Above about 3% starts to read as keyword stuffing. Use synonyms and related phrases instead.' : 'A natural density. Search engines care far more about covering the topic well than an exact percentage.'
      }
      return out
    },
  },

  'social-media-character-counter': {
    fields: [
      { id: 'text', label: 'Your post', kind: 'textarea', rows: 7, default: '', placeholder: 'Type or paste your post, caption or bio' },
      { id: 'show', label: 'Check against', kind: 'segmented', options: [{ value: 'main', label: 'Main platforms' }, { value: 'all', label: 'All limits' }], default: 'main' },
    ],
    run: (v) => {
      const t: string = v.text ?? ''
      const g = graphemes(t).length
      const tags = hashtagsOf(t), mentions = mentionsOf(t)
      const list = v.show === 'all' ? SOCIAL_LIMITS : SOCIAL_LIMITS.filter((l) => ['x', 'instagram', 'linkedin', 'threads', 'youtubeTitle', 'meta'].includes(l.id))
      return {
        stats: [
          { label: 'Characters', value: formatIN(g, 0), sub: `${formatIN(t.length, 0)} UTF-16 units · ${formatIN(xLength(t), 0)} as X counts them` },
          { label: 'Words', value: formatIN(words(t), 0), sub: `${t.split('\n').length} lines` },
          { label: 'Hashtags', value: tags.length, sub: mentions.length ? `${mentions.length} mentions` : 'Instagram allows 30', tone: tags.length > 30 ? 'bad' : 'default' },
        ],
        view: <div className="space-y-3">{list.map((l) => <Meter key={l.id} label={l.name} value={'weighted' in l && l.weighted ? xLength(t) : g} max={l.limit} />)}</div>,
        note: 'X counts most emoji and Chinese, Japanese and Korean characters as 2, and every link as 23. Emoji count as 1 character elsewhere here, the way people see them.',
      }
    },
  },

  'caption-formatter': {
    fields: [
      { id: 'text', label: 'Caption', kind: 'textarea', rows: 8, default: '', placeholder: 'Paste your caption with blank lines between paragraphs' },
      { id: 'blank', label: 'Keep blank lines using', kind: 'segmented', options: [{ value: 'braille', label: 'Invisible character' }, { value: 'dot', label: 'A dot (.)' }, { value: 'none', label: 'Leave as is' }], default: 'braille' },
      { id: 'bullets', label: 'Bullet style', kind: 'segmented', options: [{ value: 'keep', label: 'Keep' }, { value: 'dot', label: '•' }, { value: 'arrow', label: '➜' }, { value: 'check', label: '✅' }], default: 'keep' },
      { id: 'tags', label: 'Move hashtags to the end', kind: 'checkbox', default: true },
      { id: 'dedupe', label: 'Remove duplicate hashtags', kind: 'checkbox', default: true },
    ],
    example: { text: 'New recipe alert! #food #recipe\n\nThis 10 minute masala oats is my go-to breakfast.\n\n- Quick\n- Healthy\n- Cheap #food #healthy\n\nSave it for later 👇' },
    run: (v) => {
      if (!v.text) return null
      const out = formatCaption(v.text, { blank: v.blank, hashtagsAtEnd: !!v.tags, dedupeTags: !!v.dedupe, trimSpaces: true, bullets: v.bullets })
      return { stats: [{ label: 'Characters', value: graphemes(out).length, sub: 'Instagram limit 2,200', tone: graphemes(out).length > 2200 ? 'bad' : 'default' }, { label: 'Hashtags', value: hashtagsOf(out).length, tone: hashtagsOf(out).length > 30 ? 'bad' : 'default' }], blocks: [{ label: 'Formatted caption (copy and paste into the app)', text: out, mono: false }], note: 'Instagram and LinkedIn delete empty lines. A line that holds only an invisible character keeps your spacing.' }
    },
  },

  'html-entity-encoder': {
    fields: [
      { id: 'dir', label: 'Direction', kind: 'segmented', options: [{ value: 'enc', label: 'Encode' }, { value: 'dec', label: 'Decode' }], default: 'enc' },
      { id: 'text', label: 'Text', kind: 'textarea', rows: 6, default: '', mono: true, placeholder: '<p>Fish & chips © 2026</p>' },
      { id: 'mode', label: 'Encode', kind: 'select', options: [{ value: 'basic', label: 'Only & < > " \' (safe for HTML)' }, { value: 'named', label: 'Plus named symbols (© ₹ — …)' }, { value: 'all', label: 'Every non-ASCII character as &#…;' }], default: 'basic', show: (v) => v.dir === 'enc' },
    ],
    run: (v) => (v.text ? { blocks: [{ label: v.dir === 'enc' ? 'Encoded HTML' : 'Decoded text', text: v.dir === 'enc' ? encodeEntities(v.text, v.mode) : decodeEntities(v.text) }] } : null),
  },

  'text-to-binary': {
    fields: [
      { id: 'dir', label: 'Direction', kind: 'segmented', options: [{ value: 'enc', label: 'Text → code' }, { value: 'dec', label: 'Code → text' }], default: 'enc' },
      { id: 'base', label: 'Code', kind: 'segmented', options: [{ value: 'binary', label: 'Binary' }, { value: 'hex', label: 'Hex' }, { value: 'octal', label: 'Octal' }, { value: 'decimal', label: 'Decimal (bytes)' }], default: 'binary' },
      { id: 'text', label: 'Input', kind: 'textarea', rows: 5, default: '', mono: true, placeholder: 'Hello / 01001000 01101001' },
    ],
    run: (v) => {
      if (!v.text) return null
      const base = v.base as CodeBase
      const looksCode = /^[\s01]+$/.test(v.text.trim()) || (base !== 'binary' && /^[\s0-9a-fx,]+$/i.test(v.text.trim()))
      const dir = v.dir === 'enc' && looksCode && base === 'binary' && v.text.trim().length >= 8 ? 'dec' : v.dir
      const out = dir === 'enc' ? textToCodes(v.text, base) : codesToText(v.text, base)
      return { blocks: [{ label: dir === 'enc' ? `${base[0].toUpperCase() + base.slice(1)} (UTF-8 bytes)` : 'Text', text: out }], note: dir !== v.dir ? 'Your input looked like binary, so it was decoded to text.' : 'Text is encoded as UTF-8, so Hindi letters and emoji become several bytes each.' }
    },
  },

  'words-to-number': {
    fields: [
      { id: 'text', label: 'Number in words, or a number', kind: 'text', default: 'two lakh fifty thousand three hundred and twelve', wide: true, hint: 'Works both ways: type "4,50,000" to get the words.' },
    ],
    run: (v) => {
      const t = String(v.text).trim()
      if (!t) return null
      const digits = t.replace(/[,\s₹]/g, '')
      if (/^-?\d+$/.test(digits)) {
        if (digits.replace('-', '').length > 27) return { error: 'Up to 27 digits.' }
        const n = BigInt(digits)
        return { blocks: [{ label: 'Indian system (lakh, crore)', text: numberToWords(n, 'indian'), mono: false }, { label: 'International system (million, billion)', text: numberToWords(n, 'international'), mono: false }, { label: 'For a cheque', text: `Rupees ${numberToWords(n, 'indian').replace(/(^|\s)\S/g, (c) => c.toUpperCase())} Only`, mono: false }] }
      }
      const r = wordsToNumber(t)
      if (!r.ok) return r.error ? { error: r.error } : null
      const n = r.value
      return { stats: [{ label: 'Number', value: n.toString(), tone: 'good' }, { label: 'Indian format', value: Number(n) <= Number.MAX_SAFE_INTEGER ? new Intl.NumberFormat('en-IN').format(Number(n)) : n.toString() }, { label: 'International format', value: Number(n) <= Number.MAX_SAFE_INTEGER ? new Intl.NumberFormat('en-US').format(Number(n)) : n.toString() }] }
    },
  },

  'morse-code-translator': {
    fields: [{ id: 'text', label: 'Text or Morse code', kind: 'textarea', rows: 4, default: 'SOS', mono: true, hint: 'Morse: dots and dashes, a space between letters and / between words. The direction is detected automatically.' }],
    run: (v) => {
      const t = String(v.text)
      if (!t.trim()) return null
      if (isMorse(t)) return { blocks: [{ label: 'Text', text: fromMorse(t) }] }
      const r = toMorse(t)
      const play = () => {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const ctx = new Ctx(); const unit = 0.07; let time = ctx.currentTime + 0.05
        const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.frequency.value = 650; gain.gain.value = 0; osc.connect(gain).connect(ctx.destination); osc.start()
        for (const ch of r.code) {
          if (ch === '.' || ch === '-') { const d = ch === '.' ? unit : unit * 3; gain.gain.setValueAtTime(0.25, time); gain.gain.setValueAtTime(0, time + d); time += d + unit }
          else if (ch === ' ') time += unit * 2
          else if (ch === '/') time += unit * 2
        }
        osc.stop(time + 0.1); osc.onended = () => void ctx.close()
      }
      return {
        blocks: [{ label: 'Morse code', text: r.code }],
        view: <button type="button" onClick={play} className="rounded-full bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600">▶ Play as sound</button>,
        note: r.skipped.length ? `These characters have no Morse code and were skipped: ${r.skipped.join(' ')}` : undefined,
      }
    },
  },

  'number-base-converter': {
    fields: [
      { id: 'n', label: 'Number', kind: 'text', default: '255', mono: true },
      { id: 'from', label: 'It is in base', kind: 'select', options: [{ value: '10', label: 'Decimal (10)' }, { value: '2', label: 'Binary (2)' }, { value: '16', label: 'Hexadecimal (16)' }, { value: '8', label: 'Octal (8)' }, ...[3, 4, 5, 6, 7, 9, 12, 20, 32, 36].map((b) => ({ value: String(b), label: `Base ${b}` }))], default: '10' },
      { id: 'to', label: 'Also show base (2 to 36)', kind: 'number', default: '36' },
    ],
    run: (v) => {
      const r = convertBase(v.n, Number(v.from))
      if (!r.ok) return r.error ? { error: r.error } : null
      const to = Math.floor(Number(v.to))
      const rows: Array<[string, string]> = [['Decimal', bigToBase(r.value, 10, r.negative)], ['Binary', bigToBase(r.value, 2, r.negative)], ['Hexadecimal', bigToBase(r.value, 16, r.negative)], ['Octal', bigToBase(r.value, 8, r.negative)]]
      if (to >= 2 && to <= 36 && ![2, 8, 10, 16].includes(to)) rows.push([`Base ${to}`, bigToBase(r.value, to, r.negative)])
      const bin = r.value.toString(2)
      return { blocks: rows.map(([label, text]) => ({ label, text, rows: 1 })), note: `${bin.length} bits · ${Math.ceil(bin.length / 8)} byte${Math.ceil(bin.length / 8) === 1 ? '' : 's'}. Works with numbers of any size (no rounding).` }
    },
  },

  'citation-generator': {
    fields: [
      { id: 'style', label: 'Style', kind: 'segmented', options: [{ value: 'apa', label: 'APA 7' }, { value: 'mla', label: 'MLA 9' }, { value: 'chicago', label: 'Chicago' }, { value: 'harvard', label: 'Harvard' }], default: 'apa' },
      { id: 'type', label: 'Source type', kind: 'segmented', options: [{ value: 'website', label: 'Web page' }, { value: 'book', label: 'Book' }, { value: 'journal', label: 'Journal article' }, { value: 'video', label: 'Video' }], default: 'website' },
      { id: 'authors', label: 'Author(s), one per line', kind: 'textarea', rows: 2, default: '', placeholder: 'Priya Sharma\nRahul Verma' },
      { id: 'title', label: 'Title', kind: 'text', default: '', wide: true },
      { id: 'container', label: 'Website / journal / channel name', kind: 'text', default: '', show: (v) => v.type !== 'book' },
      { id: 'publisher', label: 'Publisher', kind: 'text', default: '', show: (v) => v.type === 'book' || v.type === 'website' },
      { id: 'year', label: 'Year published', kind: 'text', default: '' },
      { id: 'month', label: 'Month (1–12)', kind: 'text', default: '', show: (v) => v.type !== 'book' },
      { id: 'day', label: 'Day', kind: 'text', default: '', show: (v) => v.type === 'website' || v.type === 'video' },
      { id: 'volume', label: 'Volume', kind: 'text', default: '', show: (v) => v.type === 'journal' },
      { id: 'issue', label: 'Issue', kind: 'text', default: '', show: (v) => v.type === 'journal' },
      { id: 'pages', label: 'Pages', kind: 'text', default: '', placeholder: '45–67', show: (v) => v.type === 'journal' },
      { id: 'edition', label: 'Edition', kind: 'text', default: '', placeholder: '2nd', show: (v) => v.type === 'book' },
      { id: 'doi', label: 'DOI', kind: 'text', default: '', show: (v) => v.type === 'journal' || v.type === 'book' },
      { id: 'url', label: 'URL', kind: 'text', default: '', wide: true },
      { id: 'accessed', label: 'Date you accessed it', kind: 'date', default: '', show: (v) => v.type === 'website' },
    ],
    example: { type: 'website', authors: 'Priya Sharma', title: 'How UPI changed everyday payments in India', container: 'The Economic Review', year: '2025', month: '8', day: '14', url: 'https://example.com/upi-payments' },
    run: (v) => {
      if (!v.title) return { note: 'Fill in at least the title. Everything is formatted as you type.' }
      const c = v as unknown as CitationInput
      const main = cite(c, v.style)
      const plain = main.replace(/\*/g, '')
      const names = String(v.authors).split('\n').map((x) => x.trim()).filter(Boolean)
      const last = (s: string) => (s.includes(',') ? s.split(',')[0] : s.split(/\s+/).pop() ?? s)
      const intext = v.style === 'mla' ? `(${names.length ? (names.length > 2 ? `${last(names[0])} et al.` : names.map(last).join(' and ')) : `"${v.title.slice(0, 30)}"`}${v.pages ? ` ${String(v.pages).split(/[-–]/)[0]}` : ''})` : v.style === 'chicago' ? `${names.length ? last(names[0]) : v.title.slice(0, 30)}, ${v.title.split(/[:.]/)[0]}.` : `(${names.length ? (names.length > 2 ? `${last(names[0])} et al.` : names.map(last).join(v.style === 'apa' ? ' & ' : ' and ')) : v.title.slice(0, 30)}, ${v.year || 'n.d.'})`
      return {
        view: <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-[15px] leading-relaxed dark:border-zinc-800 dark:bg-zinc-950/50" style={{ paddingLeft: '2.5rem', textIndent: '-1.5rem' }} dangerouslySetInnerHTML={{ __html: main.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*]+)\*/g, '<i>$1</i>') }} />,
        blocks: [{ label: 'Reference (plain text)', text: plain, mono: false }, { label: 'In-text citation', text: intext, mono: false }],
        note: 'Italics are shown above; when you paste into Word or Google Docs, italicise the title (or the journal name and volume) yourself. Always check the details against your institution’s guide.',
      }
    },
  },

  'csv-json-converter': {
    fields: [
      { id: 'dir', label: 'Convert', kind: 'segmented', options: [{ value: 'c2j', label: 'CSV → JSON' }, { value: 'j2c', label: 'JSON → CSV' }], default: 'c2j' },
      { id: 'text', label: 'Input', kind: 'textarea', rows: 9, default: '', mono: true, placeholder: 'name,city,age\nAsha,Pune,29' },
      { id: 'file', label: 'Or open a file', kind: 'file', accept: '.csv,.tsv,.txt,.json', default: '' },
      { id: 'header', label: 'First row is a header', kind: 'checkbox', default: true, show: (v) => v.dir === 'c2j' },
      { id: 'types', label: 'Turn numbers and true/false into real values', kind: 'checkbox', default: true, show: (v) => v.dir === 'c2j' },
      { id: 'nest', label: 'Nest dotted headers (address.city → { address: { city } })', kind: 'checkbox', default: false, show: (v) => v.dir === 'c2j' },
      { id: 'delim', label: 'Delimiter', kind: 'select', options: [{ value: '', label: 'Detect automatically' }, { value: ',', label: 'Comma' }, { value: ';', label: 'Semicolon' }, { value: '\t', label: 'Tab' }, { value: '|', label: 'Pipe' }], default: '' },
      { id: 'indent', label: 'JSON indent', kind: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'tab', label: 'Tab' }, { value: 'min', label: 'Minified' }], default: '2', show: (v) => v.dir === 'c2j' },
    ],
    example: { dir: 'c2j', text: 'name,city,age,active\nAsha Rao,Pune,29,true\n"Verma, Rahul",Delhi,34,false' },
    run: async (v) => {
      const text = v.file instanceof File ? await v.file.text() : v.text
      if (!text?.trim()) return null
      const e = tooLong(text); if (e) return e
      if (v.dir === 'c2j') {
        const delimiter = v.delim || detectDelimiter(text)
        const data = csvToJson(text, { header: !!v.header, types: !!v.types, nest: !!v.nest, delimiter })
        const json = pretty(data, v.indent)
        return { stats: [{ label: 'Rows', value: data.length }, { label: 'Delimiter', value: delimiter === '\t' ? 'Tab' : delimiter }], blocks: [{ label: 'JSON', text: json, filename: 'data.json', mime: 'application/json', rows: 14 }] }
      }
      let data: unknown
      try { data = JSON.parse(text) } catch (err) { return { error: `Invalid JSON: ${(err as Error).message}` } }
      const csv = jsonToCsv(data, v.delim || ',')
      return { stats: [{ label: 'Rows', value: Math.max(0, csv.split('\n').length - 1) }], blocks: [{ label: 'CSV', text: csv, filename: 'data.csv', mime: 'text/csv', rows: 14 }], note: 'Nested objects become dotted column names (address.city). Lists of values are joined with “; ”. Opens directly in Excel and Google Sheets.' }
    },
  },

  'yaml-json-converter': {
    fields: [
      { id: 'dir', label: 'Convert', kind: 'segmented', options: [{ value: 'y2j', label: 'YAML → JSON' }, { value: 'j2y', label: 'JSON → YAML' }], default: 'y2j' },
      { id: 'text', label: 'Input', kind: 'textarea', rows: 12, default: '', mono: true },
      { id: 'indent', label: 'JSON indent', kind: 'select', options: [{ value: '2', label: '2 spaces' }, { value: '4', label: '4 spaces' }, { value: 'min', label: 'Minified' }], default: '2', show: (v) => v.dir === 'y2j' },
    ],
    example: { dir: 'y2j', text: '# Docker Compose style\nservices:\n  web:\n    image: nginx:1.27\n    ports:\n      - "8080:80"\n    environment:\n      DEBUG: false\n      WORKERS: 4\n  db:\n    image: postgres\n    volumes: [db-data, logs]\nvolumes:\n  db-data: {}\n' },
    swap: undefined,
    run: (v) => {
      if (!v.text?.trim()) return null
      if (v.dir === 'y2j') { const data = fromYaml(v.text); return { blocks: [{ label: 'JSON', text: pretty(data, v.indent), filename: 'data.json', mime: 'application/json', rows: 14 }] } }
      let data: unknown
      try { data = JSON.parse(v.text) } catch (err) { return { error: `Invalid JSON: ${(err as Error).message}` } }
      return { blocks: [{ label: 'YAML', text: toYaml(data) + '\n', filename: 'data.yaml', mime: 'text/yaml', rows: 14 }] }
    },
  },

  'xml-json-converter': {
    fields: [
      { id: 'dir', label: 'Convert', kind: 'segmented', options: [{ value: 'x2j', label: 'XML → JSON' }, { value: 'j2x', label: 'JSON → XML' }], default: 'x2j' },
      { id: 'text', label: 'Input', kind: 'textarea', rows: 12, default: '', mono: true },
      { id: 'prefix', label: 'Attribute prefix', kind: 'text', default: '@', mono: true },
    ],
    example: { dir: 'x2j', text: '<?xml version="1.0"?>\n<catalog>\n  <book id="b1" lang="en">\n    <title>Wings of Fire</title>\n    <author>A. P. J. Abdul Kalam</author>\n    <price currency="INR">299</price>\n  </book>\n  <book id="b2" lang="hi">\n    <title>Godaan</title>\n    <author>Premchand</author>\n    <price currency="INR">199</price>\n  </book>\n</catalog>' },
    run: (v) => {
      if (!v.text?.trim()) return null
      if (v.dir === 'x2j') return { blocks: [{ label: 'JSON', text: JSON.stringify(xmlToJson(v.text, v.prefix || '@'), null, 2), filename: 'data.json', mime: 'application/json', rows: 14 }], note: 'Repeated tags become arrays; attributes get the prefix; mixed text is kept as "#text".' }
      let data: unknown
      try { data = JSON.parse(v.text) } catch (err) { return { error: `Invalid JSON: ${(err as Error).message}` } }
      return { blocks: [{ label: 'XML', text: jsonToXml(data, 'root', v.prefix || '@'), filename: 'data.xml', mime: 'application/xml', rows: 14 }] }
    },
  },

  'html-to-markdown': {
    fields: [
      { id: 'text', label: 'HTML', kind: 'textarea', rows: 10, default: '', mono: true, placeholder: '<h1>Title</h1>\n<p>Some <strong>bold</strong> text and a <a href="https://example.com">link</a>.</p>' },
      { id: 'headings', label: 'Headings', kind: 'segmented', options: [{ value: 'atx', label: '# Heading' }, { value: 'setext', label: 'Underlined' }], default: 'atx' },
      { id: 'bullet', label: 'Bullets', kind: 'segmented', options: ['-', '*'], default: '-' },
      { id: 'links', label: 'Links', kind: 'segmented', options: [{ value: 'inline', label: 'Inline' }, { value: 'reference', label: 'Reference' }], default: 'inline' },
    ],
    example: { text: '<h2>Daily Tools</h2>\n<p>Free tools that run <strong>in your browser</strong>. Read the <a href="https://www.tomatoai.in/tools">full list</a>.</p>\n<ul><li>PDF tools</li><li>Calculators<ul><li>EMI</li><li>SIP</li></ul></li></ul>\n<table><tr><th>Tool</th><th>Price</th></tr><tr><td>JSON formatter</td><td>Free</td></tr></table>\n<pre><code class="language-js">console.log("hi")</code></pre>' },
    run: (v) => (v.text?.trim() ? { blocks: [{ label: 'Markdown', text: htmlToMarkdown(v.text, { headings: v.headings, bullet: v.bullet, links: v.links }), filename: 'page.md', mime: 'text/markdown', rows: 14 }], note: 'Scripts, styles and iframes are dropped. Tables become GitHub-flavoured Markdown tables.' } : null),
  },
}

export default function TextGroup({ slug }: { slug: string }) {
  const def = DEFS[slug]
  return def ? <FormTool key={slug} def={def} /> : null
}
