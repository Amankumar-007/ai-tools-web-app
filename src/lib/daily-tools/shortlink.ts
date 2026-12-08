/**
 * Rules for the URL shortener, shared by the API route and the form. Pure, no I/O.
 *
 * A short link on our domain borrows our reputation, so targets are checked: web addresses only, no login details in
 * the URL, no raw IP addresses or local/intranet hosts, no links back to our own short links (redirect loops), and no
 * other shorteners (a common way to hide where a link really goes).
 */

export const SHORT_PREFIX = '/s/';
export const MAX_URL_LENGTH = 2048;
export const MAX_LINKS_PER_USER = 500;

const OWN_HOSTS = ['tomatoai.in', 'www.tomatoai.in'];
const SHORTENERS = [
  'bit.ly', 'bitly.com', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'v.gd', 'ow.ly', 'cutt.ly', 'rb.gy', 'shorturl.at',
  'tiny.cc', 'buff.ly', 'rebrand.ly', 's.id', 't.ly', 'shorte.st', 'adf.ly', 'bl.ink', 'lnkd.in', 'qr.ae', 'tr.im',
]
const RESERVED = new Set(['api', 'admin', 'login', 'new', 'help', 'about', 'www', 'tomato', 'tomatoai', 'tools', 's'])

export type UrlCheck = { ok: true; url: string } | { ok: false; error: string }

const hostIs = (host: string, list: string[]) => list.some((d) => host === d || host.endsWith(`.${d}`))

export function checkTargetUrl(raw: string): UrlCheck {
  let text = raw.trim()
  if (!text) return { ok: false, error: 'Paste the long link you want to shorten.' }
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text)) text = `https://${text}`
  if (text.length > MAX_URL_LENGTH) return { ok: false, error: `That link is longer than ${MAX_URL_LENGTH} characters.` }
  let u: URL
  try { u = new URL(text) } catch { return { ok: false, error: 'That does not look like a web address.' } }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { ok: false, error: 'Only http:// and https:// links can be shortened.' }
  if (u.username || u.password) return { ok: false, error: 'Links with a username or password inside them cannot be shortened.' }
  const host = u.hostname.toLowerCase().replace(/\.$/, '')
  if (!host.includes('.') || host === 'localhost' || /\.(local|localhost|internal|lan|home|test|invalid|onion)$/.test(host)) return { ok: false, error: 'Use a public website address.' }
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[') || host.includes(':')) return { ok: false, error: 'Links to a raw IP address cannot be shortened. Use the domain name.' }
  if (hostIs(host, OWN_HOSTS) && u.pathname.startsWith(SHORT_PREFIX)) return { ok: false, error: 'That is already a TomatoAi short link.' }
  if (hostIs(host, SHORTENERS)) return { ok: false, error: 'That is already a short link from another service. Paste the original long link instead.' }
  if (u.port && u.port !== '80' && u.port !== '443') return { ok: false, error: 'Links with a custom port cannot be shortened.' }
  return { ok: true, url: u.toString() }
}

/** Custom ending: 3 to 32 letters, digits, - or _. */
export function checkAlias(alias: string): { ok: true } | { ok: false; error: string } {
  if (!/^[A-Za-z0-9_-]{3,32}$/.test(alias)) return { ok: false, error: 'A custom ending uses 3 to 32 letters, numbers, - or _.' }
  if (RESERVED.has(alias.toLowerCase())) return { ok: false, error: 'That ending is reserved. Try another.' }
  return { ok: true }
}

const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** Random 7-character code without look-alike characters (0/O, 1/l/I). About 2.2 × 10^12 combinations. */
export function randomCode(length = 7): string {
  const out: string[] = []
  const buf = new Uint8Array(length * 2)
  while (out.length < length) {
    crypto.getRandomValues(buf)
    for (const b of buf) { if (b < 224 && out.length < length) out.push(ALPHABET[b % ALPHABET.length]) }
  }
  return out.join('')
}
