import { callerUid, isUuid, reply, storeOr503, toFeedPosts } from '@/lib/community/server';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

/** One post (public, unless hidden by a moderator). */
export async function GET(request: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;
  const post = await store.getPost(id);
  if (!post || post.hidden) return reply({ error: 'Not found.' }, 404);
  const [feed] = await toFeedPosts(store, [post], callerUid(request));
  return reply({ post: feed });
}

/** Authors can delete their own post (its images go with it). */
export async function DELETE(request: Request, { params }: Ctx) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in first.' }, 401);
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;
  const post = await store.getPost(id);
  if (!post) return reply({ error: 'Not found.' }, 404);
  if (post.uid !== uid) return reply({ error: 'You can only delete your own posts.' }, 403);
  await store.deletePost(id);
  await store.deleteImages(post.images).catch(() => {});
  return reply({ ok: true });
}
