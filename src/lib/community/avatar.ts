/**
 * Member avatars: TomatoAI's own vegetable characters (see ./veggie.ts), drawn on this site.
 * Nothing is sent to an outside avatar service, so no third party learns who views a profile.
 *
 * The stored "style" is the vegetable. Profiles made before the switch still hold an old
 * DiceBear style name; they get a vegetable picked from their seed, so nobody has to re-save.
 */

import { isVeggie, seedHash, VEGGIES, type Veggie } from './veggie';

export const AVATAR_STYLES = VEGGIES;
export type AvatarStyle = Veggie;
export { VEGGIE_NAMES as AVATAR_NAMES } from './veggie';

export function isAvatarStyle(value: unknown): value is AvatarStyle {
  return isVeggie(value);
}

export function cleanSeed(seed: string): string {
  return seed.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32) || 'tomato';
}

/** The vegetable a profile shows: its own choice, or one picked from the seed for older profiles. */
export function resolveStyle(style: string, seed: string): AvatarStyle {
  return isVeggie(style) ? style : VEGGIES[seedHash(cleanSeed(seed)) % VEGGIES.length];
}

export function avatarUrl(style: string, seed: string): string {
  const s = cleanSeed(seed);
  return `/avatar/${resolveStyle(style, s)}/${s}.svg`;
}

export function randomAvatar(): { style: AvatarStyle; seed: string } {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  const seed = Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 14);
  return { style: VEGGIES[bytes[0] % VEGGIES.length], seed };
}
