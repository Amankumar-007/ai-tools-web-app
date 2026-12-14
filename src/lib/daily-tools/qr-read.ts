/**
 * Understands what a scanned QR code contains (link, UPI payment, Wi-Fi, contact, ...) and flags the risky parts.
 * Pure functions: no DOM, so they can be tested in Node. Used by the QR Code Reader (components/daily-tools/local/QrReader).
 */

export type QrContentKind = 'url' | 'upi' | 'wifi' | 'contact' | 'email' | 'phone' | 'sms' | 'geo' | 'otp' | 'text';

export interface QrContent {
  kind: QrContentKind;
  title: string;
  /** Label/value rows to show. */
  fields: Array<[string, string]>;
  /** A safe action: only http(s), mailto, tel, sms, geo-to-maps links are ever produced. */
  action?: { label: string; href: string };
  /** Plain-language risk notes, most important first. */
  warnings: string[];
  /** Notes that are useful but not warnings. */
  tips: string[];
}

const SHORTENERS = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'cutt.ly', 'rb.gy', 'is.gd', 'ow.ly', 'shorturl.at', 'tiny.cc', 'rebrand.ly', 'bitly.com', 's.id', 'v.gd', 'qrco.de', 'qr.codes', 'l.ead.me', 'linktr.ee']);
/** Brands that phishing pages commonly imitate in Indian scams, with their real domains. */
const BRANDS: Array<[RegExp, string[]]> = [
  [/paytm/, ['paytm.com', 'paytm.in', 'paytmbank.com']],
  [/phonepe/, ['phonepe.com']],
  [/sbi|onlinesbi|yono/, ['sbi.co.in', 'onlinesbi.sbi', 'onlinesbi.com', 'sbiyono.sbi', 'bank.sbi']],
  [/hdfc/, ['hdfcbank.com', 'hdfc.com']],
  [/icici/, ['icicibank.com']],
  [/axis/, ['axisbank.com']],
  [/amazon/, ['amazon.in', 'amazon.com', 'amazon.co.uk', 'amzn.to', 'amzn.in']],
  [/flipkart/, ['flipkart.com', 'fkrt.it']],
  [/incometax|itr/, ['incometax.gov.in']],
  [/aadhaar|uidai/, ['uidai.gov.in']],
  [/epfo|uan/, ['epfindia.gov.in']],
  [/whatsapp/, ['whatsapp.com', 'wa.me']],
  [/google|gpay/, ['google.com', 'pay.google.com', 'g.co']],
];

const decode = (s: string) => { try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch { return s; } };

/** Splits "KEY:value;KEY:value;;" (Wi-Fi, MECARD) honouring backslash escapes. */
function splitFields(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  let key = '', val = '', inKey = true;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '\\' && i + 1 < body.length) { (inKey ? (key += body[++i]) : (val += body[++i])); continue; }
    if (inKey && c === ':') { inKey = false; continue; }
    if (!inKey && c === ';') { if (key) out[key.toUpperCase()] = out[key.toUpperCase()] ? `${out[key.toUpperCase()]}, ${val}` : val; key = ''; val = ''; inKey = true; continue; }
    if (inKey) key += c; else val += c;
  }
  if (key && !inKey) out[key.toUpperCase()] = val;
  return out;
}

function urlChecks(u: URL): { warnings: string[]; tips: string[] } {
  const warnings: string[] = [], tips: string[] = [];
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  if (u.protocol === 'http:') warnings.push('The link is not secure (http, not https). Do not enter passwords or payment details on it.');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith('[')) warnings.push('The link points to a bare IP address instead of a website name, which real businesses rarely use.');
  if (host.split('.').some((p) => p.startsWith('xn--'))) warnings.push(`The website name uses look-alike international letters (${host}). It may imitate a well-known site.`);
  if (u.username || u.password) warnings.push('The link contains an "@" trick: the real website is the part after the @, not the name before it.');
  if (SHORTENERS.has(host)) warnings.push(`This is a short link (${host}), so you cannot see where it really goes until you open it.`);
  for (const [re, real] of BRANDS) {
    if (re.test(host) && !real.some((d) => host === d || host.endsWith(`.${d}`))) { warnings.push(`The address mentions a well-known brand but is not its official website (${host}). This is a common phishing pattern.`); break; }
  }
  if (/\.(apk|exe|msi|bat|scr|dmg)(\?|$)/i.test(u.pathname)) warnings.push('The link downloads an app or program file. Never install apps from a QR code: fake bank and KYC apps steal money this way.');
  if (/\.(zip|top|xyz|click|country|gq|tk|ml|cf|work|rest|cam)$/.test(host)) tips.push(`The domain ending (.${host.split('.').pop()}) is cheap and often used by short-lived scam sites; be extra careful.`);
  if (u.href.length > 300) tips.push('The link is very long; long tracking or redirect links can hide the real destination.');
  return { warnings, tips };
}

export function parseQrPayload(raw: string): QrContent {
  const text = raw.trim();
  const lower = text.toLowerCase();

  // UPI payment request
  if (lower.startsWith('upi://')) {
    let params: URLSearchParams;
    try { params = new URL(text).searchParams; } catch { params = new URLSearchParams(text.split('?')[1] ?? ''); }
    const get = (k: string) => decode(params.get(k) ?? '');
    const am = get('am'), pa = get('pa'), pn = get('pn');
    const fields: Array<[string, string]> = [['Pay to (UPI ID)', pa || '(missing)'], ['Name', pn || '(not given)']];
    if (am) fields.push(['Amount', `₹${am}`]);
    if (get('tn')) fields.push(['Note', get('tn')]);
    if (get('tr')) fields.push(['Reference', get('tr')]);
    if (get('mc')) fields.push(['Merchant code', get('mc')]);
    const warnings = ['Scanning a QR code is only ever needed to PAY money, never to RECEIVE it. If someone sent you this QR to "receive" a payment or refund, it is a scam.'];
    if (!/^[\w.-]{2,256}@[a-z][a-z0-9]{1,63}$/i.test(pa)) warnings.push('The UPI ID does not look valid.');
    if (am && Number(am) >= 10000) warnings.push(`It asks for a large fixed amount (₹${am}). Confirm it with the person before paying.`);
    return { kind: 'upi', title: 'UPI payment request', fields, warnings, tips: ['Your UPI app will show the payee’s bank-registered name before you pay. Check it matches the shop or person.'] };
  }

  // Wi-Fi
  if (lower.startsWith('wifi:')) {
    const f = splitFields(text.slice(5));
    const sec = f.T || 'nopass';
    const fields: Array<[string, string]> = [['Network name', f.S || '(hidden)'], ['Security', sec === 'nopass' ? 'Open (no password)' : sec.toUpperCase()]];
    if (f.P) fields.push(['Password', f.P]);
    if (/^true$/i.test(f.H || '')) fields.push(['Hidden network', 'Yes']);
    const warnings = sec === 'nopass' ? ['This is an open network: anyone nearby can see unencrypted traffic. Avoid banking on it.'] : sec.toUpperCase() === 'WEP' ? ['WEP security is outdated and easy to break.'] : [];
    return { kind: 'wifi', title: 'Wi-Fi network', fields, warnings, tips: ['Phones join automatically when you scan this with the camera app. You can also copy the password below.'] };
  }

  // Contact cards
  if (lower.startsWith('begin:vcard')) {
    const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
    const fields: Array<[string, string]> = [];
    const pick = (re: RegExp, label: string) => { for (const l of lines) { const m = l.match(re); if (m) fields.push([label, m[1].replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').replace(/;+/g, ' ').trim()]); } };
    pick(/^FN(?:;[^:]*)?:(.+)$/i, 'Name');
    if (!fields.length) pick(/^N(?:;[^:]*)?:(.+)$/i, 'Name');
    pick(/^ORG(?:;[^:]*)?:(.+)$/i, 'Company'); pick(/^TITLE(?:;[^:]*)?:(.+)$/i, 'Job title');
    pick(/^TEL(?:;[^:]*)?:(.+)$/i, 'Phone'); pick(/^EMAIL(?:;[^:]*)?:(.+)$/i, 'Email');
    pick(/^URL(?:;[^:]*)?:(.+)$/i, 'Website'); pick(/^ADR(?:;[^:]*)?:(.+)$/i, 'Address');
    return { kind: 'contact', title: 'Contact card', fields, warnings: [], tips: ['Download the .vcf file to add this contact to your phone.'] };
  }
  if (lower.startsWith('mecard:')) {
    const f = splitFields(text.slice(7));
    const fields: Array<[string, string]> = [];
    if (f.N) fields.push(['Name', f.N.replace(',', ' ')]);
    if (f.TEL) fields.push(['Phone', f.TEL]); if (f.EMAIL) fields.push(['Email', f.EMAIL]);
    if (f.URL) fields.push(['Website', f.URL]); if (f.ADR) fields.push(['Address', f.ADR]); if (f.NOTE) fields.push(['Note', f.NOTE]);
    return { kind: 'contact', title: 'Contact card', fields, warnings: [], tips: [] };
  }

  // Email
  if (lower.startsWith('mailto:') || lower.startsWith('matmsg:')) {
    let to = '', subject = '', body = '';
    if (lower.startsWith('mailto:')) {
      const [addr, q = ''] = text.slice(7).split('?');
      const p = new URLSearchParams(q); to = decode(addr); subject = p.get('subject') ?? ''; body = p.get('body') ?? '';
    } else { const f = splitFields(text.slice(7)); to = f.TO ?? ''; subject = f.SUB ?? ''; body = f.BODY ?? ''; }
    const fields: Array<[string, string]> = [['To', to]];
    if (subject) fields.push(['Subject', subject]); if (body) fields.push(['Message', body]);
    const href = `mailto:${encodeURIComponent(to).replace(/%40/g, '@')}?${new URLSearchParams({ ...(subject && { subject }), ...(body && { body }) }).toString().replace(/\+/g, '%20')}`;
    return { kind: 'email', title: 'Email', fields, action: { label: 'Write email', href }, warnings: [], tips: [] };
  }

  // Phone and SMS
  if (lower.startsWith('tel:')) {
    const num = text.slice(4).replace(/[^\d+]/g, '');
    return { kind: 'phone', title: 'Phone number', fields: [['Number', num]], action: { label: 'Call', href: `tel:${num}` }, warnings: [], tips: ['Be wary of numbers in QR codes that claim to be bank or KYC helplines; use the number on the bank’s own website.'] };
  }
  if (lower.startsWith('smsto:') || lower.startsWith('sms:')) {
    const rest = text.replace(/^smsto:|^sms:/i, '');
    const [num, ...msg] = rest.split(/[:?]/);
    const message = decode(msg.join(':').replace(/^body=/i, ''));
    const fields: Array<[string, string]> = [['Number', num]]; if (message) fields.push(['Message', message]);
    return { kind: 'sms', title: 'Text message', fields, action: { label: 'Open in Messages', href: `sms:${num.replace(/[^\d+]/g, '')}${message ? `?body=${encodeURIComponent(message)}` : ''}` }, warnings: ['Sending a message to a premium or unknown number can cost money or confirm your number to spammers.'], tips: [] };
  }

  // Location
  if (lower.startsWith('geo:')) {
    const m = text.slice(4).match(/^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (m) return { kind: 'geo', title: 'Location', fields: [['Latitude', m[1]], ['Longitude', m[2]]], action: { label: 'Open in Maps', href: `https://www.google.com/maps/search/?api=1&query=${m[1]},${m[2]}` }, warnings: [], tips: [] };
  }

  // Two-factor setup
  if (lower.startsWith('otpauth://')) {
    let label = '', issuer = '';
    try { const u = new URL(text); label = decode(u.pathname.replace(/^\/+/, '')); issuer = u.searchParams.get('issuer') ?? ''; } catch { /* keep blank */ }
    return { kind: 'otp', title: 'Two-factor (2FA) setup code', fields: [['Account', label || '(not given)'], ['Service', issuer || '(not given)']], warnings: ['This QR contains a secret key for two-factor login. Only scan it with your authenticator app, and never share a screenshot of it.'], tips: [] };
  }

  // Web links (with or without a scheme)
  const maybeUrl = /^https?:\/\//i.test(text) ? text : /^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(text) ? `https://${text}` : null;
  if (maybeUrl) {
    try {
      const u = new URL(maybeUrl);
      const { warnings, tips } = urlChecks(u);
      const fields: Array<[string, string]> = [['Website', u.hostname], ['Full link', u.href]];
      if (u.hostname === 'wa.me' || u.hostname.endsWith('whatsapp.com')) tips.unshift('This opens a WhatsApp chat.');
      if (u.hostname === 'upi.link' || /upi/.test(u.hostname)) tips.unshift('Payment links should open your own UPI app; never enter your UPI PIN on a website.');
      return { kind: 'url', title: 'Website link', fields, action: { label: `Open ${u.hostname}`, href: u.href }, warnings, tips };
    } catch { /* fall through to text */ }
  }

  // Anything else is plain text. Dangerous schemes are shown, never linked.
  const warnings: string[] = [];
  if (/^(javascript|data|file|vbscript|intent):/i.test(text)) warnings.push('This code contains a script or file link. It has not been opened and should not be.');
  return { kind: 'text', title: 'Text', fields: [['Characters', String([...text].length)]], warnings, tips: [] };
}
