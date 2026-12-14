/**
 * TomatoAI's own vegetable avatars: 10 vegetables × 6 faces × 8 backgrounds, drawn as SVG.
 * The picture depends only on the vegetable and a hash of the random seed; the seed text itself is
 * never written into the SVG, and every shape and colour comes from the fixed tables below, so the
 * output cannot carry anything a visitor typed. Safe to import in the browser and on the server.
 */

export const VEGGIES = ['tomato', 'carrot', 'broccoli', 'eggplant', 'corn', 'avocado', 'pepper', 'mushroom', 'potato', 'cucumber'] as const;
export type Veggie = (typeof VEGGIES)[number];

export const VEGGIE_NAMES: Record<Veggie, string> = {
  tomato: 'Tomato', carrot: 'Carrot', broccoli: 'Broccoli', eggplant: 'Eggplant', corn: 'Corn',
  avocado: 'Avocado', pepper: 'Pepper', mushroom: 'Mushroom', potato: 'Potato', cucumber: 'Cucumber',
};

/** Two soft tints per vegetable, for profile banners. */
export const VEGGIE_TINTS: Record<Veggie, [string, string]> = {
  tomato: ['#ffe3de', '#ffbfb3'], carrot: ['#ffecd8', '#ffcd99'], broccoli: ['#e4f4de', '#bde3b0'],
  eggplant: ['#eee6fb', '#d2c0f2'], corn: ['#fff6d1', '#ffe08a'], avocado: ['#ecf6da', '#cde6a2'],
  pepper: ['#fff3d2', '#ffd978'], mushroom: ['#ffe6e3', '#f7c3bd'], potato: ['#f7ecdd', '#e6cda8'],
  cucumber: ['#e1f4e8', '#b6e0c3'],
};

export function isVeggie(value: unknown): value is Veggie {
  return typeof value === 'string' && (VEGGIES as readonly string[]).includes(value);
}

const BACKGROUNDS = ['#FFE4E1', '#FFF1D6', '#E3F4E1', '#E5EDFF', '#F1E7FF', '#FFE9D6', '#E0F7F4', '#FFF7C2'];
const FACES = ['happy', 'wink', 'joy', 'shy', 'cool', 'tongue'] as const;
type Face = (typeof FACES)[number];

/** FNV-1a: a small, stable hash so the same seed always draws the same avatar. */
export function seedHash(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

const n = (v: number) => Math.round(v * 10) / 10;
const INK = '#2b2118';

function eye(x: number, y: number, s: number): string {
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(3.6 * s)}" fill="${INK}"/><circle cx="${n(x + 1.2 * s)}" cy="${n(y - 1.3 * s)}" r="${n(1.2 * s)}" fill="#fff"/>`;
}
function arcEye(x: number, y: number, s: number): string {
  return `<path d="M${n(x - 3.5 * s)} ${n(y + 1 * s)} Q${n(x)} ${n(y - 4 * s)} ${n(x + 3.5 * s)} ${n(y + 1 * s)}" stroke="${INK}" stroke-width="${n(2.4 * s)}" stroke-linecap="round" fill="none"/>`;
}
function smile(x: number, y: number, s: number): string {
  return `<path d="M${n(x - 6 * s)} ${n(y + 5 * s)} Q${n(x)} ${n(y + 11 * s)} ${n(x + 6 * s)} ${n(y + 5 * s)}" stroke="${INK}" stroke-width="${n(2.4 * s)}" stroke-linecap="round" fill="none"/>`;
}

function face(x: number, y: number, s: number, kind: Face, cheeks: boolean): string {
  const ex = 9 * s;
  const ey = y - 2 * s;
  let out = '';
  if (cheeks || kind === 'shy') {
    out += `<ellipse cx="${n(x - 14 * s)}" cy="${n(y + 4 * s)}" rx="${n(4 * s)}" ry="${n(2.5 * s)}" fill="#ff8fa3" opacity=".55"/>`;
    out += `<ellipse cx="${n(x + 14 * s)}" cy="${n(y + 4 * s)}" rx="${n(4 * s)}" ry="${n(2.5 * s)}" fill="#ff8fa3" opacity=".55"/>`;
  }
  switch (kind) {
    case 'happy':
      out += eye(x - ex, ey, s) + eye(x + ex, ey, s) + smile(x, y, s);
      break;
    case 'wink':
      out += eye(x - ex, ey, s) + arcEye(x + ex, ey, s) + smile(x, y, s);
      break;
    case 'joy':
      out += arcEye(x - ex, ey, s) + arcEye(x + ex, ey, s);
      out += `<path d="M${n(x - 7 * s)} ${n(y + 4 * s)} Q${n(x)} ${n(y + 15 * s)} ${n(x + 7 * s)} ${n(y + 4 * s)} Z" fill="#5a1e1e"/>`;
      out += `<ellipse cx="${n(x)}" cy="${n(y + 9.5 * s)}" rx="${n(3.2 * s)}" ry="${n(2 * s)}" fill="#ff7b8a"/>`;
      break;
    case 'shy':
      out += eye(x - ex, ey, s * 0.85) + eye(x + ex, ey, s * 0.85);
      out += `<ellipse cx="${n(x)}" cy="${n(y + 6 * s)}" rx="${n(2.2 * s)}" ry="${n(2.6 * s)}" fill="${INK}"/>`;
      break;
    case 'cool':
      out += `<rect x="${n(x - ex - 5.5 * s)}" y="${n(ey - 3.5 * s)}" width="${n(11 * s)}" height="${n(7.5 * s)}" rx="${n(3 * s)}" fill="#1d1d1f"/>`;
      out += `<rect x="${n(x + ex - 5.5 * s)}" y="${n(ey - 3.5 * s)}" width="${n(11 * s)}" height="${n(7.5 * s)}" rx="${n(3 * s)}" fill="#1d1d1f"/>`;
      out += `<path d="M${n(x - ex + 5 * s)} ${n(ey - 1 * s)} H${n(x + ex - 5 * s)}" stroke="#1d1d1f" stroke-width="${n(2 * s)}"/>`;
      out += `<path d="M${n(x - 4 * s)} ${n(y + 7 * s)} Q${n(x + 2 * s)} ${n(y + 10 * s)} ${n(x + 7 * s)} ${n(y + 5 * s)}" stroke="${INK}" stroke-width="${n(2.4 * s)}" stroke-linecap="round" fill="none"/>`;
      break;
    case 'tongue':
      out += eye(x - ex, ey, s) + eye(x + ex, ey, s) + smile(x, y, s);
      out += `<path d="M${n(x - 3 * s)} ${n(y + 7.6 * s)} Q${n(x)} ${n(y + 14 * s)} ${n(x + 3 * s)} ${n(y + 7.6 * s)} Z" fill="#ff7b8a"/>`;
      break;
  }
  return out;
}

/** Each vegetable: its drawing and where its face goes (x, y, scale). */
const DRAW: Record<Veggie, { body: string; face: [number, number, number] }> = {
  tomato: {
    body: '<path d="M50 30c17 0 31 11 31 27S67 85 50 85 19 73 19 57s14-27 31-27z" fill="#ff5a4e"/><ellipse cx="34" cy="46" rx="7" ry="4" fill="#fff" opacity=".35" transform="rotate(-35 34 46)"/><path d="M50 37 41 27l7 3 2-8 2 8 7-3z" fill="#3fa34d"/><rect x="48.5" y="17" width="3" height="9" rx="1.5" fill="#2f7d3a"/>',
    face: [50, 60, 1],
  },
  carrot: {
    body: '<path d="M50 32Q44 16 36 12q10 2 14 14 2-16 8-20-2 12-6 22 8-12 16-12-8 6-16 16z" fill="#46a649"/><path d="M30 34q20-8 40 0-4 26-16 52-4 6-8 0-12-26-16-52z" fill="#ff9334"/><path d="M37 52h7m14 6h7M41 70h6m9 5h5" stroke="#e0761b" stroke-width="2.4" stroke-linecap="round"/>',
    face: [50, 45, 0.85],
  },
  broccoli: {
    body: '<path d="M42 56 40 86q10 4 20 0l-2-30z" fill="#a8d672"/><circle cx="34" cy="46" r="13" fill="#4caf50"/><circle cx="66" cy="46" r="13" fill="#4caf50"/><circle cx="50" cy="35" r="16" fill="#58b85c"/><circle cx="42" cy="56" r="11" fill="#4caf50"/><circle cx="58" cy="56" r="11" fill="#4caf50"/><circle cx="28" cy="40" r="3" fill="#3e9442"/><circle cx="72" cy="42" r="3" fill="#3e9442"/><circle cx="44" cy="24" r="3" fill="#3e9442"/><circle cx="60" cy="26" r="2.6" fill="#3e9442"/>',
    face: [50, 46, 0.85],
  },
  eggplant: {
    body: '<path d="M50 34c18 0 26 20 23 36s-43 16-46 0 5-36 23-36z" fill="#7a4cc2"/><ellipse cx="37" cy="54" rx="4" ry="9" fill="#fff" opacity=".22" transform="rotate(15 37 54)"/><path d="M34 38q8-10 16-8 8-2 16 8-8-2-16 2-8-4-16-2z" fill="#4fa64a"/><path d="M49 31q-1-10 5-14" stroke="#3b8a3f" stroke-width="4" stroke-linecap="round" fill="none"/>',
    face: [50, 62, 1],
  },
  corn: {
    body: '<path d="M50 88Q24 70 28 36q12 28 22 44z" fill="#6cbf4f"/><path d="M50 88q26-18 22-52-12 28-22 44z" fill="#5aae46"/><ellipse cx="50" cy="47" rx="17" ry="30" fill="#ffd23f"/><g fill="#f2b705" opacity=".6"><circle cx="43" cy="26" r="2.2"/><circle cx="50" cy="23" r="2.2"/><circle cx="57" cy="26" r="2.2"/><circle cx="40" cy="33" r="2.2"/><circle cx="47" cy="31" r="2.2"/><circle cx="54" cy="31" r="2.2"/><circle cx="61" cy="33" r="2.2"/><circle cx="38" cy="62" r="2.2"/><circle cx="45" cy="66" r="2.2"/><circle cx="55" cy="66" r="2.2"/><circle cx="62" cy="62" r="2.2"/></g><path d="M50 90q-20-12-18-32 10 16 18 20 8-4 18-20 2 20-18 32z" fill="#7fcf5e"/>',
    face: [50, 46, 0.8],
  },
  avocado: {
    body: '<path d="M50 16c14 0 20 18 24 34 6 24-8 38-24 38S20 74 26 50c4-16 10-34 24-34z" fill="#3e7d3c"/><path d="M50 22c10 0 15 15 18 29 5 20-6 31-18 31S27 71 32 51c3-14 8-29 18-29z" fill="#cfe98f"/><circle cx="50" cy="66" r="11" fill="#8b5a3c"/><circle cx="46" cy="62" r="3" fill="#fff" opacity=".3"/>',
    face: [50, 42, 0.75],
  },
  pepper: {
    body: '<path d="M30 40q-2-10 10-8 10-6 20 0 12-2 10 8 4 22-6 40-7 8-14 2-7 6-14-2-10-18-6-40z" fill="#ffc531"/><path d="M42 40q-2 20 2 38m14-38q2 20-2 38" stroke="#eaa90f" stroke-width="2" fill="none" opacity=".8"/><path d="M42 33q8-5 16 0-8 3-16 0z" fill="#4caf50"/><path d="M50 32q0-10 8-14" stroke="#3f9a43" stroke-width="5" stroke-linecap="round" fill="none"/>',
    face: [50, 56, 0.95],
  },
  mushroom: {
    body: '<rect x="37" y="50" width="26" height="36" rx="12" fill="#fbe7cc"/><path d="M16 54q2-34 34-36 32 2 34 36-34 6-68 0z" fill="#ef4f43"/><g fill="#fff"><circle cx="33" cy="35" r="5"/><circle cx="54" cy="27" r="4"/><circle cx="69" cy="42" r="5"/><circle cx="45" cy="45" r="3.5"/></g>',
    face: [50, 67, 0.65],
  },
  potato: {
    body: '<path d="M28 42q6-18 26-16 22 2 24 24 2 24-22 30-26 4-32-16-4-12 4-22z" fill="#d4a26a"/><g fill="#b8834d"><ellipse cx="36" cy="38" rx="2.4" ry="1.6"/><ellipse cx="67" cy="40" rx="2" ry="1.4"/><ellipse cx="70" cy="66" rx="2.4" ry="1.6"/><ellipse cx="34" cy="68" rx="2" ry="1.4"/></g>',
    face: [52, 54, 1],
  },
  cucumber: {
    body: '<rect x="34" y="14" width="32" height="74" rx="16" fill="#4fae54" transform="rotate(18 50 51)"/><rect x="40" y="22" width="5" height="40" rx="2.5" fill="#fff" opacity=".22" transform="rotate(18 50 51)"/><g fill="#3e8f43"><circle cx="47" cy="22" r="1.6"/><circle cx="64" cy="40" r="1.6"/><circle cx="37" cy="72" r="1.6"/><circle cx="52" cy="80" r="1.6"/></g>',
    face: [50, 51, 0.8],
  },
};

/** The full avatar as an SVG document (square; pages round it with CSS). */
export function veggieSvg(kind: Veggie, seed: string): string {
  const h = seedHash(seed);
  const bg = BACKGROUNDS[h % BACKGROUNDS.length];
  const expression = FACES[(h >>> 3) % FACES.length];
  const cheeks = ((h >>> 7) & 1) === 1;
  const v = DRAW[kind];
  const [fx, fy, fs] = v.face;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" fill="${bg}"/>${v.body}${face(fx, fy, fs, expression, cheeks)}</svg>`;
}
