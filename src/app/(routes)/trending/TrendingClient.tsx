"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  GitFork,
  Github,
  Globe,
  Newspaper,
  Star,
  TrendingUp,
  Zap,
} from 'lucide-react';
import Link from '@/components/PageTransitionLink';
import { usePageRouter } from '@/components/PageTransition';
import React, { useEffect, useMemo, useState } from 'react';
import MainNavbar from '@/components/MainNavbar';
import { gradientText, HeroPill, PageBackdrop, pageShell, SectionHeading, surface } from '@/components/ui/page-chrome';
import { getCurrentUser, signOut, User } from "@/lib/supabase";

// --- TYPES ---
interface Tool {
  rank: number;
  id: string;
  name: string;
  category: string;
  website: string;
  growth: string;
  trendScore: number;
  utilityScore: number;
  description: string;
  graphData: number[];
}

interface NewsItem {
  id: number;
  title: string;
  link: string;
  source: string;
  pubDate: string;
  tag: string;
  image: string | null;
  snippet: string;
}

interface Repo {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  ownerAvatar: string;
  description: string;
  url: string;
  stars: number;
  forks: number;
  language: string | null;
}

interface TrendingClientProps {
  initialTools: Tool[];
  initialNews: NewsItem[];
  initialRepos: Repo[];
  totalRepoCount: number;
  lastUpdated: string;
}

const FILTERS = ['All', 'Dev', 'IDE', 'Creative', 'Productivity'];

// The colours GitHub uses for the most common languages, so the dots look familiar.
const LANG_COLORS: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#f1e05a', Python: '#3572A5', Rust: '#dea584', Go: '#00ADD8', Java: '#b07219',
  'C++': '#f34b7d', C: '#555555', 'C#': '#178600', Swift: '#F05138', Kotlin: '#A97BFF', Ruby: '#701516', PHP: '#4F5D95',
  Shell: '#89e051', HTML: '#e34c26', CSS: '#563d7c', Vue: '#41b883', Dart: '#00B4AB', 'Jupyter Notebook': '#DA5B0B', Zig: '#ec915c',
};

function formatCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
}

export default function TrendingClient({ initialTools, initialNews, initialRepos, totalRepoCount, lastUpdated }: TrendingClientProps) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [user, setUser] = useState<User | null>(null);
  const router = usePageRouter();

  useEffect(() => { getCurrentUser().then(setUser); }, []);

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
    router.push("/");
  };

  const handleProtectedLink = (e: React.MouseEvent, href: string) => {
    e.preventDefault();
    router.push(user ? href : `/login?redirect=${encodeURIComponent(href)}`);
  };

  const tools = useMemo(() => (activeFilter === 'All' ? initialTools : initialTools.filter((t) => t.category === activeFilter)), [activeFilter, initialTools]);
  const filterCounts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f, f === 'All' ? initialTools.length : initialTools.filter((t) => t.category === f).length])), [initialTools]);
  const maxScore = useMemo(() => Math.max(1, ...initialTools.map((t) => t.trendScore)), [initialTools]);

  const [live, setLive] = useState(false);
  useEffect(() => { setLive(true); }, []);

  const formatTimeAgo = (dateStr: string) => {
    try {
      const pubDate = new Date(dateStr);
      if (isNaN(pubDate.getTime())) return "Recently";
      // The same text on the server and on the first browser render, whatever their clocks and time zones.
      if (!live) return pubDate.toISOString().slice(0, 10);
      const diffInHours = Math.floor((Date.now() - pubDate.getTime()) / 3600000);
      if (diffInHours < 1) return `Just now`;
      if (diffInHours < 24) return `${diffInHours}h ago`;
      return `${Math.floor(diffInHours / 24)}d ago`;
    } catch {
      return "Recently";
    }
  };

  const jump = [
    { id: 'news', label: 'AI news', count: initialNews?.length ?? 0, icon: Newspaper },
    { id: 'repos', label: 'GitHub repos', count: totalRepoCount, icon: Github },
    { id: 'tools', label: 'Trending tools', count: initialTools.length, icon: Zap },
  ];

  const lead = initialNews?.[0];

  return (
    <div className={pageShell}>
      <MainNavbar user={user} onSignOut={handleSignOut} onProtectedLink={handleProtectedLink} />
      <PageBackdrop />

      <main className="relative mx-auto max-w-6xl px-5 pb-24 pt-32 sm:pt-36">

        {/* HERO */}
        <header className="max-w-3xl">
          <HeroPill dot="bg-emerald-500">Live · updated {formatTimeAgo(lastUpdated)}</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            Trending AI tools <span className={gradientText}>&amp; news.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            Recent developer activity, community discussions, and AI news in one place.
          </p>
          <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">
            {jump.map(({ id, label, count, icon: Icon }) => (
              <a key={id} href={`#${id}`} className="inline-flex items-center gap-2 rounded-full border border-zinc-200/80 bg-white/80 px-3.5 py-1.5 text-sm text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/10 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">
                <Icon className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
                {label}
                <span className="text-xs tabular-nums text-zinc-400 dark:text-zinc-500">{count}</span>
              </a>
            ))}
          </nav>
        </header>

        {/* NEWS SECTION */}
        <section id="news" className="mt-20 scroll-mt-28" aria-labelledby="news-heading">
          <SectionHeading
            eyebrow="Latest intelligence"
            id="news-heading"
            title="AI news"
            aside={<a href="https://techcrunch.com/category/artificial-intelligence/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium transition-colors hover:text-zinc-900 dark:hover:text-white">Source: TechCrunch <ArrowUpRight className="h-3.5 w-3.5" /></a>}
          />

          {lead ? (
            <>
              <div className="grid gap-4 lg:grid-cols-3">
                {/* Featured story */}
                <a href={lead.link} target="_blank" rel="noopener noreferrer" className={`${surface} group flex flex-col overflow-hidden transition-colors hover:border-zinc-300 sm:flex-row lg:col-span-2 dark:hover:border-white/[0.14]`}>
                  <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-zinc-100 sm:aspect-auto sm:w-1/2 dark:bg-white/[0.04]">
                    {lead.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={lead.image}
                        alt={lead.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                      />
                    ) : (
                      <div className="flex h-full min-h-[200px] w-full items-center justify-center"><Globe className="h-7 w-7 text-zinc-400" /></div>
                    )}
                  </div>
                  <div className="flex flex-col justify-center p-6 sm:p-7">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="rounded-full bg-orange-500/10 px-2 py-0.5 font-medium text-orange-700 dark:text-orange-300">Top story</span>
                      <span>{lead.source}</span>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {formatTimeAgo(lead.pubDate)}</span>
                    </div>
                    <h3 className="mt-3 text-xl font-semibold leading-snug tracking-tight transition-colors group-hover:text-orange-600 sm:text-2xl dark:group-hover:text-orange-400">
                      {lead.title}
                    </h3>
                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{lead.snippet}</p>
                  </div>
                </a>

                {/* Side stories */}
                <div className={`${surface} flex flex-col divide-y divide-zinc-200/80 dark:divide-white/[0.06]`}>
                  {initialNews.slice(1, 4).map((news) => (
                    <a href={news.link} target="_blank" rel="noopener noreferrer" key={news.id} className="group flex flex-1 flex-col justify-center gap-1.5 p-5 transition-colors first:rounded-t-3xl last:rounded-b-3xl hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">{news.source}</span>
                        <span aria-hidden>·</span>
                        <span>{formatTimeAgo(news.pubDate)}</span>
                      </div>
                      <h4 className="line-clamp-2 text-[15px] font-medium leading-snug transition-colors group-hover:text-orange-600 dark:group-hover:text-orange-400">{news.title}</h4>
                    </a>
                  ))}
                </div>
              </div>

              {initialNews.length > 4 && (
                <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {initialNews.slice(4).map((news) => (
                    <a href={news.link} target="_blank" rel="noopener noreferrer" key={news.id} className={`${surface} group flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-white/[0.14]`}>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                        <span className="font-medium text-zinc-700 dark:text-zinc-300">{news.source}</span><span aria-hidden>·</span><span>{formatTimeAgo(news.pubDate)}</span>
                      </div>
                      <h3 className="mt-2.5 line-clamp-2 font-medium leading-snug transition-colors group-hover:text-orange-600 dark:group-hover:text-orange-400">{news.title}</h3>
                      <p className="mt-2 line-clamp-2 text-sm text-zinc-500 dark:text-zinc-400">{news.snippet}</p>
                    </a>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className={`${surface} py-12 text-center text-sm text-zinc-500`}>No recent news available.</div>
          )}
        </section>

        {/* GITHUB TRENDING REPOS */}
        <section id="repos" className="mt-24 scroll-mt-28" aria-labelledby="repos-heading">
          <SectionHeading eyebrow="Developer activity" id="repos-heading" title="Trending on GitHub" aside="Last 7 days · by stars" />

          {initialRepos && initialRepos.length > 0 ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {initialRepos.map((repo) => (
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    key={repo.id}
                    className={`${surface} group flex flex-col p-5 transition-all hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-white/[0.14]`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={repo.ownerAvatar} alt="" width={20} height={20} loading="lazy" className="h-5 w-5 shrink-0 rounded-full ring-1 ring-zinc-200 dark:ring-white/10" />
                      <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{repo.owner}</span>
                      <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-zinc-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-zinc-900 dark:text-zinc-600 dark:group-hover:text-white" aria-hidden />
                    </div>
                    <h3 className="mt-3 truncate text-base font-semibold">{repo.name}</h3>
                    <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{repo.description}</p>
                    <div className="mt-4 flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                      {repo.language && (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLORS[repo.language] ?? '#a1a1aa' }} /> {repo.language}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-500" /> {formatCount(repo.stars)}</span>
                      <span className="inline-flex items-center gap-1"><GitFork className="h-3.5 w-3.5" /> {formatCount(repo.forks)}</span>
                    </div>
                  </a>
                ))}
              </div>

              {totalRepoCount > initialRepos.length && (
                <div className="mt-8 flex justify-center">
                  <Link href="/trending/repos" className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:border-white/20 dark:hover:text-white">
                    View all {totalRepoCount} repos <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className={`${surface} py-12 text-center text-sm text-zinc-500`}>No trending repos available right now.</div>
          )}
        </section>

        {/* TOOLS LEADERBOARD */}
        <section id="tools" className="mt-24 scroll-mt-28" aria-labelledby="tools-heading">
          <SectionHeading eyebrow="Leaderboard" id="tools-heading" title="Trending tools" />

          <div role="group" aria-label="Filter tools" className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-0.5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
            {FILTERS.map((filter) => {
              const on = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setActiveFilter(filter)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${on ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-400 dark:hover:border-white/20 dark:hover:text-white'}`}
                >
                  {filter}
                  <span className={`text-xs tabular-nums ${on ? 'opacity-70' : 'text-zinc-400 dark:text-zinc-500'}`}>{filterCounts[filter]}</span>
                </button>
              );
            })}
          </div>

          <div className={`${surface} overflow-hidden`}>
            <div className="hidden grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1.6fr)_8rem_9rem] items-center gap-4 border-b border-zinc-200/80 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400 md:grid dark:border-white/[0.06] dark:text-zinc-500">
              <span>#</span><span>Tool</span><span>What it does</span><span className="text-right">Signal</span><span className="text-right">Score</span>
            </div>
            <ol className="divide-y divide-zinc-200/70 dark:divide-white/[0.06]">
              {tools.map((tool, idx) => (
                <li key={tool.id}>
                  <a href={`https://${tool.website}`} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-4 transition-colors hover:bg-zinc-50 sm:px-5 md:grid-cols-[2.5rem_minmax(0,1.2fr)_minmax(0,1.6fr)_8rem_9rem] md:gap-4 dark:hover:bg-white/[0.02]">
                    <span className={`font-mono text-sm tabular-nums ${idx < 3 ? 'font-semibold text-orange-600 dark:text-orange-400' : 'text-zinc-400 dark:text-zinc-500'}`}>{String(idx + 1).padStart(2, '0')}</span>
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white ring-1 ring-zinc-200/80 dark:ring-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`https://www.google.com/s2/favicons?domain=${tool.website}&sz=64`} alt="" width={22} height={22} loading="lazy" decoding="async" className="h-[22px] w-[22px] object-contain" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold transition-colors group-hover:text-orange-600 dark:group-hover:text-orange-400">{tool.name}</h3>
                        <span className="text-xs text-zinc-500 dark:text-zinc-400">{tool.category}</span>
                      </div>
                    </div>
                    <p className="col-span-3 col-start-2 row-start-2 truncate text-sm text-zinc-500 md:col-span-1 md:col-start-auto md:row-start-auto dark:text-zinc-400">{tool.description}</p>
                    <span className="inline-flex items-center justify-end gap-1 justify-self-end rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-700 md:justify-self-end dark:text-emerald-300">
                      <TrendingUp className="h-3 w-3" aria-hidden /> {tool.growth}
                    </span>
                    <div className="hidden items-center justify-end gap-2.5 md:flex">
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100 dark:bg-white/[0.06]">
                        <span className="block h-full rounded-full bg-gradient-to-r from-orange-500 to-rose-500" style={{ width: `${Math.round((tool.trendScore / maxScore) * 100)}%` }} />
                      </span>
                      <span className="w-8 text-right font-mono text-sm tabular-nums text-zinc-900 dark:text-white">{tool.trendScore}</span>
                    </div>
                  </a>
                </li>
              ))}
            </ol>
            {tools.length === 0 && (
              <div className="py-12 text-center text-sm text-zinc-500">No tools found matching this category.</div>
            )}
          </div>
        </section>

      </main>

      <footer className="relative border-t border-zinc-200/80 py-10 dark:border-white/[0.07]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 text-xs text-zinc-500 dark:text-zinc-400">
          <p>&copy; {new Date().getFullYear()} TomatoAi. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/ai-tools" className="hover:text-zinc-900 dark:hover:text-white">AI tools directory</Link>
            <Link href="/tools" className="hover:text-zinc-900 dark:hover:text-white">Daily tools</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
