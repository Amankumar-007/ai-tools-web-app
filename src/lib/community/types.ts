/** Shapes shared by the community API and the pages (safe to import in the browser). */

export interface CommunityProfile {
  uid: string;
  displayName: string;
  bio: string;
  avatarStyle: string;
  avatarSeed: string;
  banned: boolean;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  uid: string;
  body: string;
  images: string[];
  createdAt: string;
  likeCount: number;
  commentCount: number;
  hidden: boolean;
}

export interface CommunityComment {
  id: string;
  postId: string;
  uid: string;
  body: string;
  createdAt: string;
}

export interface PublicAuthor {
  uid: string;
  displayName: string;
  avatarUrl: string;
  /** First line of the member's bio, shortened: shown under their name. */
  headline: string;
}

/** A hashtag as written in posts (letters, digits, _), without the #. */
export const TAG_PATTERN = /#([\p{L}\p{N}_]{2,40})/gu;

/** How many outside links a text has (anti-spam). */
export function linkCount(text: string): number {
  return (text.match(/https?:\/\//gi) ?? []).length + (text.match(/(^|[\s(])www\.[a-z0-9-]+\./gi) ?? []).length;
}

/** A ?tag= value made safe, or null. */
export function tagFrom(value: string | null | undefined): string | null {
  const t = (value ?? '').replace(/^#/, '').trim();
  return /^[\p{L}\p{N}_]{2,40}$/u.test(t) ? t : null;
}

/** Whether a post body has exactly this hashtag (not just one starting with it). */
export function hasTag(body: string, tag: string): boolean {
  const want = tag.toLowerCase();
  for (const m of body.matchAll(TAG_PATTERN)) if (m[1].toLowerCase() === want) return true;
  return false;
}

export interface TrendingTag { tag: string; posts: number }
export interface Creator extends PublicAuthor { posts: number; likes: number }

/** What the feed API returns for one post. */
export interface FeedPost {
  id: string;
  body: string;
  images: string[];
  createdAt: string;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  mine: boolean;
  author: PublicAuthor;
  hidden?: boolean;
}

export interface FeedComment {
  id: string;
  body: string;
  createdAt: string;
  mine: boolean;
  author: PublicAuthor;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  avatarStyle: string;
  joinedAt: string;
  postCount: number;
  likesReceived: number;
  mine: boolean;
}

export const LIMITS = {
  postChars: 2200,
  commentChars: 500,
  nameChars: 40,
  bioChars: 160,
  images: 4,
  /** Per image, after the browser has resized it. */
  imageBytes: 2 * 1024 * 1024,
  /** Whole request: stays under Vercel's 4.5 MB request cap. */
  requestBytes: 4_400_000,
  pageSize: 12,
  /** Anti-spam: outside links allowed in one post / one comment. */
  postLinks: 3,
  commentLinks: 1,
} as const;
