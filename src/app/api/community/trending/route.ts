import { publicAuthor, reply, storeOr503 } from '@/lib/community/server';
import { TAG_PATTERN, type Creator, type TrendingTag } from '@/lib/community/types';

export const runtime = 'nodejs';

const WINDOW_DAYS = 30;
const SAMPLE = 300;

/**
 * GET /api/community/trending : the hashtags and members most active in the last 30 days. Public.
 * Worked out from the latest 300 visible posts, so it stays cheap however big the feed gets.
 */
export async function GET() {
  const { store, error } = storeOr503();
  if (error) return error;
  try {
    const since = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
    const posts = await store.listPosts({ since, limit: SAMPLE });

    const tagCount = new Map<string, { tag: string; posts: number }>();
    const byAuthor = new Map<string, { posts: number; likes: number }>();
    for (const p of posts) {
      const seen = new Set<string>();
      for (const m of p.body.matchAll(TAG_PATTERN)) {
        const key = m[1].toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        const t = tagCount.get(key) ?? { tag: m[1], posts: 0 };
        t.posts += 1;
        tagCount.set(key, t);
      }
      const a = byAuthor.get(p.uid) ?? { posts: 0, likes: 0 };
      a.posts += 1;
      a.likes += p.likeCount;
      byAuthor.set(p.uid, a);
    }

    const tags: TrendingTag[] = [...tagCount.values()].sort((x, y) => y.posts - x.posts || x.tag.localeCompare(y.tag)).slice(0, 8);
    const top = [...byAuthor.entries()].sort((x, y) => y[1].likes - x[1].likes || y[1].posts - x[1].posts).slice(0, 5);
    const profiles = await store.getProfiles(top.map(([uid]) => uid));
    const creators: Creator[] = top
      .filter(([uid]) => !profiles.get(uid)?.banned)
      .map(([uid, s]) => ({ ...publicAuthor(uid, profiles.get(uid)), ...s }));

    return reply({ tags, creators, windowDays: WINDOW_DAYS, sampled: posts.length });
  } catch (e) {
    console.error(e instanceof Error ? e.message : e);
    return reply({ error: 'Could not load trends.' }, 500);
  }
}
