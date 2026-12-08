/** Colour maths for the Color Picker: conversions, WCAG contrast, tints and shades, and a palette from an image. Pure. */

export interface RGB { r: number; g: number; b: number }

const clamp = (n: number, lo = 0, hi = 255) => Math.min(hi, Math.max(lo, n));

export function parseColor(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  let m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(s);
  if (m) {
    const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  m = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/.exec(s);
  if (m) { const [r, g, b] = m.slice(1, 4).map(Number); return r <= 255 && g <= 255 && b <= 255 ? { r, g, b } : null; }
  m = /^hsla?\(\s*(-?\d+(?:\.\d+)?)(?:deg)?[\s,]+(\d+(?:\.\d+)?)%[\s,]+(\d+(?:\.\d+)?)%/.exec(s);
  if (m) return hslToRgb(Number(m[1]), Number(m[2]), Number(m[3]));
  return null;
}

export const toHex = ({ r, g, b }: RGB) => `#${[r, g, b].map((v) => Math.round(clamp(v)).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === R ? (G - B) / d + (G < B ? 6 : 0) : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return { h: Math.round(h * 60), s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const S = clamp(s, 0, 100) / 100, L = clamp(l, 0, 100) / 100;
  const k = (n: number) => (n + ((h % 360) + 360) % 360 / 30) % 12;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return { r: Math.round(f(0) * 255), g: Math.round(f(8) * 255), b: Math.round(f(4) * 255) };
}

export function rgbToCmyk({ r, g, b }: RGB): { c: number; m: number; y: number; k: number } {
  const R = r / 255, G = g / 255, B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  const f = (x: number) => Math.round(((1 - x - k) / (1 - k)) * 100);
  return { c: f(R), m: f(G), y: f(B), k: Math.round(k * 100) };
}

/** WCAG 2 relative luminance and contrast ratio (1 to 21). */
export function luminance({ r, g, b }: RGB): number {
  const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrastRatio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export function wcagLevel(ratio: number): { normal: 'AAA' | 'AA' | 'Fail'; large: 'AAA' | 'AA' | 'Fail' } {
  return { normal: ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Fail', large: ratio >= 4.5 ? 'AAA' : ratio >= 3 ? 'AA' : 'Fail' };
}

/** Mix towards white (tints) or black (shades) in 10% steps. */
export function tintsAndShades(c: RGB): { tints: string[]; shades: string[] } {
  const mix = (t: RGB, w: number) => toHex({ r: c.r + (t.r - c.r) * w, g: c.g + (t.g - c.g) * w, b: c.b + (t.b - c.b) * w });
  const steps = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  return { tints: steps.map((w) => mix({ r: 255, g: 255, b: 255 }, w)), shades: steps.map((w) => mix({ r: 0, g: 0, b: 0 }, w)) };
}

/** Classic colour harmonies by rotating the hue. */
export function harmonies(c: RGB): Array<{ name: string; colors: string[] }> {
  const { h, s, l } = rgbToHsl(c);
  const rot = (deg: number) => toHex(hslToRgb(h + deg, s, l));
  return [
    { name: 'Complementary', colors: [toHex(c), rot(180)] },
    { name: 'Analogous', colors: [rot(-30), toHex(c), rot(30)] },
    { name: 'Triadic', colors: [toHex(c), rot(120), rot(240)] },
    { name: 'Split complementary', colors: [toHex(c), rot(150), rot(210)] },
  ];
}

/**
 * The main colours of an image (pixel data from a canvas): pixels are grouped into a coarse colour grid, the busiest
 * cells win, and near-duplicates are merged. Fast enough for a downscaled image and gives stable results.
 */
export function extractPalette(data: Uint8ClampedArray, count = 6): string[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const e = buckets.get(key);
    if (e) { e.n++; e.r += r; e.g += g; e.b += b; } else buckets.set(key, { n: 1, r, g, b });
  }
  const sorted = [...buckets.values()].sort((x, y) => y.n - x.n).map((e) => ({ r: e.r / e.n, g: e.g / e.n, b: e.b / e.n }));
  const picked: RGB[] = [];
  for (const c of sorted) {
    if (picked.every((p) => Math.abs(p.r - c.r) + Math.abs(p.g - c.g) + Math.abs(p.b - c.b) > 60)) picked.push(c);
    if (picked.length >= count) break;
  }
  return picked.map(toHex);
}
