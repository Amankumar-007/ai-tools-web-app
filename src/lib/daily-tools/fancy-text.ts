/**
 * "Fancy fonts" for Instagram bios, WhatsApp and gaming names. These are not fonts: each style swaps ordinary letters
 * for look-alike Unicode characters (mostly the Mathematical Alphanumeric Symbols block), so the text keeps its style
 * wherever it is pasted. Screen readers may read them oddly, which the page says.
 */

export interface FancyStyle { id: string; name: string; convert: (text: string) => string }

const A = 65, a = 97, ZERO = 48;

/** Map A-Z, a-z (and optionally 0-9) to consecutive code points, with known holes filled from Letterlike Symbols. */
function block(upper: number, lower: number, digits?: number, holes: Record<string, string> = {}): (t: string) => string {
  return (t) => Array.from(t, (ch) => {
    if (holes[ch]) return holes[ch];
    const c = ch.codePointAt(0)!;
    if (c >= A && c <= 90) return String.fromCodePoint(upper + c - A);
    if (c >= a && c <= 122) return String.fromCodePoint(lower + c - a);
    if (digits !== undefined && c >= ZERO && c <= 57) return String.fromCodePoint(digits + c - ZERO);
    return ch;
  }).join('');
}

function mapChars(from: string, to: string[]): (t: string) => string {
  const m = new Map<string, string>();
  Array.from(from).forEach((ch, i) => m.set(ch, to[i]));
  return (t) => Array.from(t, (ch) => m.get(ch) ?? m.get(ch.toLowerCase()) ?? ch).join('');
}

const combine = (mark: string) => (t: string) => Array.from(t, (ch) => (/\s/.test(ch) ? ch : ch + mark)).join('');

const SMALL_CAPS = mapChars('abcdefghijklmnopqrstuvwxyz', ['ᴀ', 'ʙ', 'ᴄ', 'ᴅ', 'ᴇ', 'ꜰ', 'ɢ', 'ʜ', 'ɪ', 'ᴊ', 'ᴋ', 'ʟ', 'ᴍ', 'ɴ', 'ᴏ', 'ᴘ', 'ǫ', 'ʀ', 's', 'ᴛ', 'ᴜ', 'ᴠ', 'ᴡ', 'x', 'ʏ', 'ᴢ']);
const UPSIDE = mapChars('abcdefghijklmnopqrstuvwxyz', ['ɐ', 'q', 'ɔ', 'p', 'ǝ', 'ɟ', 'ƃ', 'ɥ', 'ᴉ', 'ɾ', 'ʞ', 'l', 'ɯ', 'u', 'o', 'd', 'b', 'ɹ', 's', 'ʇ', 'n', 'ʌ', 'ʍ', 'x', 'ʎ', 'z']);

export const FANCY_STYLES: FancyStyle[] = [
  { id: 'bold', name: 'Bold', convert: block(0x1d400, 0x1d41a, 0x1d7ce) },
  { id: 'italic', name: 'Italic', convert: block(0x1d434, 0x1d44e, undefined, { h: 'ℎ' }) },
  { id: 'bold-italic', name: 'Bold italic', convert: block(0x1d468, 0x1d482) },
  { id: 'sans-bold', name: 'Sans bold', convert: block(0x1d5d4, 0x1d5ee, 0x1d7ec) },
  { id: 'sans-italic', name: 'Sans italic', convert: block(0x1d608, 0x1d622) },
  { id: 'script', name: 'Script', convert: block(0x1d49c, 0x1d4b6, undefined, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }) },
  { id: 'bold-script', name: 'Bold script', convert: block(0x1d4d0, 0x1d4ea) },
  { id: 'fraktur', name: 'Gothic', convert: block(0x1d504, 0x1d51e, undefined, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }) },
  { id: 'bold-fraktur', name: 'Bold gothic', convert: block(0x1d56c, 0x1d586) },
  { id: 'double', name: 'Double-struck', convert: block(0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }) },
  { id: 'mono', name: 'Monospace', convert: block(0x1d670, 0x1d68a, 0x1d7f6) },
  { id: 'circled', name: 'Circled', convert: block(0x24b6, 0x24d0, undefined, { '0': '⓪', '1': '①', '2': '②', '3': '③', '4': '④', '5': '⑤', '6': '⑥', '7': '⑦', '8': '⑧', '9': '⑨' }) },
  { id: 'squared', name: 'Squared', convert: (t) => block(0x1f130, 0x1f130)(t.toUpperCase()) },
  { id: 'fullwidth', name: 'Wide', convert: (t) => Array.from(t, (ch) => { const c = ch.codePointAt(0)!; return c >= 33 && c <= 126 ? String.fromCodePoint(c + 0xfee0) : ch === ' ' ? '　' : ch; }).join('') },
  { id: 'small-caps', name: 'Small caps', convert: SMALL_CAPS },
  { id: 'strike', name: 'Strikethrough', convert: combine('̶') },
  { id: 'underline', name: 'Underline', convert: combine('̲') },
  { id: 'upside-down', name: 'Upside down', convert: (t) => Array.from(UPSIDE(t)).reverse().join('') },
];
