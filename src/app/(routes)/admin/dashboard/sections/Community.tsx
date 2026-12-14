'use client';

import { useState } from 'react';
import { EyeOff, Eye, Trash2, Ban, ShieldCheck, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button, fmtDate, Notice, Pill, postAction, riseItem, SectionHeader, Segmented, Stagger, timeAgo, useAdminData } from './ui';

interface Post { id: string; uid: string; body: string; images: string[]; createdAt: string; likeCount: number; commentCount: number; hidden: boolean; author: { uid: string; displayName: string; avatarUrl: string; banned: boolean } }
interface Member { uid: string; displayName: string; bio: string; avatarUrl: string; banned: boolean; createdAt: string }
interface Data { configured: boolean; store?: string; posts?: Post[]; members?: Member[]; next?: string | null }

export default function Community({ toast }: { toast: (msg: string) => void }) {
  const [view, setView] = useState<'posts' | 'hidden' | 'members' | 'banned'>('posts');
  const { data, error, loading, reload } = useAdminData<Data>(`/api/admin/community?view=${view}`);

  const act = async (body: Record<string, unknown>, done: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const r = await postAction('/api/admin/community', body);
    toast(r.ok ? done : r.error || 'Failed');
    if (r.ok) reload();
  };

  const tabs = [['posts', 'All posts'], ['hidden', 'Hidden'], ['members', 'Members'], ['banned', 'Banned']] as const;

  return (
    <div>
      <SectionHeader title="Community moderation" description="Hide or delete posts and ban members from posting. Banning also hides all of that member's posts." onRefresh={reload} loading={loading}>
        <Segmented id="community" value={view} onChange={setView} options={tabs.map(([value, label]) => ({ value, label }))} />
        <a href="/explore" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"><ExternalLink className="h-3.5 w-3.5" /> Open feed</a>
      </SectionHeader>
      {error && <Notice tone="error">{error}</Notice>}
      {data && !data.configured && <Notice tone="warn">The community store is not configured. Set SUPABASE_SERVICE_ROLE_KEY and run supabase-community.sql.</Notice>}
      {data?.store === 'dev-file' && <Notice tone="info">Local development store (.data/community-dev.json). Production uses Supabase.</Notice>}

      {(view === 'posts' || view === 'hidden') && (
        <Stagger key={`${view}-${data?.posts?.length ?? 0}`} className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {data?.posts?.length === 0 && <p className="text-sm text-slate-500">No posts.</p>}
          {data?.posts?.map((p) => (
            <motion.article layout variants={riseItem} whileHover={{ y: -3 }} key={p.id} className={`flex flex-col rounded-3xl border bg-white p-5 shadow-[0_12px_32px_-18px_rgba(16,24,40,0.18)] transition-shadow hover:shadow-[0_20px_40px_-18px_rgba(22,131,245,0.25)] ${p.hidden ? 'border-amber-300' : 'border-slate-200/70'}`}>
              <header className="mb-3 flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.author.avatarUrl && <img src={p.author.avatarUrl} alt="" width={32} height={32} className="h-8 w-8 rounded-full bg-slate-100" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{p.author.displayName} {p.author.banned && <Pill tone="red">banned</Pill>}</p>
                  <p className="text-[11px] text-slate-500" title={fmtDate(p.createdAt, true)}>{timeAgo(p.createdAt)} · {p.likeCount} likes · {p.commentCount} comments</p>
                </div>
                {p.hidden && <Pill tone="amber">Hidden</Pill>}
              </header>
              {p.body && <p className="mb-3 line-clamp-5 whitespace-pre-wrap break-words text-sm text-slate-700">{p.body}</p>}
              {p.images.length > 0 && (
                <div className="mb-3 grid grid-cols-4 gap-1.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {p.images.map((src) => <a key={src} href={src} target="_blank" rel="noopener noreferrer"><img src={src} alt="" className="aspect-square w-full rounded-lg object-cover" loading="lazy" /></a>)}
                </div>
              )}
              <footer className="mt-auto flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
                {p.hidden
                  ? <Button onClick={() => act({ action: 'unhide', postId: p.id }, 'Post visible again')}><Eye className="h-3.5 w-3.5" /> Unhide</Button>
                  : <Button onClick={() => act({ action: 'hide', postId: p.id }, 'Post hidden')}><EyeOff className="h-3.5 w-3.5" /> Hide</Button>}
                <Button tone="danger" onClick={() => act({ action: 'delete', postId: p.id }, 'Post deleted', 'Delete this post and its images for good?')}><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
                {p.author.banned
                  ? <Button onClick={() => act({ action: 'unban', uid: p.uid }, 'Member unbanned')}><ShieldCheck className="h-3.5 w-3.5" /> Unban</Button>
                  : <Button tone="danger" onClick={() => act({ action: 'ban', uid: p.uid }, 'Member banned', `Ban ${p.author.displayName}? They can no longer post, comment or like, and all their posts are hidden.`)}><Ban className="h-3.5 w-3.5" /> Ban author</Button>}
              </footer>
            </motion.article>
          ))}
        </Stagger>
      )}

      {(view === 'members' || view === 'banned') && (
        <Stagger key={`${view}-${data?.members?.length ?? 0}`} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data?.members?.length === 0 && <p className="text-sm text-slate-500">Nobody here.</p>}
          {data?.members?.map((m) => (
            <motion.div layout variants={riseItem} whileHover={{ y: -3 }} key={m.uid} className="flex items-center gap-3 rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_12px_32px_-18px_rgba(16,24,40,0.18)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.avatarUrl} alt="" width={40} height={40} className="h-10 w-10 rounded-full bg-slate-100" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{m.displayName}</p>
                <p className="truncate text-xs text-slate-500">{m.bio || 'No bio'} · joined {fmtDate(m.createdAt)}</p>
              </div>
              {m.banned
                ? <Button onClick={() => act({ action: 'unban', uid: m.uid }, 'Member unbanned')}>Unban</Button>
                : <Button tone="danger" onClick={() => act({ action: 'ban', uid: m.uid }, 'Member banned', `Ban ${m.displayName}?`)}>Ban</Button>}
            </motion.div>
          ))}
        </Stagger>
      )}
    </div>
  );
}
