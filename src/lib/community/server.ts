import 'server-only';

import { NextResponse } from 'next/server';
import { serviceDb } from '@/lib/admin/service-db';
import { avatarUrl, randomAvatar } from './avatar';
import { getCommunityStore, type CommunityStore } from './store';
import { LIMITS, type CommunityPost, type CommunityProfile, type FeedPost, type PublicAuthor } from './types';

const NO_STORE = { 'Cache-Control': 'no-store' };

export function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Signed-in caller's id. Trusted: the middleware verifies the token and overwrites this header on every request. */
export function callerUid(request: Request): string | null {
  const uid = request.headers.get('x-tomato-uid');
  return uid && /^[0-9a-f-]{36}$/i.test(uid) ? uid : null;
}

/** The store, or a ready-made 503 when the database is not set up. */
export function storeOr503(): { store: CommunityStore; error?: undefined } | { store?: undefined; error: NextResponse } {
  const store = getCommunityStore();
  if (!store) return { error: reply({ error: 'The community is not available yet.' }, 503) };
  return { store };
}

/** Plain text only: strips control characters (keeps new lines and tabs) and caps blank lines. */
export function cleanText(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\n{4,}/g, '\n\n\n')
    .trim()
    .slice(0, max);
}

/** Identifies an image by its first bytes (the declared type and file name are not trusted). */
export function sniffImage(bytes: Uint8Array): { ext: string; type: string } | null {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { ext: 'png', type: 'image/png' };
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', type: 'image/jpeg' };
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38 && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return { ext: 'gif', type: 'image/gif' };
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { ext: 'webp', type: 'image/webp' };
  return null;
}

/**
 * Re-draws an uploaded photo as a fresh WebP (animated GIFs stay animated). Whatever the file carried besides
 * pixels is dropped: camera and GPS metadata, and any script or archive hidden inside a "polyglot" image.
 * Pictures that expand to absurd sizes (decompression bombs) are refused before they are decoded.
 */
export async function reencodeImage(bytes: Uint8Array): Promise<{ bytes: Uint8Array; ext: string; type: string } | null> {
  try {
    const { default: sharp } = await import('sharp');
    const out = await sharp(bytes, { animated: true, limitInputPixels: 50_000_000, failOn: 'error' })
      .rotate() // apply the camera's orientation before the metadata is dropped
      .resize({ width: 2048, height: 2048, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();
    return { bytes: new Uint8Array(out), ext: 'webp', type: 'image/webp' };
  } catch {
    return null;
  }
}

export function publicAuthor(uid: string, profile: CommunityProfile | undefined | null): PublicAuthor {
  if (!profile) return { uid, displayName: 'Member', avatarUrl: avatarUrl('tomato', uid.slice(0, 8)), headline: '' };
  const first = (profile.bio.split('\n').find((l) => l.trim()) ?? '').trim();
  const headline = first.length > 90 ? `${first.slice(0, 88).trimEnd()}…` : first;
  return { uid, displayName: profile.displayName, avatarUrl: avatarUrl(profile.avatarStyle, profile.avatarSeed), headline };
}

/** A friendly first name for a new profile: the name the member gave at sign-up, never their email. */
async function signupName(uid: string): Promise<string | null> {
  const db = serviceDb();
  if (!db) return null;
  try {
    const { data } = await db.auth.admin.getUserById(uid);
    const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>;
    const name = [meta.full_name, meta.name, meta.display_name].find((v) => typeof v === 'string' && v.trim());
    return typeof name === 'string' ? cleanText(name, LIMITS.nameChars) : null;
  } catch {
    return null;
  }
}

/** The caller's profile, created on first use with a random fun avatar. */
export async function ensureProfile(store: CommunityStore, uid: string): Promise<CommunityProfile> {
  const existing = await store.getProfile(uid);
  if (existing) return existing;
  const avatar = randomAvatar();
  const name = (await signupName(uid)) || `Tomato fan ${avatar.seed.slice(0, 4).toUpperCase()}`;
  return store.createProfile({ uid, displayName: name, bio: '', avatarStyle: avatar.style, avatarSeed: avatar.seed, banned: false, createdAt: new Date().toISOString() });
}

export async function toFeedPosts(store: CommunityStore, posts: CommunityPost[], viewer: string | null): Promise<FeedPost[]> {
  const [profiles, liked] = await Promise.all([
    store.getProfiles(posts.map((p) => p.uid)),
    viewer ? store.likedBy(viewer, posts.map((p) => p.id)) : Promise.resolve(new Set<string>()),
  ]);
  return posts.map((p) => ({
    id: p.id,
    body: p.body,
    images: p.images,
    createdAt: p.createdAt,
    likeCount: p.likeCount,
    commentCount: p.commentCount,
    liked: liked.has(p.id),
    mine: viewer === p.uid,
    author: publicAuthor(p.uid, profiles.get(p.uid)),
  }));
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
