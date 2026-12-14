import { callerUid, ensureProfile, isUuid, reply, storeOr503 } from '@/lib/community/server';

export const runtime = 'nodejs';

/** Toggle the caller's like on a post. Atomic in the database (community_toggle_like). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in to like posts.' }, 401);
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;
  const profile = await ensureProfile(store, uid);
  if (profile.banned) return reply({ error: 'Your account cannot do that right now.' }, 403);
  const post = await store.getPost(id);
  if (!post || post.hidden) return reply({ error: 'Not found.' }, 404);
  const result = await store.toggleLike(id, uid);
  if (!result) return reply({ error: 'Not found.' }, 404);
  return reply(result);
}
