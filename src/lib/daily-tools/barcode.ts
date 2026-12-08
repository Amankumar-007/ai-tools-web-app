/**
 * EAN-13 and UPC-A barcodes (the retail barcodes on products in India and worldwide), encoded from the GS1
 * specification with no library. A UPC-A code is an EAN-13 code that starts with 0, so one encoder serves both.
 * Output is a string of 95 modules ("1" = bar, "0" = space) plus the digits to print under it.
 */

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const R = L.map((code) => [...code].map((b) => (b === '1' ? '0' : '1')).join(''));
const G = R.map((code) => [...code].reverse().join(''));
/** Which of the left six digits use the L or G set, chosen by the first digit. */
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/** GS1 check digit for any number of data digits (weights 3 and 1 from the right). */
export function gs1CheckDigit(data: string): number {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const digit = data.charCodeAt(data.length - 1 - i) - 48;
    sum += digit * (i % 2 === 0 ? 3 : 1);
  }
  return (10 - (sum % 10)) % 10;
}

export type BarcodeFormat = 'ean13' | 'upca';

export type BarcodeResult =
  | { ok: true; digits: string; modules: string; checkDigitAdded: boolean; format: BarcodeFormat }
  | { ok: false; error: string };

/** Accepts 12 digits (check digit is added) or 13 digits (check digit is verified); UPC-A takes 11 or 12. */
export function encodeBarcode(input: string, format: BarcodeFormat): BarcodeResult {
  const raw = input.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(raw)) return { ok: false, error: 'Use digits only (0-9).' };
  const dataLen = format === 'ean13' ? 12 : 11;
  if (raw.length !== dataLen && raw.length !== dataLen + 1) {
    return { ok: false, error: format === 'ean13' ? 'An EAN-13 code has 12 digits plus a check digit. Enter 12 or 13 digits.' : 'A UPC-A code has 11 digits plus a check digit. Enter 11 or 12 digits.' };
  }
  const data = raw.slice(0, dataLen);
  const check = gs1CheckDigit(data);
  if (raw.length === dataLen + 1 && Number(raw[dataLen]) !== check) {
    return { ok: false, error: `The last digit should be ${check}, not ${raw[dataLen]}. Check the number, or leave the last digit off and it will be added.` };
  }
  const full = (format === 'upca' ? '0' : '') + data + String(check);
  const first = Number(full[0]);
  let modules = '101';
  for (let i = 1; i <= 6; i++) {
    const d = Number(full[i]);
    modules += PARITY[first][i - 1] === 'L' ? L[d] : G[d];
  }
  modules += '01010';
  for (let i = 7; i <= 12; i++) modules += R[Number(full[i])];
  modules += '101';
  return { ok: true, digits: format === 'upca' ? full.slice(1) : full, modules, checkDigitAdded: raw.length === dataLen, format };
}

/** An SVG drawing of the barcode, with guard bars longer and the digits underneath. */
export function barcodeSvg(result: Extract<BarcodeResult, { ok: true }>, opts: { moduleWidth?: number; height?: number; color?: string; background?: string } = {}): string {
  const mw = opts.moduleWidth ?? 3;
  const h = opts.height ?? 120;
  const quiet = 11 * mw;
  const textSize = Math.round(mw * 7);
  const width = quiet * 2 + 95 * mw;
  const total = h + textSize + mw * 4;
  const guards = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
  let bars = '';
  for (let i = 0; i < 95; i++) {
    if (result.modules[i] !== '1') continue;
    const long = guards.has(i);
    bars += `<rect x="${quiet + i * mw}" y="0" width="${mw}" height="${long ? h + textSize / 2 : h}"/>`;
  }
  const ean = result.format === 'ean13' ? result.digits : `0${result.digits}`;
  const ty = h + textSize;
  const font = `font-family="monospace" font-size="${textSize}" text-anchor="middle"`;
  const text = [
    `<text x="${quiet - mw * 4}" y="${ty}" ${font}>${ean[0]}</text>`,
    `<text x="${quiet + 24 * mw}" y="${ty}" ${font} letter-spacing="${mw * 2.2}">${ean.slice(1, 7)}</text>`,
    `<text x="${quiet + 71 * mw}" y="${ty}" ${font} letter-spacing="${mw * 2.2}">${ean.slice(7)}</text>`,
  ].join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${total}" viewBox="0 0 ${width} ${total}"><rect width="100%" height="100%" fill="${opts.background ?? '#ffffff'}"/><g fill="${opts.color ?? '#000000'}">${bars}${text}</g></svg>`;
}
