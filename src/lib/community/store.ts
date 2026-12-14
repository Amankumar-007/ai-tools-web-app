import 'server-only';

import { devFallbackAllowed, serviceDb } from '@/lib/admin/service-db';
import { MemoryCommunityStore } from './memory-store';
import { SupabaseCommunityStore } from './supabase-store';
import type { CommunityComment, CommunityPost, CommunityProfile } from './types';

export interface ListPostsOptions {
  /** ISO time: only posts created before it (for "load more"). */
  before?: string | null;
  uid?: string | null;
  includeHidden?: boolean;
  /** A hashtag without the #, already checked by tagFrom(). Matches by prefix; callers filter exactly. */
  tag?: string | null;
  /** ISO time: only posts created after it. */
  since?: string | null;
  /** 'top' = most liked first. Default newest first. */
  sort?: 'latest' | 'top';
  limit: number;
}

export interface CommunityStats {
  profiles: number;
  banned: number;
  posts: number;
  hiddenPosts: number;
  postsToday: number;
  comments: number;
  likes: number;
  /** Posts per day for the last 30 days, oldest first. */
  postsPerDay: { day: string; count: number }[];
}

/** Everything the feed needs from storage. Supabase in production, a JSON file in local development. */
export interface CommunityStore {
  readonly kind: 'supabase' | 'dev-file';
  getProfile(uid: string): Promise<CommunityProfile | null>;
  createProfile(profile: CommunityProfile): Promise<CommunityProfile>;
  updateProfile(uid: string, patch: Partial<Pick<CommunityProfile, 'displayName' | 'bio' | 'avatarStyle' | 'avatarSeed'>>): Promise<CommunityProfile | null>;
  getProfiles(uids: string[]): Promise<Map<string, CommunityProfile>>;
  listProfiles(limit: number, bannedOnly?: boolean): Promise<CommunityProfile[]>;
  setBanned(uid: string, banned: boolean): Promise<void>;

  listPosts(options: ListPostsOptions): Promise<CommunityPost[]>;
  getPost(id: string): Promise<CommunityPost | null>;
  createPost(input: { uid: string; body: string; images: string[] }): Promise<CommunityPost>;
  deletePost(id: string): Promise<void>;
  setPostHidden(id: string, hidden: boolean): Promise<void>;
  countPosts(uid: string): Promise<{ posts: number; likes: number }>;

  toggleLike(postId: string, uid: string): Promise<{ liked: boolean; likeCount: number } | null>;
  likedBy(uid: string, postIds: string[]): Promise<Set<string>>;

  listComments(postId: string, limit: number): Promise<CommunityComment[]>;
  addComment(input: { postId: string; uid: string; body: string }): Promise<CommunityComment | null>;
  getComment(id: string): Promise<CommunityComment | null>;
  deleteComment(id: string): Promise<void>;

  saveImage(name: string, bytes: Uint8Array, contentType: string): Promise<string>;
  deleteImages(urls: string[]): Promise<void>;

  stats(): Promise<CommunityStats>;
}

const g = globalThis as unknown as { __tomatoCommunity?: CommunityStore | null };

export function getCommunityStore(): CommunityStore | null {
  if (g.__tomatoCommunity !== undefined) return g.__tomatoCommunity;
  const db = serviceDb();
  g.__tomatoCommunity = db ? new SupabaseCommunityStore(db) : devFallbackAllowed() ? new MemoryCommunityStore() : null;
  return g.__tomatoCommunity;
}

export { lastDays, bucketByDay } from './days';
