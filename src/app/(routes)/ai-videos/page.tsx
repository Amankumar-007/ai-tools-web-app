'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Clock3, Play, Search, X } from 'lucide-react';
import ToolPageNavbar from '@/components/ToolPageNavbar';
import {
  chipClass, chipCount, chipRow, EmptyState, fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, secondaryButton, SectionHeading, stickyBar, surface,
} from '@/components/ui/page-chrome';
import videoData from '../../../../public/data/ai-videos.json';

interface Video {
  videoId: string;
  title: string;
  author: string;
  category: string;
  duration: string;
  thumbnail: string;
}

const PAGE_SIZE = 24;
const catalog = videoData as Video[];
const categories = ['All', ...new Set(catalog.map((video) => video.category))];
const categoryCounts = Object.fromEntries(categories.map((item) => [item, item === 'All' ? catalog.length : catalog.filter((video) => video.category === item).length]));

// Mix topics on the main view while preserving search order within each category.
const mixedCatalog = (() => {
  const groups = categories.slice(1).map((category) => catalog.filter((video) => video.category === category));
  const mixed: Video[] = [];
  for (let index = 0; mixed.length < catalog.length; index++) {
    for (const group of groups) if (group[index]) mixed.push(group[index]);
  }
  return mixed;
})();

function durationSeconds(value: string) {
  return value.split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

export default function AIVideosPage() {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [duration, setDuration] = useState('Any length');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<Video | null>(null);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return mixedCatalog.filter((video) => {
      if (category !== 'All' && video.category !== category) return false;
      if (search && !`${video.title} ${video.author} ${video.category}`.toLowerCase().includes(search)) return false;
      const seconds = durationSeconds(video.duration);
      if (duration === 'Under 10 min' && seconds >= 600) return false;
      if (duration === '10–30 min' && (seconds < 600 || seconds > 1800)) return false;
      if (duration === 'Over 30 min' && seconds <= 1800) return false;
      return true;
    });
  }, [category, query, duration]);

  useEffect(() => {
    if (!selected) return;
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelected(null); };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onEscape);
    return () => { document.body.style.overflow = previous; window.removeEventListener('keydown', onEscape); };
  }, [selected]);

  const chooseCategory = (value: string) => { setCategory(value); setVisibleCount(PAGE_SIZE); };
  const clearFilters = () => { setQuery(''); setCategory('All'); setDuration('Any length'); setVisibleCount(PAGE_SIZE); };

  const filtersOn = Boolean(query || category !== 'All' || duration !== 'Any length');

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">
        <header className="max-w-3xl">
          <HeroPill>Watch and learn · {catalog.length.toLocaleString()} videos</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            AI videos <span className={gradientText}>for every skill level.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Explore {catalog.length.toLocaleString()} videos across {categories.length - 1} topics. Find a quick walkthrough, a practical tutorial, or a deeper course on the tools you want to learn.
          </p>
        </header>

        <section aria-label="Find videos" className={`${stickyBar} mt-12`}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
              <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setVisibleCount(PAGE_SIZE); }} placeholder="Search videos, creators, or topics" aria-label="Search AI videos" className={`${fieldClass} pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden`} />
              {query && <button type="button" onClick={() => { setQuery(''); setVisibleCount(PAGE_SIZE); }} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"><X className="h-4 w-4" /></button>}
            </div>
            <label className="relative sm:w-48">
              <Clock3 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
              <span className="sr-only">Video length</span>
              <select value={duration} onChange={(event) => { setDuration(event.target.value); setVisibleCount(PAGE_SIZE); }} className={`${fieldClass} cursor-pointer pl-10 dark:[color-scheme:dark]`}>
                {['Any length', 'Under 10 min', '10–30 min', 'Over 30 min'].map((value) => <option key={value} value={value}>{value}</option>)}
              </select>
            </label>
          </div>
          <div className={`${chipRow} mt-2.5`} role="group" aria-label="Video categories">
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => chooseCategory(item)} aria-pressed={category === item} className={chipClass(category === item)}>
                {item} <span className={chipCount(category === item)}>{categoryCounts[item]}</span>
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="video-results">
          <SectionHeading
            eyebrow={category === 'All' ? 'Browse the library' : 'Topic'}
            id="video-results"
            title={category === 'All' ? 'Explore videos' : `${category} videos`}
            aside={<span className="flex items-center gap-3">{filtered.length.toLocaleString()} {filtered.length === 1 ? 'video' : 'videos'} found{filtersOn && <button type="button" onClick={clearFilters} className="font-semibold text-orange-600 hover:underline dark:text-orange-400">Clear filters</button>}</span>}
          />
          {filtered.length ? <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.slice(0, visibleCount).map((video) => (
                <button key={video.videoId} type="button" onClick={() => setSelected(video)} aria-label={`Play ${video.title}`}
                  className={`${surface} group overflow-hidden text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_12px_40px_-16px_rgba(0,0,0,0.18)] dark:hover:border-white/15 dark:hover:bg-white/[0.04]`}>
                  <div className="relative m-2 aspect-video overflow-hidden rounded-2xl bg-zinc-200 dark:bg-white/[0.05]">
                    <img src={video.thumbnail} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" onError={(event) => {
                      if (event.currentTarget.src.endsWith('/mqdefault.jpg')) event.currentTarget.style.display = 'none';
                      else event.currentTarget.src = `https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`;
                    }} />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white backdrop-blur">{video.duration}</span>
                    <span className="absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-white/95 text-zinc-950 opacity-0 shadow-lg transition-all duration-200 group-hover:scale-100 group-hover:opacity-100"><Play size={17} fill="currentColor" className="ml-0.5" /></span>
                  </div>
                  <div className="px-4 pb-4 pt-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">{video.category}</span>
                    <h3 className="mt-1.5 line-clamp-2 min-h-[2.75rem] text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-100">{video.title}</h3>
                    <p className="mt-3 truncate border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400">{video.author}</p>
                  </div>
                </button>
              ))}
            </div>
            {visibleCount < filtered.length && <div className="mt-10 flex justify-center"><button type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} className={secondaryButton}>Show more videos</button></div>}
          </> : <EmptyState title="No videos found" hint="Try another search, topic, or length." action={<button type="button" onClick={clearFilters} className={secondaryButton}>Clear filters</button>} />}
        </section>
      </main>

      {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-8" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
        <div role="dialog" aria-modal="true" aria-label={selected.title} className="w-full max-w-5xl overflow-hidden rounded-3xl border border-zinc-200/80 bg-white shadow-2xl dark:border-white/10 dark:bg-zinc-900">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">{selected.title}</p><p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{selected.author} · {selected.duration}</p></div>
            <button type="button" onClick={() => setSelected(null)} aria-label="Close video" className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"><X size={20} /></button>
          </div>
          <div className="aspect-video bg-black"><iframe src={`https://www.youtube-nocookie.com/embed/${selected.videoId}?autoplay=1&rel=0`} title={selected.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>
          <a href={`https://www.youtube.com/watch?v=${selected.videoId}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-end gap-1 px-5 py-3 text-sm font-medium text-orange-600 hover:underline dark:text-orange-400">Open on YouTube <ArrowUpRight size={14} /></a>
        </div>
      </div>}
    </div>
  );
}
