import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';
import { bucketByDay } from './days';
import type { CommunityStats, CommunityStore, ListPostsOptions } from './store';
import type { CommunityComment, CommunityPost, CommunityProfile } from './types';

/** Supabase-backed store. Tables, RLS and functions come from supabase-community.sql. */

export const COMMUNITY_BUCKET = 'community';

type ProfileRow = { uid: string; display_name: string; bio: string | null; avatar_style: string; avatar_seed: string; banned: boolean; created_at: string };
type PostRow = { id: string; uid: string; body: string; images: string[] | null; created_at: string; like_count: number; comment_count: number; hidden: boolean };
type CommentRow = { id: string; post_id: string; uid: string; body: string; created_at: string };

const PROFILE_COLS = 'uid, display_name, bio, avatar_style, avatar_seed, banned, created_at';
const POST_COLS = 'id, uid, body, images, created_at, like_count, comment_count, hidden';

const toProfile = (r: ProfileRow): CommunityProfile => ({ uid: r.uid, displayName: r.display_name, bio: r.bio ?? '', avatarStyle: r.avatar_style, avatarSeed: r.avatar_seed, banned: r.banned, createdAt: r.created_at });
const toPost = (r: PostRow): CommunityPost => ({ id: r.id, uid: r.uid, body: r.body, images: Array.isArray(r.images) ? r.images : [], createdAt: r.created_at, likeCount: r.like_count, commentCount: r.comment_count, hidden: r.hidden });
const toComment = (r: CommentRow): CommunityComment => ({ id: r.id, postId: r.post_id, uid: r.uid, body: r.body, createdAt: r.created_at });

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`[community] ${result.error.message}`);
  return result.data;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SupabaseCommunityStore implements CommunityStore {
  readonly kind = 'supabase' as const;
  constructor(private db: SupabaseClient) {}

  async getProfile(uid: string) {
    const data = check(await this.db.from('community_profiles').select(PROFILE_COLS).eq('uid', uid).maybeSingle());
    return data ? toProfile(data as ProfileRow) : null;
  }

  async createProfile(p: CommunityProfile) {
    const row = { uid: p.uid, display_name: p.displayName, bio: p.bio, avatar_style: p.avatarStyle, avatar_seed: p.avatarSeed };
    check(await this.db.from('community_profiles').upsert(row, { onConflict: 'uid', ignoreDuplicates: true }));
    return (await this.getProfile(p.uid)) ?? p;
  }

  async updateProfile(uid: string, patch: Partial<CommunityProfile>) {
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.bio !== undefined) row.bio = patch.bio;
    if (patch.avatarStyle !== undefined) row.avatar_style = patch.avatarStyle;
    if (patch.avatarSeed !== undefined) row.avatar_seed = patch.avatarSeed;
    const data = check(await this.db.from('community_profiles').update(row).eq('uid', uid).select(PROFILE_COLS).maybeSingle());
    return data ? toProfile(data as ProfileRow) : null;
  }

  async getProfiles(uids: string[]) {
    const unique = [...new Set(uids)].filter((u) => UUID.test(u));
    if (unique.length === 0) return new Map<string, CommunityProfile>();
    const data = check(await this.db.from('community_profiles').select(PROFILE_COLS).in('uid', unique)) as ProfileRow[];
    return new Map(data.map((r) => [r.uid, toProfile(r)]));
  }

  async listProfiles(limit: number, bannedOnly = false) {
    let q = this.db.from('community_profiles').select(PROFILE_COLS).order('created_at', { ascending: false }).limit(limit);
    if (bannedOnly) q = q.eq('banned', true);
    return (check(await q) as ProfileRow[]).map(toProfile);
  }

  async setBanned(uid: string, banned: boolean) {
    check(await this.db.from('community_profiles').update({ banned, updated_at: new Date().toISOString() }).eq('uid', uid));
  }

  async listPosts({ before, uid, includeHidden, limit, tag, since, sort }: ListPostsOptions) {
    let q = this.db.from('community_posts').select(POST_COLS);
    q = sort === 'top' ? q.order('like_count', { ascending: false }).order('created_at', { ascending: false }) : q.order('created_at', { ascending: false });
    q = q.limit(limit);
    if (!includeHidden) q = q.eq('hidden', false);
    if (uid) q = q.eq('uid', uid);
    if (before) q = q.lt('created_at', before);
    if (since) q = q.gte('created_at', since);
    // Tags are letters, digits and _ only (tagFrom); _ is a LIKE wildcard, so it is escaped.
    if (tag) q = q.ilike('body', `%#${tag.replace(/_/g, '\\_')}%`);
    return (check(await q) as PostRow[]).map(toPost);
  }

  async getPost(id: string) {
    if (!UUID.test(id)) return null;
    const data = check(await this.db.from('community_posts').select(POST_COLS).eq('id', id).maybeSingle());
    return data ? toPost(data as PostRow) : null;
  }

  async createPost(input: { uid: string; body: string; images: string[] }) {
    const data = check(await this.db.from('community_posts').insert({ uid: input.uid, body: input.body, images: input.images }).select(POST_COLS).single());
    return toPost(data as PostRow);
  }

  async deletePost(id: string) {
    check(await this.db.from('community_posts').delete().eq('id', id));
  }

  async setPostHidden(id: string, hidden: boolean) {
    check(await this.db.from('community_posts').update({ hidden }).eq('id', id));
  }

  async countPosts(uid: string) {
    const data = check(await this.db.from('community_posts').select('like_count').eq('uid', uid).eq('hidden', false).limit(5000)) as { like_count: number }[];
    return { posts: data.length, likes: data.reduce((n, r) => n + (r.like_count || 0), 0) };
  }

  async toggleLike(postId: string, uid: string) {
    if (!UUID.test(postId)) return null;
    const { data, error } = await this.db.rpc('community_toggle_like', { p_post: postId, p_uid: uid });
    if (error) {
      if (error.code === '23503' || error.code === 'P0002') return null; // post gone
      throw new Error(`[community] ${error.message}`);
    }
    const r = data as { liked?: boolean; likeCount?: number } | null;
    return r ? { liked: Boolean(r.liked), likeCount: Number(r.likeCount) || 0 } : null;
  }

  async likedBy(uid: string, postIds: string[]) {
    const ids = postIds.filter((id) => UUID.test(id));
    if (ids.length === 0) return new Set<string>();
    const data = check(await this.db.from('community_likes').select('post_id').eq('uid', uid).in('post_id', ids)) as { post_id: string }[];
    return new Set(data.map((r) => r.post_id));
  }

  async listComments(postId: string, limit: number) {
    if (!UUID.test(postId)) return [];
    const data = check(await this.db.from('community_comments').select('id, post_id, uid, body, created_at').eq('post_id', postId).order('created_at', { ascending: false }).limit(limit)) as CommentRow[];
    return data.map(toComment).reverse();
  }

  async addComment(input: { postId: string; uid: string; body: string }) {
    if (!UUID.test(input.postId)) return null;
    const { data, error } = await this.db.from('community_comments').insert({ post_id: input.postId, uid: input.uid, body: input.body }).select('id, post_id, uid, body, created_at').single();
    if (error) {
      if (error.code === '23503') return null;
      throw new Error(`[community] ${error.message}`);
    }
    return toComment(data as CommentRow);
  }

  async getComment(id: string) {
    if (!UUID.test(id)) return null;
    const data = check(await this.db.from('community_comments').select('id, post_id, uid, body, created_at').eq('id', id).maybeSingle());
    return data ? toComment(data as CommentRow) : null;
  }

  async deleteComment(id: string) {
    check(await this.db.from('community_comments').delete().eq('id', id));
  }

  async saveImage(name: string, bytes: Uint8Array, contentType: string) {
    const { error } = await this.db.storage.from(COMMUNITY_BUCKET).upload(name, bytes, { contentType, upsert: false, cacheControl: '31536000' });
    if (error) throw new Error(`[community] image upload failed: ${error.message}`);
    return this.db.storage.from(COMMUNITY_BUCKET).getPublicUrl(name).data.publicUrl;
  }

  async deleteImages(urls: string[]) {
    const marker = `/object/public/${COMMUNITY_BUCKET}/`;
    const paths = urls.map((u) => (u.includes(marker) ? decodeURIComponent(u.slice(u.indexOf(marker) + marker.length)) : null)).filter((p): p is string => Boolean(p));
    if (paths.length) {
      const { error } = await this.db.storage.from(COMMUNITY_BUCKET).remove(paths);
      if (error) console.error('[community] could not delete images:', error.message);
    }
  }

  async stats(): Promise<CommunityStats> {
    const head = { count: 'exact' as const, head: true };
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    const today = new Date().toISOString().slice(0, 10);
    const [profiles, banned, posts, hidden, todayPosts, comments, likes, recent] = await Promise.all([
      this.db.from('community_profiles').select('uid', head),
      this.db.from('community_profiles').select('uid', head).eq('banned', true),
      this.db.from('community_posts').select('id', head),
      this.db.from('community_posts').select('id', head).eq('hidden', true),
      this.db.from('community_posts').select('id', head).gte('created_at', `${today}T00:00:00Z`),
      this.db.from('community_comments').select('id', head),
      this.db.from('community_likes').select('post_id', head),
      this.db.from('community_posts').select('created_at').gte('created_at', since).limit(10000),
    ]);
    for (const r of [profiles, posts]) if (r.error) throw new Error(`[community] ${r.error.message}`);
    return {
      profiles: profiles.count ?? 0,
      banned: banned.count ?? 0,
      posts: posts.count ?? 0,
      hiddenPosts: hidden.count ?? 0,
      postsToday: todayPosts.count ?? 0,
      comments: comments.count ?? 0,
      likes: likes.count ?? 0,
      postsPerDay: bucketByDay(((recent.data ?? []) as { created_at: string }[]).map((r) => r.created_at)),
    };
  }
}
