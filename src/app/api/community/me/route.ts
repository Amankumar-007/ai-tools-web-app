import { avatarUrl, isAvatarStyle, randomAvatar, resolveStyle } from '@/lib/community/avatar';
import { callerUid, cleanText, ensureProfile, reply, storeOr503 } from '@/lib/community/server';
import { LIMITS, type PublicProfile } from '@/lib/community/types';

export const runtime = 'nodejs';

async function view(uid: string) {
  const { store } = storeOr503();
  const profile = await ensureProfile(store!, uid);
  const counts = await store!.countPosts(uid);
  const out: PublicProfile & { banned: boolean; avatarSeed: string } = {
    uid,
    displayName: profile.displayName,
    bio: profile.bio,
    avatarUrl: avatarUrl(profile.avatarStyle, profile.avatarSeed),
    avatarStyle: resolveStyle(profile.avatarStyle, profile.avatarSeed),
    avatarSeed: profile.avatarSeed,
    joinedAt: profile.createdAt,
    postCount: counts.posts,
    likesReceived: counts.likes,
    mine: true,
    banned: profile.banned,
  };
  return out;
}

/** The caller's own profile (created on first visit with a random fun avatar). */
export async function GET(request: Request) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in first.' }, 401);
  const { error } = storeOr503();
  if (error) return error;
  return reply({ profile: await view(uid) });
}

/** Edit name, bio and avatar. `shuffle: true` picks a new random avatar; `avatarStyle` picks a style. */
export async function PATCH(request: Request) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in first.' }, 401);
  const { store, error } = storeOr503();
  if (error) return error;

  let raw: Record<string, unknown>;
  try { raw = (await request.json()) as Record<string, unknown>; } catch { return reply({ error: 'Bad request.' }, 400); }
  if (!raw || typeof raw !== 'object') return reply({ error: 'Bad request.' }, 400);

  const profile = await ensureProfile(store, uid);
  if (profile.banned) return reply({ error: 'Your profile cannot be changed right now.' }, 403);

  const patch: { displayName?: string; bio?: string; avatarStyle?: string; avatarSeed?: string } = {};
  if (raw.displayName !== undefined) {
    const name = cleanText(raw.displayName, LIMITS.nameChars).replace(/\s+/g, ' ');
    if (name.length < 2) return reply({ error: 'Your name needs at least 2 characters.' }, 400);
    patch.displayName = name;
  }
  if (raw.bio !== undefined) patch.bio = cleanText(raw.bio, LIMITS.bioChars);
  if (raw.shuffle === true) {
    const next = randomAvatar();
    patch.avatarSeed = next.seed;
    patch.avatarStyle = isAvatarStyle(raw.avatarStyle) ? raw.avatarStyle : next.style;
  } else if (raw.avatarStyle !== undefined) {
    if (!isAvatarStyle(raw.avatarStyle)) return reply({ error: 'Unknown avatar style.' }, 400);
    patch.avatarStyle = raw.avatarStyle;
  }
  await store.updateProfile(uid, patch);
  return reply({ profile: await view(uid) });
}
