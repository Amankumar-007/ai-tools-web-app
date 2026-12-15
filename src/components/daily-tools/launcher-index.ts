import { DAILY_TOOLS, FEATURED_SLUGS, NEW_SLUGS } from '@/lib/daily-tools/registry'

/**
 * The search index behind the Ctrl+K launcher and the 404 page's "did you mean" list.
 * Imported lazily by both, so the 200-tool registry only downloads when someone needs it.
 */

export type LauncherGroup = 'Daily tools' | 'TomatoAI' | 'Pages' | 'Account' | 'Actions'
export type LauncherAction = 'theme' | 'copy-link'

export interface LauncherItem {
  id: string
  label: string
  hint: string
  /** Longer text for the preview pane. */
  description: string
  href: string
  group: LauncherGroup
  icon: string
  color: string
  keywords: string
  /** Small labels: "AI", "On device", "New"... */
  badges: string[]
  category?: string
  ai?: boolean
  action?: LauncherAction
}

const ORANGE = '#f97316'

const core = (id: string, label: string, hint: string, href: string, group: LauncherGroup, icon: string, color: string, keywords: string, ai = false): LauncherItem =>
  ({ id, label, hint, description: hint, href, group, icon, color, keywords, badges: ai ? ['AI'] : [], ai })

const CORE: LauncherItem[] = [
  core('chat', 'AI Chat', 'Chat with PDFs, documents and images', '/tomato-ai', 'TomatoAI', 'MessageCircle', '#ea580c', 'assistant chatgpt gemini claude ask', true),
  core('directory', 'AI Tools Directory', 'Search and compare 450+ AI tools', '/ai-tools', 'TomatoAI', 'Wrench', '#7c3aed', 'find best ai tool compare reviews'),
  core('summarizer', 'Summarizer', 'Summarise documents and articles', '/summarization', 'TomatoAI', 'FileText', '#0891b2', 'summary tldr shorten', true),
  core('resume', 'Resume Analyzer', 'Score and improve your resume', '/resume-analyzer', 'TomatoAI', 'GraduationCap', '#2563eb', 'cv ats job score', true),
  core('prompt', 'Prompt Generator', 'Turn an idea into a strong prompt', '/prompt-generator', 'TomatoAI', 'PenLine', '#db2777', 'prompts engineering', true),
  core('roadmap', 'Roadmap Generator', 'A learning roadmap for any skill', '/roadmap', 'TomatoAI', 'TrendingUp', '#16a34a', 'learn path career skill plan', true),
  core('content', 'Content Generator', 'Blog posts, ads and social copy', '/content-generator', 'TomatoAI', 'Type', '#c026d3', 'blog writing marketing copy', true),
  core('optimize', 'Optimize with AI', 'Improve any text with AI', '/optimize-with-ai', 'TomatoAI', 'PenLine', '#d97706', 'rewrite improve polish', true),
  core('prompts', 'Prompt Library', 'Ready-made prompts to copy', '/prompts', 'Pages', 'Hash', '#475569', 'templates examples'),
  core('trending', 'Trending AI tools', 'What people are using this week', '/trending', 'Pages', 'TrendingUp', '#dc2626', 'popular hot new top'),
  core('explore', 'Explore community', 'Posts and ideas from the community', '/explore', 'Pages', 'Users', '#0d9488', 'community feed posts social'),
  core('workflows', 'AI Workflows', 'Step-by-step AI workflows', '/ai-workflows', 'Pages', 'Zap', '#9333ea', 'automation process'),
  core('n8n', 'n8n Templates', 'Automation templates for n8n', '/n8n-templates', 'Pages', 'Zap', '#e11d48', 'automation workflow n8n'),
  core('videos', 'AI Videos', 'Video guides to AI tools', '/ai-videos', 'Pages', 'Play', '#b91c1c', 'youtube tutorials learn'),
  core('tools', 'All daily tools', `Browse all ${DAILY_TOOLS.length} free tools`, '/tools', 'Pages', 'Wrench', ORANGE, 'calculators utilities converters free'),
  core('pricing', 'Pricing', 'Plans, limits and upgrades', '/pricing', 'Account', 'Receipt', '#059669', 'upgrade pro premium buy plan'),
  core('account', 'My account', 'Usage, streak and invite link', '/account', 'Account', 'Users', '#4f46e5', 'profile referral credits streak settings'),
  core('about', 'About TomatoAI', 'Who we are and what we build', '/about', 'Pages', 'Info', '#64748b', 'team company contact'),
]

const ACTIONS: LauncherItem[] = [
  { ...core('act-theme', 'Switch light / dark mode', 'Change the colour theme', '', 'Actions', 'Moon', '#334155', 'theme dark light mode night appearance'), action: 'theme' },
  { ...core('act-link', 'Copy this page’s link', 'Copy the current address', '', 'Actions', 'Link', '#334155', 'copy url share link address'), action: 'copy-link' },
]

const KIND_BADGE: Record<string, string> = { ai: 'AI', local: 'On device', online: 'Online' }

export const LAUNCHER_ITEMS: LauncherItem[] = [
  ...DAILY_TOOLS.map((t): LauncherItem => ({
    id: t.slug, label: t.name, hint: t.tagline, description: t.description, href: `/tools/${t.slug}`, group: 'Daily tools',
    icon: t.icon, color: t.color, keywords: `${t.slug.replace(/-/g, ' ')} ${t.keywords.join(' ')}`, category: t.category,
    badges: [KIND_BADGE[t.kind], ...(NEW_SLUGS.has(t.slug) ? ['New'] : [])].filter(Boolean), ai: t.kind === 'ai',
  })),
  ...CORE,
  ...ACTIONS,
]

const BY_ID = new Map(LAUNCHER_ITEMS.map((i) => [i.id, i]))
export const getLauncherItem = (id: string) => BY_ID.get(id)

/** Shown before anything is typed. */
export const POPULAR: LauncherItem[] = [
  ...['chat', 'directory'].map((id) => BY_ID.get(id)!),
  ...FEATURED_SLUGS.map((s) => BY_ID.get(s)).filter((i): i is LauncherItem => Boolean(i)),
  ...['tools', 'pricing'].map((id) => BY_ID.get(id)!),
]
export const QUICK_ACTIONS = ACTIONS

export const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')

// Searchable text is normalised once, not on every keystroke.
const PREPARED = LAUNCHER_ITEMS.map((item) => ({
  item,
  label: norm(item.label),
  words: norm(item.label).split(/[^a-z0-9₹]+/).filter(Boolean),
  keywords: norm(item.keywords),
  category: norm(item.category ?? item.group),
  hint: norm(item.hint),
}))

/** Letters of `q` appear in order in `s` (e.g. "pdfcmp" → "pdf compressor"). */
function subsequence(q: string, s: string): boolean {
  let i = 0
  for (const c of s) if (c === q[i] && ++i === q.length) return true
  return false
}

function startsWord(hay: string, t: string): boolean {
  for (let i = hay.indexOf(t); i !== -1; i = hay.indexOf(t, i + 1)) if (i === 0 || !/[a-z0-9]/.test(hay[i - 1])) return true
  return false
}

function tokenScore(p: (typeof PREPARED)[number], t: string): number {
  if (p.label.startsWith(t)) return 100
  if (p.words.some((w) => w.startsWith(t))) return 80
  if (t.length >= 3 && p.label.includes(t)) return 60
  // Initials: "qr" → "QR Code Reader", "emi" → "EMI Calculator", "ppt" → "Passport Photo Tool".
  if (t.length >= 2 && t.length <= 5 && p.words.map((w) => w[0]).join('').startsWith(t)) return 55
  // Short words must start a word ("emi" must not match "premium").
  const has = t.length <= 3 ? (hay: string) => startsWord(hay, t) : (hay: string) => hay.includes(t)
  if (has(p.keywords)) return 40
  if (has(p.category)) return 30
  if (has(p.hint)) return 20
  // Fuzzy only for short tokens that start a word, so long random strings never match by accident.
  if (t.length >= 4 && t.length <= 8 && p.words.some((w) => w[0] === t[0]) && subsequence(t, p.label)) return 10
  return 0
}

export type Scope = 'all' | 'tools' | 'ai' | 'pages'

export function inScope(item: LauncherItem, scope: Scope): boolean {
  if (scope === 'all') return true
  if (scope === 'tools') return item.group === 'Daily tools'
  if (scope === 'ai') return Boolean(item.ai)
  return item.group === 'Pages' || item.group === 'Account' || item.group === 'TomatoAI' || item.group === 'Actions'
}

/** Everything in a scope, in catalogue order (for browsing with an empty search box). */
export function browseScope(scope: Scope, limit = 12): LauncherItem[] {
  return LAUNCHER_ITEMS.filter((i) => !i.action && inScope(i, scope)).slice(0, limit)
}

/**
 * Ranked search. `all` mode needs every word to match (typing narrows results);
 * `any` mode ranks by how many words match (used for the words of a broken URL).
 */
export function searchLauncher(query: string, { limit = 30, scope = 'all' as Scope, mode = 'all' as 'all' | 'any' } = {}): LauncherItem[] {
  const q = norm(query.trim())
  if (!q) return []
  const tokens = q.split(/\s+/).filter(Boolean).slice(0, 8)
  const out: Array<{ item: LauncherItem; s: number }> = []
  for (const p of PREPARED) {
    if (!inScope(p.item, scope)) continue
    let total = 0, hits = 0
    for (const t of tokens) {
      const s = tokenScore(p, t)
      if (s) { total += s; hits++ } else if (mode === 'all') { total = 0; break }
    }
    if (!total) continue
    if (tokens.length > 1 && p.label.startsWith(q)) total += 60
    if (p.label === q) total += 100
    if (p.item.group === 'Actions') total -= 15
    out.push({ item: p.item, s: total + hits * 50 })
  }
  return out.sort((a, b) => b.s - a.s || a.item.label.length - b.item.label.length).slice(0, limit).map((x) => x.item)
}

/** Parts of `text` that match the query's words, for <mark> highlighting. */
export function highlightParts(text: string, query: string): Array<{ text: string; hit: boolean }> {
  const tokens = norm(query.trim()).split(/\s+/).filter((t) => t.length > 0)
  if (!tokens.length) return [{ text, hit: false }]
  const lower = norm(text)
  const marks = new Array<boolean>(text.length).fill(false)
  for (const t of tokens) {
    let from = 0, at: number
    while ((at = lower.indexOf(t, from)) !== -1) { for (let k = at; k < at + t.length && k < marks.length; k++) marks[k] = true; from = at + t.length }
  }
  const parts: Array<{ text: string; hit: boolean }> = []
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1]
    if (last && last.hit === marks[i]) last.text += text[i]
    else parts.push({ text: text[i], hit: marks[i] })
  }
  return parts
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 6) return 99
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}

const STOP = new Set(['tools', 'tool', 'www', 'html', 'php', 'index', 'page', 'en', 'in', 'the', 'and', 'for', 'of', 'a'])

/** Best guesses for a broken path: a near-identical slug first (typos), then pages sharing its words. */
export function suggestForPath(pathname: string, limit = 6): LauncherItem[] {
  let path = pathname
  try { path = decodeURIComponent(pathname) } catch { /* keep raw */ }
  const segments = norm(path).split('/').filter(Boolean)
  const last = segments[segments.length - 1] ?? ''
  const picks: LauncherItem[] = []
  if (last.length >= 3) {
    let best: { item: LauncherItem; d: number } | null = null
    for (const item of LAUNCHER_ITEMS) {
      if (item.action) continue
      const target = item.href.split('/').filter(Boolean).pop() ?? item.id
      const d = editDistance(last, target)
      if (d / Math.max(last.length, target.length) <= 0.34 && (!best || d < best.d)) best = { item, d }
    }
    if (best) picks.push(best.item)
  }
  const words = segments.join(' ').split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).join(' ')
  for (const item of searchLauncher(words, { mode: 'any', limit: limit * 2 })) {
    if (!item.action && !picks.includes(item)) picks.push(item)
  }
  return picks.slice(0, limit)
}
