'use client';

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import PromptCard from '@/components/PromptCard';
import ToolPageNavbar from '@/components/ToolPageNavbar';
import {
  chipClass, chipCount, chipRow, EmptyState, fieldClass, gradientText, HeroPill, PageBackdrop, pageShell, secondaryButton, SectionHeading, stickyBar,
} from '@/components/ui/page-chrome';
import { PROMPTS, PROMPT_CATEGORIES } from '@/data/prompt-library';

const PAGE_SIZE = 24;

export default function PromptList() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const categoryCounts = useMemo(() => Object.fromEntries(
    PROMPT_CATEGORIES.map((item) => [item, item === 'All' ? PROMPTS.length : PROMPTS.filter((prompt) => prompt.category === item).length])
  ), []);

  const filteredPrompts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PROMPTS.filter((prompt) =>
      (category === 'All' || prompt.category === category) &&
      (!query || `${prompt.title} ${prompt.description} ${prompt.category} ${prompt.content}`.toLowerCase().includes(query))
    );
  }, [search, category]);

  const selectCategory = (nextCategory: string) => {
    setCategory(nextCategory);
    setVisibleCount(PAGE_SIZE);
  };
  const clearAll = () => { setSearch(''); selectCategory('All'); };

  return (
    <div className={pageShell}>
      <PageBackdrop />
      <div className="relative"><ToolPageNavbar /></div>

      <main className="relative mx-auto max-w-7xl px-5 pb-24 pt-32 sm:pt-36">
        <header className="max-w-3xl">
          <HeroPill>The prompt library · {PROMPTS.length} prompts</HeroPill>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl md:text-6xl">
            A useful starting point <span className={gradientText}>for your next idea.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
            {PROMPTS.length} ready-to-use prompts for writing, coding, research, design, and more. Pick a task, replace the bracketed details, and make it yours.
          </p>
        </header>

        <section aria-label="Find prompts" className={`${stickyBar} mt-12`}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setVisibleCount(PAGE_SIZE); }} placeholder="Search by task, topic, or keyword" aria-label="Search prompts" className={`${fieldClass} pl-10 pr-10 [&::-webkit-search-cancel-button]:hidden`} />
            {search && <button type="button" onClick={() => { setSearch(''); setVisibleCount(PAGE_SIZE); }} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"><X className="h-4 w-4" /></button>}
          </div>
          <div className={`${chipRow} mt-2.5`} role="group" aria-label="Prompt categories">
            {PROMPT_CATEGORIES.map((item) => (
              <button key={item} type="button" onClick={() => selectCategory(item)} aria-pressed={category === item} className={chipClass(category === item)}>
                {item} <span className={chipCount(category === item)}>{categoryCounts[item]}</span>
              </button>
            ))}
          </div>
        </section>

        <section aria-labelledby="results-heading">
          <SectionHeading
            eyebrow={category === 'All' ? 'Browse the library' : 'Category'}
            id="results-heading"
            title={category === 'All' ? 'Explore prompts' : `${category} prompts`}
            aside={`${filteredPrompts.length} ${filteredPrompts.length === 1 ? 'prompt' : 'prompts'} found`}
          />
          {filteredPrompts.length > 0 ? (
            <>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredPrompts.slice(0, visibleCount).map((prompt) => <PromptCard key={prompt.id} prompt={prompt} />)}
              </div>
              {visibleCount < filteredPrompts.length && (
                <div className="mt-10 flex justify-center">
                  <button type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)} className={secondaryButton}>
                    Show more prompts <span className="text-zinc-400 dark:text-zinc-500">{filteredPrompts.length - visibleCount} left</span>
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState title="No prompts found" hint="Try a different search or category." action={<button type="button" onClick={clearAll} className={secondaryButton}>Clear filters</button>} />
          )}
        </section>
      </main>
    </div>
  );
}
