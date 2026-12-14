import { adminContext, ok, readBody, UUID } from '@/lib/admin/guard';
import { avatarUrl } from '@/lib/community/avatar';
import { getCommunityStore } from '@/lib/community/store';

export const runtime = 'nodejs';

/** GET ?view=posts|hidden|banned&before= : posts for moderation (hidden ones included) or banned members. */
export async function GET(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const store = getCommunityStore();
  if (!store) return ok({ configured: false, posts: [], members: [] });
  const url = new URL(request.url);
  const view = url.searchParams.get('view') || 'posts';
  const before = url.searchParams.get('before');
  try {
    if (view === 'members' || view === 'banned') {
      const profiles = await store.listProfiles(500, view === 'banned');
      return ok({ configured: true, store: store.kind, members: profiles.map((p) => ({ ...p, avatarUrl: avatarUrl(p.avatarStyle, p.avatarSeed) })) });
    }
    let posts = await store.listPosts({ before: before && !Number.isNaN(Date.parse(before)) ? before : null, includeHidden: true, limit: 40 });
    if (view === 'hidden') posts = posts.filter((p) => p.hidden);
    const profiles = await store.getProfiles(posts.map((p) => p.uid));
    return ok({
      configured: true,
      store: store.kind,
      posts: posts.map((p) => {
        const a = profiles.get(p.uid);
        return { ...p, author: { uid: p.uid, displayName: a?.displayName ?? 'Member', avatarUrl: a ? avatarUrl(a.avatarStyle, a.avatarSeed) : '', banned: a?.banned ?? false } };
      }),
      next: posts.length === 40 ? posts[posts.length - 1].createdAt : null,
    });
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Could not load the feed.' }, 500);
  }
}

/** POST { action: hide|unhide|delete, postId } or { action: ban|unban, uid } */
export async function POST(request: Request) {
  const ctx = await adminContext(request);
  if (ctx.denied) return ctx.denied;
  const store = getCommunityStore();
  if (!store) return ok({ error: 'The community store is not configured.' }, 503);
  const body = await readBody(request);
  const action = String(body?.action || '');
  try {
    if (action === 'ban' || action === 'unban') {
      const uid = String(body?.uid || '');
      if (!UUID.test(uid)) return ok({ error: 'Bad member.' }, 400);
      const profile = await store.getProfile(uid);
      if (!profile) return ok({ error: 'Member not found.' }, 404);
      await store.setBanned(uid, action === 'ban');
      // Banning also hides everything they posted, so it disappears from the feed at once.
      if (action === 'ban') {
        const theirs = await store.listPosts({ uid, includeHidden: true, limit: 1000 });
        await Promise.all(theirs.filter((p) => !p.hidden).map((p) => store.setPostHidden(p.id, true)));
      }
      await ctx.log(`community.${action}`, uid, { name: profile.displayName });
      return ok({ ok: true });
    }
    const postId = String(body?.postId || '');
    if (!UUID.test(postId)) return ok({ error: 'Bad post.' }, 400);
    const post = await store.getPost(postId);
    if (!post) return ok({ error: 'Post not found.' }, 404);
    if (action === 'hide' || action === 'unhide') await store.setPostHidden(postId, action === 'hide');
    else if (action === 'delete') {
      await store.deletePost(postId);
      await store.deleteImages(post.images).catch(() => {});
    } else return ok({ error: 'Unknown action.' }, 400);
    await ctx.log(`community.post.${action}`, postId, { author: post.uid, excerpt: post.body.slice(0, 80) });
    return ok({ ok: true });
  } catch (e) {
    return ok({ error: e instanceof Error ? e.message : 'Action failed.' }, 500);
  }
}
