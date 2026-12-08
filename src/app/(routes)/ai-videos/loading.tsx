export default function VideosLoading() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b]">
      <div className="h-16 border-b border-zinc-200/70 dark:border-white/[0.06]" />
      <main className="mx-auto max-w-7xl animate-pulse px-5 pb-24 pt-16 sm:pt-20">
        <div className="h-6 w-48 rounded-full bg-zinc-200 dark:bg-white/[0.06]" />
        <div className="mt-6 h-14 max-w-2xl rounded-xl bg-zinc-200 dark:bg-white/[0.06]" />
        <div className="mt-4 h-5 max-w-xl rounded bg-zinc-200/70 dark:bg-white/[0.04]" />
        <div className="mt-12 h-24 rounded-2xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]" />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="h-64 rounded-3xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]" />)}
        </div>
      </main>
    </div>
  );
}
