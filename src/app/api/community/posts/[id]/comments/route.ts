import { callerUid, cleanText, ensureProfile, isUuid, publicAuthor, reply, storeOr503 } from '@/lib/community/server';
import { linkCount, LIMITS, type FeedComment } from '@/lib/community/types';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

/** The latest 50 comments on a post, oldest first. Public. */
export async function GET(request: Request, { params }: Ctx) {
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;
  const post = await store.getPost(id);
  if (!post || post.hidden) return reply({ error: 'Not found.' }, 404);
  const viewer = callerUid(request);
  const comments = await store.listComments(id, 50);
  const profiles = await store.getProfiles(comments.map((c) => c.uid));
  const out: FeedComment[] = comments.map((c) => ({ id: c.id, body: c.body, createdAt: c.createdAt, mine: viewer === c.uid || viewer === post.uid, author: publicAuthor(c.uid, profiles.get(c.uid)) }));
  return reply({ comments: out });
}

export async function POST(request: Request, { params }: Ctx) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in to comment.' }, 401);
  const { id } = await params;
  if (!isUuid(id)) return reply({ error: 'Not found.' }, 404);
  const { store, error } = storeOr503();
  if (error) return error;

  let raw: unknown;
  try { raw = await request.json(); } catch { return reply({ error: 'Bad request.' }, 400); }
  const body = cleanText((raw as { body?: unknown } | null)?.body, LIMITS.commentChars);
  if (!body) return reply({ error: 'Write a comment first.' }, 400);
  if (linkCount(body) > LIMITS.commentLinks) return reply({ error: `Up to ${LIMITS.commentLinks} link per comment.` }, 400);

  const profile = await ensureProfile(store, uid);
  if (profile.banned) return reply({ error: 'Your account cannot comment right now.' }, 403);
  const post = await store.getPost(id);
  if (!post || post.hidden) return reply({ error: 'Not found.' }, 404);
  const comment = await store.addComment({ postId: id, uid, body });
  if (!comment) return reply({ error: 'Not found.' }, 404);
  const out: FeedComment = { id: comment.id, body: comment.body, createdAt: comment.createdAt, mine: true, author: publicAuthor(uid, profile) };
  return reply({ comment: out }, 201);
}
