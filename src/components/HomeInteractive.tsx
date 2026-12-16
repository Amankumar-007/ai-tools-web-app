"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { usePageRouter } from "@/components/PageTransition";
import Link from "@/components/PageTransitionLink";
import Categories from "@/components/Categories";
import MainNavbar from "@/components/MainNavbar";
import { motionReveal } from "@/lib/motion";

export const HomeToolMarquee = dynamic(() => import("@/components/ToolMarquee"));
export const HomeTestimonialSection = dynamic(() => import("@/components/clean-testimonial").then((mod) => mod.TestimonialSection));
export const HomeVeniceSection = dynamic(() => import("@/components/VeniceSection"));
export const HomeFAQSection = dynamic(() => import("@/components/FAQSection"));
export const HomeFooter = dynamic(() => import("@/components/footer"));

interface User {
  subscription_tier?: string;
}

const HomeUserContext = createContext<{ user: User | null; clearUser: () => void }>({
  user: null,
  clearUser: () => {},
});

export function HomeSession({ children, className }: { children: ReactNode; className: string }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("@/lib/supabase").then(({ getCurrentUser }) => getCurrentUser()).then((currentUser) => {
      if (!cancelled) setUser(currentUser);
    }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return (
    <HomeUserContext.Provider value={{ user, clearUser: () => setUser(null) }}>
      <div className={className}>{children}</div>
    </HomeUserContext.Provider>
  );
}

export function HomeNavbar() {
  const { user, clearUser } = useContext(HomeUserContext);
  const router = usePageRouter();

  return (
    <MainNavbar
      user={user}
      onSignOut={async () => {
        const { signOut } = await import("@/lib/supabase");
        await signOut();
        clearUser();
        router.push("/");
      }}
      onProtectedLink={(event, href) => {
        event.preventDefault();
        router.push(user ? href : `/login?redirect=${encodeURIComponent(href)}`);
      }}
    />
  );
}

export function HomeCategories() {
  const { user } = useContext(HomeUserContext);
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : motionReveal}
      viewport={{ once: true, amount: 0.1 }}
      className="flex w-full flex-col items-center"
    >
      {user ? (
        <Categories />
      ) : (
        <div className="my-8 w-full max-w-xl rounded-3xl border border-black/[0.08] bg-white/70 px-6 py-8 text-center backdrop-blur-md sm:py-10 dark:border-white/[0.07] dark:bg-white/[0.025]">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Categories</p>
          <p className="mt-2 text-xl font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">Browse AI tools by category</p>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Log in to see every category, from writing and video to coding and automation.</p>
          <Link href="/login?redirect=%2F%23categories" className="mt-5 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-zinc-950 px-5 text-sm font-semibold text-white transition-transform motion-safe:hover:scale-[1.02] dark:bg-white dark:text-zinc-950">
            Log in <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </motion.div>
  );
}
