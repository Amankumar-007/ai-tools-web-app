/** Data-format converters for the Converters category. CSV and YAML are pure; XML and HTML use the browser's DOMParser. */

// ───────────────────────── CSV

export function detectDelimiter(text: string): string {
  const sample = text.split(/\r?\n/).slice(0, 5).join('\n')
  const scores = [',', ';', '\t', '|'].map((d) => ({ d, n: sample.split(d).length }))
  scores.sort((a, b) => b.n - a.n)
  return scores[0].n > 1 ? scores[0].d : ','
}

/** RFC 4180 CSV parser: quoted fields, escaped quotes, newlines inside quotes. */
export function parseCsv(text: string, delimiter = detectDelimiter(text)): string[][] {
  const rows: string[][] = []
  let row: string[] = [], field = '', quoted = false
  const t = text.replace(/^﻿/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (quoted) {
      if (c === '"') { if (t[i + 1] === '"') { field += '"'; i++ } else quoted = false }
      else field += c
    } else if (c === '"' && field === '') quoted = true
    else if (c === delimiter) { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(field); rows.push(row); row = []; field = '' }
    else field += c
  }
  if (quoted) throw new Error('A quoted field is never closed. Check for a stray " character.')
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''))
}

function typed(v: string): unknown {
  if (v === '') return ''
  if (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v)) return Number(v)
  if (/^(true|false)$/i.test(v)) return v.toLowerCase() === 'true'
  if (/^null$/i.test(v)) return null
  return v
}

function setPath(obj: Record<string, unknown>, path: string, value: unknown) {
  const keys = path.split('.')
  let cur: Record<string, unknown> = obj
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value
    else { if (typeof cur[k] !== 'object' || cur[k] === null) cur[k] = {}; cur = cur[k] as Record<string, unknown> }
  })
}

export function csvToJson(text: string, o: { header: boolean; types: boolean; nest: boolean; delimiter?: string }): unknown[] {
  const rows = parseCsv(text, o.delimiter || undefined)
  if (!rows.length) return []
  if (!o.header) return rows.map((r) => r.map((v) => (o.types ? typed(v) : v)))
  const head = rows[0].map((h, i) => h.trim() || `column${i + 1}`)
  return rows.slice(1).map((r) => {
    const obj: Record<string, unknown> = {}
    head.forEach((h, i) => { const v = r[i] ?? ''; const val = o.types ? typed(v) : v; if (o.nest && h.includes('.')) setPath(obj, h, val); else obj[h] = val })
    return obj
  })
}

function flatten(value: unknown, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const [k, v] of Object.entries(value)) flatten(v, prefix ? `${prefix}.${k}` : k, out)
  } else if (Array.isArray(value) && value.some((x) => x && typeof x === 'object')) out[prefix] = JSON.stringify(value)
  else if (Array.isArray(value)) out[prefix] = value.join('; ')
  else out[prefix] = value
  return out
}

const csvCell = (v: unknown, d: string) => {
  const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)
  return /["\n\r]/.test(s) || s.includes(d) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function jsonToCsv(json: unknown, delimiter = ','): string {
  let rows: unknown[] = Array.isArray(json) ? json : json && typeof json === 'object' ? (Object.values(json).find(Array.isArray) as unknown[] | undefined) ?? [json] : [json]
  if (!rows.length) return ''
  if (rows.every(Array.isArray)) return (rows as unknown[][]).map((r) => r.map((c) => csvCell(c, delimiter)).join(delimiter)).join('\n')
  rows = rows.map((r) => (r && typeof r === 'object' ? flatten(r) : { value: r }))
  const head: string[] = []
  for (const r of rows as Record<string, unknown>[]) for (const k of Object.keys(r)) if (!head.includes(k)) head.push(k)
  return [head.map((h) => csvCell(h, delimiter)).join(delimiter), ...(rows as Record<string, unknown>[]).map((r) => head.map((h) => csvCell(r[h], delimiter)).join(delimiter))].join('\n')
}

// ───────────────────────── YAML (a careful subset: what config files and API examples actually use)

const needsQuote = (s: string) => s === '' || /^[\s]|[\s]$|^[-?:,[\]{}#&*!|>'"%@`]|: | #|^(true|false|yes|no|on|off|null|~)$/i.test(s) || /^[-+]?(\d|\.\d)/.test(s) || /\n/.test(s)

function yamlScalar(v: unknown): string {
  if (v === null || v === undefined) return 'null'
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  const s = String(v)
  return needsQuote(s) ? JSON.stringify(s) : s
}

export function toYaml(value: unknown, indent = 0): string {
  const pad = ' '.repeat(indent)
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    return value.map((item) => {
      if (item && typeof item === 'object' && !(Array.isArray(item) && !item.length) && Object.keys(item).length) {
        const inner = toYaml(item, indent + 2)
        return `${pad}- ${inner.trimStart()}`
      }
      return `${pad}- ${item && typeof item === 'object' ? (Array.isArray(item) ? '[]' : '{}') : yamlScalar(item)}`
    }).join('\n')
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
    if (!entries.length) return '{}'
    return entries.map(([k, v]) => {
      const key = needsQuote(k) ? JSON.stringify(k) : k
      if (v && typeof v === 'object' && Object.keys(v).length) return `${pad}${key}:\n${toYaml(v, Array.isArray(v) ? indent : indent + 2)}`
      if (typeof v === 'string' && v.includes('\n')) return `${pad}${key}: |\n${v.replace(/\n$/, '').split('\n').map((l) => `${pad}  ${l}`).join('\n')}`
      return `${pad}${key}: ${v && typeof v === 'object' ? (Array.isArray(v) ? '[]' : '{}') : yamlScalar(v)}`
    }).join('\n')
  }
  return yamlScalar(value)
}

function parseScalar(raw: string, line: number): unknown {
  const s = raw.trim()
  if (s === '' || s === '~' || /^null$/i.test(s)) return null
  if (/^(true|yes|on)$/i.test(s)) return true
  if (/^(false|no|off)$/i.test(s)) return false
  if (/^[-+]?(\d[\d_]*)(\.\d+)?([eE][-+]?\d+)?$/.test(s)) return Number(s.replace(/_/g, ''))
  if (/^0x[0-9a-f]+$/i.test(s)) return parseInt(s, 16)
  if (s.startsWith('"')) { try { return JSON.parse(s) } catch { throw new Error(`Line ${line}: unclosed or invalid "double-quoted" string.`) } }
  if (s.startsWith("'")) { if (!s.endsWith("'") || s.length < 2) throw new Error(`Line ${line}: unclosed 'single-quoted' string.`); return s.slice(1, -1).replace(/''/g, "'") }
  if (s.startsWith('[') || s.startsWith('{')) return parseFlow(s, line)
  if (/^[&*!]/.test(s)) throw new Error(`Line ${line}: anchors, aliases and tags (&, *, !) are not supported.`)
  return s
}

function splitFlow(body: string): string[] {
  const out: string[] = []; let depth = 0, q = '', cur = ''
  for (const c of body) {
    if (q) { cur += c; if (c === q) q = ''; continue }
    if (c === '"' || c === "'") { q = c; cur += c; continue }
    if (c === '[' || c === '{') depth++
    if (c === ']' || c === '}') depth--
    if (c === ',' && depth === 0) { out.push(cur); cur = '' } else cur += c
  }
  if (cur.trim()) out.push(cur)
  return out
}

function parseFlow(s: string, line: number): unknown {
  if (s.startsWith('[')) { if (!s.endsWith(']')) throw new Error(`Line ${line}: a [list] is not closed.`); return splitFlow(s.slice(1, -1)).map((x) => parseScalar(x, line)) }
  if (!s.endsWith('}')) throw new Error(`Line ${line}: a {map} is not closed.`)
  const obj: Record<string, unknown> = {}
  for (const part of splitFlow(s.slice(1, -1))) { const i = part.indexOf(':'); if (i < 0) throw new Error(`Line ${line}: expected key: value inside { }.`); obj[String(parseScalar(part.slice(0, i), line))] = parseScalar(part.slice(i + 1), line) }
  return obj
}

const stripComment = (l: string) => { let q = ''; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === q) q = '' } else if (c === '"' || c === "'") q = c; else if (c === '#' && (i === 0 || /\s/.test(l[i - 1]))) return l.slice(0, i) } return l }
const keyMatch = (s: string) => s.match(/^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^:#\s][^:]*?)\s*:(?:\s+|$)(.*)$/)

/** Parses block YAML (maps, lists, nested, | and > blocks, flow [ ] { }, comments, --- documents). */
export function fromYaml(text: string): unknown {
  const docs = text.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').split(/^---\s*$/m).map((d) => d.replace(/^\.\.\.\s*$/m, ''))
  const parsed = docs.filter((d) => d.trim()).map(parseDoc)
  return parsed.length === 1 ? parsed[0] : parsed
}

function parseDoc(doc: string): unknown {
  const lines = doc.split('\n').map((raw, i) => ({ raw, n: i + 1 }))
  let pos = 0
  const indentOf = (s: string) => s.match(/^ */)![0].length
  const skip = () => { while (pos < lines.length && !stripComment(lines[pos].raw).trim()) pos++ }

  function block(minIndent: number, style: string, parentIndent: number): string {
    const body: string[] = []
    let ind = -1
    while (pos < lines.length) {
      const { raw } = lines[pos]
      if (raw.trim() && indentOf(raw) <= parentIndent) break
      if (raw.trim() && ind < 0) ind = indentOf(raw)
      body.push(raw.trim() ? raw.slice(Math.max(ind, minIndent)) : '')
      pos++
    }
    while (body.length && !body[body.length - 1]) body.pop()
    const keepEnd = style.includes('+'), noEnd = style.includes('-')
    const joined = style.startsWith('>') ? body.join('\n').replace(/([^\n])\n(?=[^\n ])/g, '$1 ') : body.join('\n')
    return joined + (noEnd ? '' : keepEnd ? '\n' : '\n')
  }

  function value(rest: string, indent: number, n: number): unknown {
    const r = stripComment(rest).trim()
    if (/^[|>][+-]?$/.test(r)) { pos++; return block(indent + 1, r, indent) }
    if (r) { pos++; return parseScalar(r, n) }
    pos++
    skip()
    if (pos >= lines.length) return null
    const next = lines[pos]
    const ni = indentOf(next.raw)
    if (ni > indent || (ni === indent && next.raw.trim().startsWith('- '))) return node(ni)
    return null
  }

  function node(indent: number): unknown {
    skip()
    if (pos >= lines.length) return null
    const first = stripComment(lines[pos].raw)
    const isList = first.trim() === '-' || first.trim().startsWith('- ')
    if (isList) {
      const arr: unknown[] = []
      while (pos < lines.length) {
        skip(); if (pos >= lines.length) break
        const { raw, n } = lines[pos]
        const ind = indentOf(raw)
        const t = stripComment(raw).trim()
        if (ind !== indent || !(t === '-' || t.startsWith('- '))) { if (ind > indent) throw new Error(`Line ${n}: unexpected indentation.`); break }
        const rest = t === '-' ? '' : t.slice(2)
        const km = keyMatch(rest.trim())
        if (km && !rest.trim().startsWith('[') && !rest.trim().startsWith('{') && !rest.trim().startsWith('"') ) {
          // "- key: value" starts a map whose keys sit two spaces deeper.
          lines[pos] = { raw: ' '.repeat(ind + 2) + rest.trimStart(), n }
          arr.push(node(ind + 2))
        } else arr.push(value(rest, ind, n))
      }
      return arr
    }
    const obj: Record<string, unknown> = {}
    while (pos < lines.length) {
      skip(); if (pos >= lines.length) break
      const { raw, n } = lines[pos]
      const ind = indentOf(raw)
      if (ind < indent) break
      if (ind > indent) throw new Error(`Line ${n}: unexpected indentation.`)
      const t = stripComment(raw).trim()
      if (t.startsWith('- ')) break
      const km = keyMatch(t)
      if (!km) {
        if (Object.keys(obj).length === 0) { pos++; return parseScalar(t, n) }
        throw new Error(`Line ${n}: expected "key: value".`)
      }
      const key = String(parseScalar(km[1], n))
      if (key === '<<') throw new Error(`Line ${n}: merge keys (<<) are not supported.`)
      obj[key] = value(km[2], ind, n)
    }
    return obj
  }

  skip()
  if (pos >= lines.length) return null
  const out = node(indentOf(lines[pos].raw))
  skip()
  if (pos < lines.length) throw new Error(`Line ${lines[pos].n}: could not read this line. Check its indentation.`)
  return out
}

// ───────────────────────── XML ⇄ JSON (browser)

function elementToJson(el: Element, attrPrefix: string): unknown {
  const obj: Record<string, unknown> = {}
  for (const a of Array.from(el.attributes)) obj[`${attrPrefix}${a.name}`] = a.value
  const kids = Array.from(el.children)
  const text = Array.from(el.childNodes).filter((n) => n.nodeType === 3 || n.nodeType === 4).map((n) => n.textContent ?? '').join('').trim()
  for (const k of kids) {
    const v = elementToJson(k, attrPrefix)
    if (k.tagName in obj) { const cur = obj[k.tagName]; obj[k.tagName] = Array.isArray(cur) ? [...cur, v] : [cur, v] } else obj[k.tagName] = v
  }
  if (!kids.length && !el.attributes.length) return typed(text)
  if (text) obj['#text'] = typed(text)
  return obj
}

export function xmlToJson(xml: string, attrPrefix = '@'): unknown {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  const err = doc.querySelector('parsererror')
  if (err) throw new Error(`Invalid XML: ${(err.textContent ?? '').split('\n').find((l) => /line|error/i.test(l))?.trim() ?? 'check the tags.'}`)
  const root = doc.documentElement
  return { [root.tagName]: elementToJson(root, attrPrefix) }
}

const xmlEsc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const safeTag = (k: string) => (/^[A-Za-z_][\w.-]*$/.test(k) ? k : `_${k.replace(/[^\w.-]/g, '_')}`)

export function jsonToXml(value: unknown, rootName = 'root', attrPrefix = '@'): string {
  const walk = (name: string, v: unknown, ind: string): string => {
    const tag = safeTag(name)
    if (Array.isArray(v)) return v.map((x) => walk(name, x, ind)).join('\n')
    if (v && typeof v === 'object') {
      const entries = Object.entries(v)
      const attrs = entries.filter(([k]) => k.startsWith(attrPrefix)).map(([k, x]) => ` ${safeTag(k.slice(attrPrefix.length))}="${xmlEsc(String(x))}"`).join('')
      const text = (v as Record<string, unknown>)['#text']
      const kids = entries.filter(([k]) => !k.startsWith(attrPrefix) && k !== '#text')
      if (!kids.length) return `${ind}<${tag}${attrs}>${text === undefined ? '' : xmlEsc(String(text))}</${tag}>`
      return `${ind}<${tag}${attrs}>\n${kids.map(([k, x]) => walk(k, x, `${ind}  `)).join('\n')}\n${ind}</${tag}>`
    }
    return `${ind}<${tag}>${v === null || v === undefined ? '' : xmlEsc(String(v))}</${tag}>`
  }
  const obj = value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 1 ? value as Record<string, unknown> : { [rootName]: value }
  const [k, v] = Object.entries(obj)[0]
  return `<?xml version="1.0" encoding="UTF-8"?>\n${walk(k, Array.isArray(v) ? { item: v } : v, '')}`
}

// ───────────────────────── HTML → Markdown (browser)

export function htmlToMarkdown(html: string, o: { headings: 'atx' | 'setext'; bullet: '-' | '*'; links: 'inline' | 'reference' }): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script,style,noscript,template,iframe,svg').forEach((n) => n.remove())
  const refs: string[] = []
  const esc = (t: string) => t.replace(/([\\`*_[\]])/g, '\\$1')

  const inline = (n: Node): string => {
    if (n.nodeType === 3) return esc((n.textContent ?? '').replace(/\s+/g, ' '))
    if (n.nodeType !== 1) return ''
    const el = n as HTMLElement
    const inner = () => Array.from(el.childNodes).map(inline).join('')
    switch (el.tagName) {
      case 'STRONG': case 'B': { const t = inner().trim(); return t ? `**${t}**` : '' }
      case 'EM': case 'I': { const t = inner().trim(); return t ? `*${t}*` : '' }
      case 'DEL': case 'S': case 'STRIKE': return `~~${inner()}~~`
      case 'CODE': return `\`${el.textContent ?? ''}\``
      case 'BR': return '  \n'
      case 'IMG': return `![${el.getAttribute('alt') ?? ''}](${el.getAttribute('src') ?? ''}${el.getAttribute('title') ? ` "${el.getAttribute('title')}"` : ''})`
      case 'A': {
        const href = el.getAttribute('href') ?? ''
        const t = inner().trim() || href
        if (!href) return t
        if (o.links === 'reference') { refs.push(href); return `[${t}][${refs.length}]` }
        return `[${t}](${href})`
      }
      default: return blockOf(el) ? `\n\n${block(el, 0).trim()}\n\n` : inner()
    }
  }

  const blockOf = (el: Element) => /^(P|DIV|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE|TABLE|HR|SECTION|ARTICLE|HEADER|FOOTER|MAIN|ASIDE|NAV|FIGURE|DL)$/.test(el.tagName)

  const block = (el: Element, depth: number): string => {
    const kids = () => Array.from(el.childNodes).map((c) => (c.nodeType === 1 && blockOf(c as Element) ? `\n\n${block(c as Element, depth)}\n\n` : inline(c))).join('')
    const tag = el.tagName
    if (/^H[1-6]$/.test(tag)) {
      const lvl = Number(tag[1]); const t = Array.from(el.childNodes).map(inline).join('').trim()
      if (o.headings === 'setext' && lvl <= 2) return `${t}\n${(lvl === 1 ? '=' : '-').repeat(Math.max(3, t.length))}`
      return `${'#'.repeat(lvl)} ${t}`
    }
    if (tag === 'UL' || tag === 'OL') {
      let i = Number(el.getAttribute('start') ?? 1)
      return Array.from(el.children).filter((c) => c.tagName === 'LI').map((li) => {
        const marker = tag === 'OL' ? `${i++}.` : o.bullet
        const nested = Array.from(li.children).filter((c) => c.tagName === 'UL' || c.tagName === 'OL')
        nested.forEach((x) => x.remove())
        const text = block(li, depth + 1).trim().replace(/\n+/g, ' ')
        const sub = nested.map((x) => block(x, depth + 1).split('\n').map((l) => `   ${l}`).join('\n')).join('\n')
        return `${marker} ${text}${sub ? `\n${sub}` : ''}`
      }).join('\n')
    }
    if (tag === 'BLOCKQUOTE') return kids().trim().split('\n').map((l) => `> ${l}`).join('\n')
    if (tag === 'PRE') { const code = el.querySelector('code'); const lang = (code?.className.match(/language-(\w+)/) ?? [])[1] ?? ''; return `\`\`\`${lang}\n${(el.textContent ?? '').replace(/\n$/, '')}\n\`\`\`` }
    if (tag === 'HR') return '---'
    if (tag === 'TABLE') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) => Array.from(tr.children).map((c) => Array.from(c.childNodes).map(inline).join('').trim().replace(/\|/g, '\\|')))
      if (!rows.length) return ''
      const w = Math.max(...rows.map((r) => r.length))
      const line = (r: string[]) => `| ${Array.from({ length: w }, (_, i) => r[i] ?? '').join(' | ')} |`
      return [line(rows[0]), `| ${Array(w).fill('---').join(' | ')} |`, ...rows.slice(1).map(line)].join('\n')
    }
    return kids()
  }

  let md = block(doc.body, 0).replace(/[ \t]+\n/g, (m) => (m.startsWith('  ') ? '  \n' : '\n')).replace(/\n{3,}/g, '\n\n').trim()
  if (refs.length) md += `\n\n${refs.map((r, i) => `[${i + 1}]: ${r}`).join('\n')}`
  return md
}
