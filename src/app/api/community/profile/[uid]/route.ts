import { avatarUrl, resolveStyle } from '@/lib/community/avatar';
import { callerUid, isUuid, reply, storeOr503 } from '@/lib/community/server';
import type { PublicProfile } from '@/lib/community/types';

export const runtime = 'nodejs';

/** Anyone's public profile: name, bio, avatar, post count. Never their email. */
export async function GET(request: Request, { params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  if (!isUuid(uid)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;
  const profile = await store.getProfile(uid);
  if (!profile || profile.banned) return reply({ error: 'Not found.' }, 404);
  const counts = await store.countPosts(uid);
  const out: PublicProfile = {
    uid,
    displayName: profile.displayName,
    bio: profile.bio,
    avatarUrl: avatarUrl(profile.avatarStyle, profile.avatarSeed),
    avatarStyle: resolveStyle(profile.avatarStyle, profile.avatarSeed),
    joinedAt: profile.createdAt,
    postCount: counts.posts,
    likesReceived: counts.likes,
    mine: callerUid(request) === uid,
  };
  return reply({ profile: out });
}
