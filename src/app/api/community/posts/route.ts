import { callerUid, cleanText, ensureProfile, isUuid, reencodeImage, reply, sniffImage, storeOr503, toFeedPosts } from '@/lib/community/server';
import { hasTag, linkCount, LIMITS, tagFrom } from '@/lib/community/types';

export const runtime = 'nodejs';

const TOP_DAYS = 14;
const TOP_LIMIT = 30;

/**
 * GET /api/community/posts?before=<iso>&uid=<author>&tag=<hashtag>&sort=top. Public.
 * Newest first, 12 at a time; sort=top is the 30 most-liked posts of the last 14 days (one page).
 */
export async function GET(request: Request) {
  const { store, error } = storeOr503();
  if (error) return error;
  const url = new URL(request.url);
  const before = url.searchParams.get('before');
  const uid = url.searchParams.get('uid');
  if (before && Number.isNaN(Date.parse(before))) return reply({ error: 'Bad cursor.' }, 400);
  if (uid && !isUuid(uid)) return reply({ error: 'Bad user.' }, 400);
  const rawTag = url.searchParams.get('tag');
  const tag = tagFrom(rawTag);
  if (rawTag && !tag) return reply({ error: 'Bad tag.' }, 400);
  const top = url.searchParams.get('sort') === 'top';
  try {
    const limit = top ? TOP_LIMIT : LIMITS.pageSize;
    const since = top ? new Date(Date.now() - TOP_DAYS * 86_400_000).toISOString() : null;
    const raw = await store.listPosts({ before: top ? null : before, uid, tag, since, sort: top ? 'top' : 'latest', limit });
    // The store matches a tag by prefix (#ai also finds #aitools); keep only exact matches.
    const posts = tag ? raw.filter((p) => hasTag(p.body, tag)) : raw;
    const feed = await toFeedPosts(store, posts, callerUid(request));
    return reply({ posts: feed, next: !top && raw.length === limit ? raw[raw.length - 1].createdAt : null });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return reply({ error: 'Could not load posts.' }, 500);
  }
}

/**
 * POST /api/community/posts (multipart): `body` text plus up to 4 `images`.
 * Signed-in, not banned. Every image is identified by its bytes, size-capped, and stored under a random name.
 */
export async function POST(request: Request) {
  const uid = callerUid(request);
  if (!uid) return reply({ error: 'Sign in to post.' }, 401);
  const { store, error } = storeOr503();
  if (error) return error;

  const declared = Number(request.headers.get('content-length'));
  if (!Number.isFinite(declared) || declared > LIMITS.requestBytes) return reply({ error: 'That post is too large. Use fewer or smaller images.' }, 413);
  if (!(request.headers.get('content-type') || '').startsWith('multipart/form-data')) return reply({ error: 'Send the post as a form.' }, 415);

  const profile = await ensureProfile(store, uid);
  if (profile.banned) return reply({ error: 'Your account cannot post right now.' }, 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return reply({ error: 'The post could not be read.' }, 400);
  }

  const body = cleanText(form.get('body'), LIMITS.postChars);
  const files = form.getAll('images').filter((f): f is File => typeof f === 'object' && f !== null && 'arrayBuffer' in f);
  if (files.length > LIMITS.images) return reply({ error: `Up to ${LIMITS.images} images per post.` }, 400);
  if (!body && files.length === 0) return reply({ error: 'Write something or add a photo.' }, 400);
  if (linkCount(body) > LIMITS.postLinks) return reply({ error: `Up to ${LIMITS.postLinks} links per post.` }, 400);
  // The same text twice in a row within 10 minutes is a double tap or a spam run.
  if (body && files.length === 0) {
    const [last] = await store.listPosts({ uid, includeHidden: true, limit: 1 });
    if (last && last.body === body && Date.now() - Date.parse(last.createdAt) < 10 * 60_000) return reply({ error: 'You just posted that.' }, 409);
  }

  const images: { bytes: Uint8Array; ext: string; type: string }[] = [];
  for (const file of files) {
    if (file.size === 0 || file.size > LIMITS.imageBytes) return reply({ error: 'Each image must be under 2 MB.' }, 413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!sniffImage(bytes)) return reply({ error: 'Only PNG, JPEG, WebP or GIF images can be posted.' }, 415);
    // Store our own fresh copy, never the uploaded file itself.
    const clean = await reencodeImage(bytes);
    if (!clean) return reply({ error: 'That image could not be read. Try another photo.' }, 415);
    if (clean.bytes.length > LIMITS.imageBytes * 2) return reply({ error: 'That image is too large.' }, 413);
    images.push(clean);
  }

  const saved: string[] = [];
  try {
    for (const img of images) {
      const name = `posts/${uid}/${crypto.randomUUID()}.${img.ext}`;
      saved.push(await store.saveImage(store.kind === 'dev-file' ? name.replace(/\//g, '_') : name, img.bytes, img.type));
    }
    const post = await store.createPost({ uid, body, images: saved });
    const [feed] = await toFeedPosts(store, [post], uid);
    return reply({ post: feed }, 201);
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    if (saved.length) await store.deleteImages(saved).catch(() => {});
    return reply({ error: 'Could not publish the post. Please try again.' }, 500);
  }
}
