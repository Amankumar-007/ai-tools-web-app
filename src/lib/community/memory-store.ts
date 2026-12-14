import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import { bucketByDay } from './days';
import type { CommunityStats, CommunityStore, ListPostsOptions } from './store';
import type { CommunityComment, CommunityPost, CommunityProfile } from './types';

/**
 * Local-development store: everything in .data/community-dev.json, images in .data/community-media/
 * (served by /api/community/media/[name]). Never used in production.
 */

interface Data {
  profiles: Record<string, CommunityProfile>;
  posts: CommunityPost[];
  likes: Record<string, string[]>;
  comments: CommunityComment[];
}

const DIR = path.join(process.cwd(), '.data');
const FILE = path.join(DIR, 'community-dev.json');
export const DEV_MEDIA_DIR = path.join(DIR, 'community-media');

export class MemoryCommunityStore implements CommunityStore {
  readonly kind = 'dev-file' as const;
  private data: Data;

  constructor() {
    try {
      this.data = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Data;
    } catch {
      this.data = { profiles: {}, posts: [], likes: {}, comments: [] };
    }
  }

  private save() {
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(this.data));
  }

  async getProfile(uid: string) { return this.data.profiles[uid] ?? null; }

  async createProfile(profile: CommunityProfile) {
    this.data.profiles[profile.uid] ??= profile;
    this.save();
    return this.data.profiles[profile.uid];
  }

  async updateProfile(uid: string, patch: Partial<CommunityProfile>) {
    const p = this.data.profiles[uid];
    if (!p) return null;
    Object.assign(p, patch);
    this.save();
    return p;
  }

  async getProfiles(uids: string[]) {
    return new Map(uids.filter((u) => this.data.profiles[u]).map((u) => [u, this.data.profiles[u]]));
  }

  async listProfiles(limit: number, bannedOnly = false) {
    return Object.values(this.data.profiles).filter((p) => !bannedOnly || p.banned).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
  }

  async setBanned(uid: string, banned: boolean) {
    if (this.data.profiles[uid]) this.data.profiles[uid].banned = banned;
    this.save();
  }

  async listPosts({ before, uid, includeHidden, limit, tag, since, sort }: ListPostsOptions) {
    const needle = tag ? `#${tag.toLowerCase()}` : null;
    return this.data.posts
      .filter((p) => (includeHidden || !p.hidden) && (!uid || p.uid === uid) && (!before || p.createdAt < before) && (!since || p.createdAt >= since) && (!needle || p.body.toLowerCase().includes(needle)))
      .sort((a, b) => (sort === 'top' ? b.likeCount - a.likeCount : 0) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((p) => ({ ...p }));
  }

  async getPost(id: string) {
    const p = this.data.posts.find((x) => x.id === id);
    return p ? { ...p } : null;
  }

  async createPost({ uid, body, images }: { uid: string; body: string; images: string[] }) {
    const post: CommunityPost = { id: crypto.randomUUID(), uid, body, images, createdAt: new Date().toISOString(), likeCount: 0, commentCount: 0, hidden: false };
    this.data.posts.push(post);
    this.save();
    return { ...post };
  }

  async deletePost(id: string) {
    this.data.posts = this.data.posts.filter((p) => p.id !== id);
    this.data.comments = this.data.comments.filter((c) => c.postId !== id);
    delete this.data.likes[id];
    this.save();
  }

  async setPostHidden(id: string, hidden: boolean) {
    const p = this.data.posts.find((x) => x.id === id);
    if (p) p.hidden = hidden;
    this.save();
  }

  async countPosts(uid: string) {
    const mine = this.data.posts.filter((p) => p.uid === uid && !p.hidden);
    return { posts: mine.length, likes: mine.reduce((n, p) => n + p.likeCount, 0) };
  }

  async toggleLike(postId: string, uid: string) {
    const post = this.data.posts.find((p) => p.id === postId);
    if (!post) return null;
    const list = (this.data.likes[postId] ??= []);
    const i = list.indexOf(uid);
    if (i >= 0) list.splice(i, 1); else list.push(uid);
    post.likeCount = list.length;
    this.save();
    return { liked: i < 0, likeCount: post.likeCount };
  }

  async likedBy(uid: string, postIds: string[]) {
    return new Set(postIds.filter((id) => this.data.likes[id]?.includes(uid)));
  }

  async listComments(postId: string, limit: number) {
    return this.data.comments.filter((c) => c.postId === postId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).slice(-limit);
  }

  async addComment({ postId, uid, body }: { postId: string; uid: string; body: string }) {
    const post = this.data.posts.find((p) => p.id === postId);
    if (!post) return null;
    const comment: CommunityComment = { id: crypto.randomUUID(), postId, uid, body, createdAt: new Date().toISOString() };
    this.data.comments.push(comment);
    post.commentCount += 1;
    this.save();
    return comment;
  }

  async getComment(id: string) { return this.data.comments.find((c) => c.id === id) ?? null; }

  async deleteComment(id: string) {
    const c = this.data.comments.find((x) => x.id === id);
    if (!c) return;
    this.data.comments = this.data.comments.filter((x) => x.id !== id);
    const post = this.data.posts.find((p) => p.id === c.postId);
    if (post) post.commentCount = Math.max(0, post.commentCount - 1);
    this.save();
  }

  async saveImage(name: string, bytes: Uint8Array) {
    fs.mkdirSync(DEV_MEDIA_DIR, { recursive: true });
    fs.writeFileSync(path.join(DEV_MEDIA_DIR, path.basename(name)), bytes);
    return `/api/community/media/${path.basename(name)}`;
  }

  async deleteImages(urls: string[]) {
    for (const url of urls) {
      const name = url.split('/').pop();
      if (name && /^[A-Za-z0-9_.-]+$/.test(name)) fs.rmSync(path.join(DEV_MEDIA_DIR, name), { force: true });
    }
  }

  async stats(): Promise<CommunityStats> {
    const today = new Date().toISOString().slice(0, 10);
    const profiles = Object.values(this.data.profiles);
    return {
      profiles: profiles.length,
      banned: profiles.filter((p) => p.banned).length,
      posts: this.data.posts.length,
      hiddenPosts: this.data.posts.filter((p) => p.hidden).length,
      postsToday: this.data.posts.filter((p) => p.createdAt.startsWith(today)).length,
      comments: this.data.comments.length,
      likes: Object.values(this.data.likes).reduce((n, l) => n + l.length, 0),
      postsPerDay: bucketByDay(this.data.posts.map((p) => p.createdAt)),
    };
  }
}
