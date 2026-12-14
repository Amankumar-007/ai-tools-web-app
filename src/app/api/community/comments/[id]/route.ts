import { callerUid, isUuid, reply, storeOr503 } from '@/lib/community/server';

export const runtime = 'nodejs';

/** A comment can be deleted by whoever wrote it, or by the author of the post it is on. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in first.' }, 401);
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;
  const comment = await store.getComment(id);
  if (!comment) return reply({ error: 'Not found.' }, 404);
  if (comment.uid !== uid) {
    const post = await store.getPost(comment.postId);
    if (!post || post.uid !== uid) return reply({ error: 'You cannot delete this comment.' }, 403);
  }
  await store.deleteComment(id);
  return reply({ ok: true });
}
