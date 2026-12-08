"use client";

import React, { useState, useEffect } from 'react';
import MainNavbar from '@/components/MainNavbar';
import { getCurrentUser, User } from "@/lib/supabase";

export default function GenericLoading() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 font-sans selection:bg-zinc-200 dark:selection:bg-zinc-800 transition-colors duration-500">
      <MainNavbar user={user} onSignOut={async () => {}} onProtectedLink={() => {}} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 animate-pulse">
        <div className="mb-12 max-w-3xl">
          <div className="h-12 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded-lg mb-6" />
          <div className="h-6 w-full max-w-xl bg-zinc-200 dark:bg-zinc-800 rounded-md mb-4" />
          <div className="h-6 w-4/5 max-w-xl bg-zinc-200 dark:bg-zinc-800 rounded-md" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex flex-col gap-4 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-white/[0.025]">
              <div className="w-12 h-12 bg-zinc-200 dark:bg-zinc-800 rounded-xl" />
              <div className="h-6 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
              <div className="h-4 w-full bg-zinc-200 dark:bg-zinc-800 rounded-md" />
              <div className="h-4 w-5/6 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
