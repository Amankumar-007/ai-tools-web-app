/** Developer helpers: SQL formatting, CSS/HTML minifying, cron, JWT, MD5, chmod. Pure functions, no network. */

// ───────────────────────── SQL formatter

const SQL_MAJOR = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION', 'EXCEPT', 'INTERSECT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'RETURNING', 'WITH', 'ON CONFLICT', 'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE', 'WINDOW']
const SQL_JOIN = ['LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'FULL JOIN', 'CROSS JOIN', 'JOIN']
const SQL_WORDS = 'ADD ALL ALTER AND ANY AS ASC BETWEEN BY CASE CAST CHECK COALESCE COLUMN CONSTRAINT COUNT CREATE CROSS CURRENT_DATE CURRENT_TIMESTAMP DATABASE DEFAULT DELETE DESC DISTINCT DROP ELSE END EXCEPT EXISTS FALSE FETCH FOREIGN FROM FULL GROUP HAVING IF ILIKE IN INDEX INNER INSERT INTERSECT INTO IS JOIN KEY LEFT LIKE LIMIT MAX MIN NOT NULL NULLIF OFFSET ON OR ORDER OUTER OVER PARTITION PRIMARY REFERENCES RETURNING RIGHT ROW ROWS SELECT SET SUM AVG TABLE THEN TOP TRUE TRUNCATE UNION UNIQUE UPDATE USING VALUES VIEW WHEN WHERE WITH'.split(' ')

type Tok = { t: 'str' | 'cmt' | 'word' | 'num' | 'op' | 'ws' | 'open' | 'close' | 'comma' | 'semi'; v: string }

function sqlTokens(sql: string): Tok[] {
  const out: Tok[] = []
  const re = /('(?:[^']|'')*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\])|(--[^\n]*|\/\*[\s\S]*?\*\/)|(\s+)|([A-Za-z_@#$][\w$#@.]*)|(\d+(?:\.\d+)?)|(\()|(\))|(,)|(;)|(<>|!=|<=|>=|::|\|\||[-+*/%=<>.~^&|:!?])/g
  let m: RegExpExecArray | null
  while ((m = re.exec(sql))) {
    if (m[1]) out.push({ t: 'str', v: m[1] }); else if (m[2]) out.push({ t: 'cmt', v: m[2] }); else if (m[3]) out.push({ t: 'ws', v: m[3] })
    else if (m[4]) out.push({ t: 'word', v: m[4] }); else if (m[5]) out.push({ t: 'num', v: m[5] }); else if (m[6]) out.push({ t: 'open', v: '(' }); else if (m[7]) out.push({ t: 'close', v: ')' })
    else if (m[8]) out.push({ t: 'comma', v: ',' }); else if (m[9]) out.push({ t: 'semi', v: ';' }); else out.push({ t: 'op', v: m[10] })
  }
  return out
}

export function formatSql(sql: string, o: { indent: number; upper: boolean; commaFirst?: boolean }): string {
  const toks = sqlTokens(sql).filter((t) => t.t !== 'ws')
  const pad = (n: number) => ' '.repeat(Math.max(0, n) * o.indent)
  let out = '', depth = 0, line = ''
  const parenStack: boolean[] = []
  const flush = () => { if (line.trim()) out += line.replace(/\s+$/, '') + '\n'; line = '' }
  const startLine = (d: number) => { flush(); line = pad(d) }
  const kw = (w: string) => (o.upper ? w.toUpperCase() : w.toLowerCase())
  // Inside plain brackets such as IN (1, 2) or COUNT(a, b), commas and AND/OR stay on the same line.
  const inline = () => parenStack.length > 0 && !parenStack[parenStack.length - 1]
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i]
    if (tk.t === 'word') {
      const up = tk.v.toUpperCase()
      const two = `${up} ${toks[i + 1]?.v.toUpperCase() ?? ''}`, three = `${two} ${toks[i + 2]?.v.toUpperCase() ?? ''}`
      const join = SQL_JOIN.find((j) => j === three || j === two || j === up)
      const major = SQL_MAJOR.find((j) => j === three || j === two || j === up)
      const phrase = join ?? major
      if (phrase) {
        const n = phrase.split(' ').length; i += n - 1
        startLine(depth); line += kw(phrase)
        if (!join && ['SELECT', 'SET', 'VALUES', 'GROUP BY', 'ORDER BY', 'WHERE', 'HAVING', 'FROM'].includes(phrase)) { startLine(depth + 1) } else line += ' '
        continue
      }
      if ((up === 'AND' || up === 'OR') && inline()) { line += kw(up) + ' '; continue }
      if (up === 'AND' || up === 'OR') { startLine(depth + 1); line += kw(up) + ' '; continue }
      if (up === 'ON') { line += kw(up) + ' '; continue }
      line += (SQL_WORDS.includes(up) ? kw(up) : tk.v) + ' '
    } else if (tk.t === 'comma') {
      line = line.replace(/\s+$/, '')
      if (inline()) { line += ', '; continue }
      if (o.commaFirst) { startLine(depth + 1); line += ', ' } else { line += ','; startLine(depth + 1) }
    } else if (tk.t === 'open') {
      const sub = toks[i + 1]?.t === 'word' && /^(SELECT|WITH)$/i.test(toks[i + 1].v)
      parenStack.push(sub)
      line = line.replace(/\s+$/, (m) => (/\w$/.test(line.trimEnd()) && !/\b(IN|AS|ON|AND|OR|NOT|EXISTS|VALUES)$/i.test(line.trimEnd()) ? '' : m.length ? ' ' : ''))
      line += '('
      if (sub) { depth += 2 }
    } else if (tk.t === 'close') {
      const sub = parenStack.pop()
      if (sub) { depth -= 2; startLine(depth + 1); line += ') ' } else { line = line.replace(/\s+$/, '') + ') ' }
    } else if (tk.t === 'semi') { line = line.replace(/\s+$/, '') + ';'; flush(); out += '\n'; depth = 0 }
    else if (tk.t === 'cmt') { if (tk.v.startsWith('--')) { line += tk.v; startLine(depth + 1) } else line += tk.v + ' ' }
    else if (tk.t === 'op' && tk.v === '.') { line = line.replace(/\s+$/, '') + '.' }
    else if (tk.t === 'op' && tk.v === '::') { line = line.replace(/\s+$/, '') + '::' }
    else { line += tk.v + (line.endsWith('.') ? '' : ' ') ; if (line.endsWith('. ')) line = line.slice(0, -1) }
  }
  flush()
  return out.replace(/\(\s+\)/g, '()').replace(/\.\s+/g, '.').replace(/\n{3,}/g, '\n\n').trim()
}

export function minifySql(sql: string): string {
  return sqlTokens(sql).filter((t) => t.t !== 'cmt').map((t) => (t.t === 'ws' ? ' ' : t.v)).join('').replace(/\s+/g, ' ').replace(/\s*([(),;=<>+*/-])\s*/g, '$1').replace(/\b(AND|OR|ON|IN|AS)\(/gi, '$1 (').trim()
}

// ───────────────────────── CSS minify / beautify

function cssChunks(css: string): Array<{ str: boolean; v: string }> {
  const out: Array<{ str: boolean; v: string }> = []
  const re = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\(\s*(?:"[^"]*"|'[^']*'|[^)]*)\s*\))/g
  let last = 0, m: RegExpExecArray | null
  while ((m = re.exec(css))) { if (m.index > last) out.push({ str: false, v: css.slice(last, m.index) }); out.push({ str: true, v: m[0] }); last = re.lastIndex }
  if (last < css.length) out.push({ str: false, v: css.slice(last) })
  return out
}

export function minifyCss(css: string, keepLicense = true): string {
  const noComments = css.replace(/\/\*([\s\S]*?)\*\//g, (m, body: string) => (keepLicense && body.startsWith('!') ? m : ''))
  return cssChunks(noComments).map((c) => (c.str ? c.v : c.v
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~+])\s*/g, '$1')
    .replace(/;}/g, '}')
    .replace(/(^|[^\w-])0(?:px|em|rem|%|pt|vh|vw)(?=[;} ,)])/g, '$10')
    .replace(/(:|\s)0+\.(\d)/g, '$1.$2')
    .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3\b/gi, '#$1$2$3')
    .replace(/:\s*/g, ':')
  )).join('').replace(/([^:]):(hover|focus|active|before|after|not|nth-child|root|first-child|last-child)/g, '$1:$2').replace(/\)\s*\{/g, '){').trim()
}

export function beautifyCss(css: string, indent = 2): string {
  const min = minifyCss(css, true)
  let out = '', depth = 0
  const pad = () => ' '.repeat(depth * indent)
  for (const c of cssChunks(min)) {
    if (c.str) { out += c.v; continue }
    for (const ch of c.v) {
      if (ch === '{') { out = out.trimEnd() + ' {\n'; depth++; out += pad() }
      else if (ch === '}') { depth = Math.max(0, depth - 1); out = out.trimEnd() + (out.trimEnd().endsWith('{') ? '' : ';') + '\n' + pad() + '}\n' + pad() }
      else if (ch === ';') { out += ';\n' + pad() }
      else if (ch === ':' && depth > 0 && !/[\w-]+\([^)]*$/.test(out.slice(out.lastIndexOf('\n')))) out += ': '
      else if (ch === ',' && depth === 0) out += ',\n' + pad()
      else out += ch
    }
  }
  return out.replace(/;\s*;/g, ';').replace(/\{\s*;/g, '{').replace(/\n\s*\n/g, '\n').replace(/:\s+(hover|focus|active|before|after|not|nth-child|root|first-child|last-child)/g, ':$1').trim()
}

// ───────────────────────── HTML minify

export function minifyHtml(html: string, o: { comments: boolean; inlineCss: boolean; attrQuotes: boolean }): string {
  const keep: string[] = []
  const hold = (s: string) => { keep.push(s); return `\u0000${keep.length - 1}\u0000` }
  let h = html.replace(/<(pre|textarea|script)\b[\s\S]*?<\/\1>/gi, (m) => (m.toLowerCase().startsWith('<script') ? hold(m.replace(/^\s+|\s+$/gm, '')) : hold(m)))
  h = h.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_, a: string, css: string) => hold(`<style${a}>${o.inlineCss ? minifyCss(css) : css}</style>`))
  if (o.comments) h = h.replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
  h = h.replace(/\s+/g, ' ').replace(/>\s+</g, (m) => (/\S/.test(m.slice(1, -1)) ? m : '><')).replace(/\s+(\/?>)/g, '$1').replace(/<\s+/g, '<')
  h = h.replace(/\s+(style)="([^"]*)"/gi, (_, a: string, v: string) => (o.inlineCss ? ` ${a}="${minifyCss(`x{${v}}`).slice(2, -1)}"` : ` ${a}="${v}"`))
  if (o.attrQuotes) h = h.replace(/(\s[\w:-]+)="([A-Za-z0-9_\-.:/]+)"(?=[\s>])/g, (m, n: string, v: string) => (v.includes('/') && m.includes('>') ? m : `${n}=${v}`))
  return h.replace(/\u0000(\d+)\u0000/g, (_, i: string) => keep[Number(i)]).trim()
}

// ───────────────────────── Cron

const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]] as const
const NAMES: Array<Record<string, number>> = [{}, {}, {}, Object.fromEntries(MON.map((m, i) => [m.slice(0, 3).toLowerCase(), i + 1])), Object.fromEntries(DOW.map((d, i) => [d.slice(0, 3).toLowerCase(), i]))]
const MACROS: Record<string, string> = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' }

export function parseCron(expr: string): { ok: true; sets: Array<Set<number>>; raw: string[]; anyDom: boolean; anyDow: boolean } | { ok: false; error: string } {
  const e = MACROS[expr.trim().toLowerCase()] ?? expr.trim()
  const parts = e.split(/\s+/)
  if (parts.length !== 5) return { ok: false, error: 'A cron expression has 5 fields: minute hour day-of-month month day-of-week (for example "30 9 * * 1-5").' }
  const label = ['minute', 'hour', 'day of month', 'month', 'day of week']
  const sets: Array<Set<number>> = []
  for (let i = 0; i < 5; i++) {
    const lo: number = RANGES[i][0], hi: number = RANGES[i][1]
    const s = new Set<number>()
    for (const piece of parts[i].toLowerCase().split(',')) {
      const m = piece.match(/^(\*|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/)
      if (!m) return { ok: false, error: `"${piece}" is not valid in the ${label[i]} field.` }
      const val = (x: string) => { const n = NAMES[i][x] ?? (/^\d+$/.test(x) ? Number(x) : NaN); return n }
      let a = lo, b = hi
      if (m[1] !== '*') { const [x, y] = m[1].split('-'); a = val(x); b = y !== undefined ? val(y) : m[2] ? hi : a }
      const step = m[2] ? Number(m[2]) : 1
      if ([a, b].some((n) => Number.isNaN(n) || n < lo || n > hi) || a > b || step < 1) return { ok: false, error: `"${piece}" is out of range for the ${label[i]} field (${lo}-${hi}).` }
      for (let n = a; n <= b; n += step) s.add(i === 4 && n === 7 ? 0 : n)
    }
    sets.push(s)
  }
  return { ok: true, sets, raw: parts, anyDom: parts[2] === '*', anyDow: parts[4] === '*' }
}

const listWords = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)
const two = (n: number) => String(n).padStart(2, '0')

export function describeCron(expr: string): string {
  const p = parseCron(expr)
  if (!p.ok) return p.error
  const [mi, ho, dm, mo, dw] = p.sets
  const [rmi, rho] = p.raw
  let time: string
  if (rmi === '*' && rho === '*') time = 'Every minute'
  else if (/^\*\/\d+$/.test(rmi) && rho === '*') time = `Every ${rmi.slice(2)} minutes`
  else if (rho === '*' && mi.size === 1) time = `At minute ${[...mi][0]} of every hour`
  else if (/^\*\/\d+$/.test(rho) && mi.size === 1) time = `At minute ${[...mi][0]} past every ${rho.slice(2)} hours`
  else if (mi.size * ho.size <= 6) time = `At ${listWords([...ho].sort((a, b) => a - b).flatMap((h) => [...mi].sort((a, b) => a - b).map((m) => `${two(h)}:${two(m)}`)))}`
  else time = `At minute ${listWords([...mi].map(String))} of hour ${listWords([...ho].map(String))}`
  const bits = [time]
  if (!p.anyDom) bits.push(`on day ${listWords([...dm].sort((a, b) => a - b).map(String))} of the month`)
  if (!p.anyDow) bits.push(`${p.anyDom ? 'on' : 'or on'} ${dw.size === 5 && [1, 2, 3, 4, 5].every((d) => dw.has(d)) ? 'weekdays (Monday to Friday)' : listWords([...dw].sort().map((d) => DOW[d]))}`)
  if (p.raw[3] !== '*') bits.push(`in ${listWords([...mo].sort((a, b) => a - b).map((m) => MON[m - 1]))}`)
  return `${bits.join(', ')}.`
}

/** The next `count` run times after `from` (local time). Standard cron: if both day fields are set, either may match. */
export function nextRuns(expr: string, count: number, from = new Date()): Date[] {
  const p = parseCron(expr)
  if (!p.ok) return []
  const [mi, ho, dm, mo, dw] = p.sets
  const out: Date[] = []
  const d = new Date(from.getTime()); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1)
  for (let guard = 0; guard < 600_000 && out.length < count; guard++) {
    if (!mo.has(d.getMonth() + 1)) { d.setMonth(d.getMonth() + 1, 1); d.setHours(0, 0); continue }
    const domOk = dm.has(d.getDate()), dowOk = dw.has(d.getDay())
    const dayOk = p.anyDom && p.anyDow ? true : p.anyDom ? dowOk : p.anyDow ? domOk : domOk || dowOk
    if (!dayOk) { d.setDate(d.getDate() + 1); d.setHours(0, 0); continue }
    if (!ho.has(d.getHours())) { d.setHours(d.getHours() + 1, 0); continue }
    if (!mi.has(d.getMinutes())) { d.setMinutes(d.getMinutes() + 1); continue }
    out.push(new Date(d)); d.setMinutes(d.getMinutes() + 1)
  }
  return out
}

// ───────────────────────── JWT

function b64urlDecode(part: string): string {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
  const bin = atob(b64)
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

export function decodeJwt(token: string): { header: Record<string, unknown>; payload: Record<string, unknown>; signature: string } {
  const parts = token.trim().replace(/^Bearer\s+/i, '').split('.')
  if (parts.length !== 3) throw new Error(parts.length === 5 ? 'This looks like an encrypted JWT (JWE): its payload cannot be read without the key.' : 'A JWT has three parts separated by dots: header.payload.signature.')
  try {
    return { header: JSON.parse(b64urlDecode(parts[0])), payload: JSON.parse(b64urlDecode(parts[1])), signature: parts[2] }
  } catch { throw new Error('The header or payload is not valid Base64URL-encoded JSON.') }
}

// ───────────────────────── MD5 (SubtleCrypto has no MD5; this is the standard RFC 1321 algorithm)

export function md5(bytes: Uint8Array): string {
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0)
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]
  const len = bytes.length
  const padded = new Uint8Array(((len + 8) >> 6) * 64 + 64)
  padded.set(bytes); padded[len] = 0x80
  const bits = len * 8
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, bits >>> 0, true); view.setUint32(padded.length - 4, Math.floor(bits / 2 ** 32), true)
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476
  for (let off = 0; off < padded.length; off += 64) {
    let A = a0, B = b0, C = c0, D = d0
    for (let i = 0; i < 64; i++) {
      let F: number, g: number
      if (i < 16) { F = (B & C) | (~B & D); g = i } else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16 } else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16 } else { F = C ^ (B | ~D); g = (7 * i) % 16 }
      F = (F + A + K[i] + view.getUint32(off + g * 4, true)) >>> 0
      A = D; D = C; C = B
      const s = S[(i >> 4) * 4 + (i % 4)]
      B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0
  }
  return [a0, b0, c0, d0].map((x) => Array.from({ length: 4 }, (_, i) => ((x >>> (i * 8)) & 255).toString(16).padStart(2, '0')).join('')).join('')
}

// ───────────────────────── chmod

export function chmodFromOctal(oct: string): { ok: true; bits: boolean[]; symbolic: string; special: string } | { ok: false } {
  const s = oct.trim()
  if (!/^[0-7]{3,4}$/.test(s)) return { ok: false }
  const digits = s.padStart(4, '0').split('').map(Number)
  const bits = digits.slice(1).flatMap((d) => [!!(d & 4), !!(d & 2), !!(d & 1)])
  const sp = digits[0]
  let sym = bits.map((b, i) => (b ? 'rwx'[i % 3] : '-')).join('').split('')
  if (sp & 4) sym[2] = bits[2] ? 's' : 'S'
  if (sp & 2) sym[5] = bits[5] ? 's' : 'S'
  if (sp & 1) sym[8] = bits[8] ? 't' : 'T'
  const special = [sp & 4 ? 'setuid' : '', sp & 2 ? 'setgid' : '', sp & 1 ? 'sticky bit' : ''].filter(Boolean).join(', ')
  sym = sym.slice(0, 9)
  return { ok: true, bits, symbolic: sym.join(''), special }
}

export function octalFromBits(bits: boolean[], special = 0): string {
  const d = [0, 1, 2].map((g) => (bits[g * 3] ? 4 : 0) + (bits[g * 3 + 1] ? 2 : 0) + (bits[g * 3 + 2] ? 1 : 0))
  return `${special ? special : ''}${d.join('')}`
}
