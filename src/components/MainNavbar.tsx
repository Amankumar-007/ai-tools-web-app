"use client";

import { useState, useEffect, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { m, LazyMotion, AnimatePresence, useReducedMotion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { motionFade, motionReveal, motionSpring } from "@/lib/motion";
import ThemeToggleButton from "@/components/ui/theme-toggle-button";
import Link from "@/components/PageTransitionLink";
import Image from "next/image";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./MainNavbar.module.css";

// The animation engine is fetched after the page is shown (see lib/motion-features.ts), not as part of the first download.
const loadMotionFeatures = () => import("@/lib/motion-features").then((mod) => mod.default);

// Define types for user
interface User {
  subscription_tier?: string;
}

interface MainNavbarProps {
  user: User | null;
  onSignOut: () => void;
  onProtectedLink: (e: React.MouseEvent<HTMLAnchorElement | HTMLDivElement>, href: string) => void;
}

const NAV_LINKS = [
  { href: "/ai-tools", label: "AI Tools" },
  { href: "/tools", label: "Daily Tools" },
  { href: "/explore", label: "Explore" },
  { href: "/#categories", label: "Categories" },
  { href: "/trending", label: "Trending" },
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
];
const PREFETCH_NAV_LINKS = new Set(["/tools", "/ai-tools"]);

const EXPLORE_LINKS = [
  { path: '/tomato-ai', label: 'AI Assistant' },
  { path: '/prompts', label: 'Prompts Library' },
  { path: '/n8n-templates', label: 'n8n Templates' },
  { path: '/ai-workflows', label: 'AI Workflows' },
  { path: '/ai-videos', label: 'AI Video Tools' },
  { path: '/content-generator', label: 'Content Generator' },
  { path: '/prompt-generator', label: 'Prompt Generator' },
  { path: '/resume-analyzer', label: 'Resume Analyzer' },
  { path: '/summarization', label: 'Summarization' },
  { path: '/roadmap', label: 'App Roadmap' },
];


export default function MainNavbar({ user, onSignOut, onProtectedLink }: MainNavbarProps) {
  const reducedMotion = useReducedMotion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 60);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1180px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const isLinkActive = (href: string) => {
    if (!pathname) return false;
    if (href === "/ai-tools") {
      return pathname === "/ai-tools" || pathname.startsWith("/ai-tools/");
    }
    if (href === "/trending") {
      return pathname === "/trending" || pathname.startsWith("/trending/");
    }
    if (href === "/tools") {
      return pathname === "/tools" || pathname.startsWith("/tools/");
    }
    if (href === "/about") {
      return pathname === "/about";
    }
    if (href === "/pricing") {
      return pathname === "/pricing";
    }
    if (href === "/#categories") {
      return pathname === "/" && typeof window !== "undefined" && window.location.hash === "#categories";
    }
    return pathname === href;
  };

  const isExploreActive = EXPLORE_LINKS.some(
    (item) => pathname === item.path || (pathname && pathname.startsWith(item.path + "/"))
  );

  return (
    <LazyMotion features={loadMotionFeatures}>
    <>
      <Dialog.Root open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <header className={`min-[1180px]:hidden fixed left-0 right-0 z-50 transition-all duration-300
          ${isScrolled
            ? 'top-0 bg-white/80 dark:bg-[#0A0A0A]/80 backdrop-blur-md py-3 shadow-xs border-b border-black/5 dark:border-white/5'
            : 'top-0 bg-transparent py-4'
          }`}
        >
          <div className="flex items-center justify-between px-6">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2">
              <Image src="/logo-128.webp" alt="TomatoTool Logo" width={32} height={32} unoptimized loading="eager" className="w-8 h-8" />
              <span className="font-bold tracking-tight bg-gradient-to-r from-[#ff512f] to-[#dd2476] bg-clip-text text-transparent font-[Montserrat] text-lg">
                tomato<span className="font-light">Tool</span>
              </span>
            </Link>

            <div className="flex items-center gap-3">
              <ThemeToggleButton variant="circle-blur" start="top-right" />
              <Dialog.Trigger
                aria-label="Open menu"
                className="size-11 flex items-center justify-center gap-1 rounded-full bg-white text-slate-900 shadow-sm ring-1 ring-black/5 transition-colors hover:bg-slate-100 dark:bg-[#171717] dark:text-white dark:ring-white/10 dark:hover:bg-[#222]"
              >
                <span aria-hidden className="size-1 rounded-full bg-current" />
                <span aria-hidden className="size-1 rounded-full bg-current" />
              </Dialog.Trigger>
            </div>
          </div>
        </header>

        <Dialog.Portal>
          <Dialog.Overlay className={cn(styles.backdrop, "min-[1180px]:hidden fixed inset-0 z-[60] bg-black/45")} />
          <Dialog.Content
            aria-describedby={undefined}
            className={cn(
              styles.panel,
              "min-[1180px]:hidden fixed right-6 z-[70] flex max-h-[calc(100dvh-2.5rem)] w-[calc(100%-3rem)] max-w-sm flex-col overflow-hidden rounded-3xl bg-white dark:bg-[#171717]",
              isScrolled ? "top-3" : "top-4"
            )}
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <div className="flex h-11 shrink-0 justify-end">
              <Dialog.Close
                aria-label="Close menu"
                className="flex size-11 items-center justify-center rounded-full focus-visible:outline-offset-[-3px]"
              >
                <span className={cn(styles.closeIcon, "flex size-8 items-center justify-center rounded-full bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-300")}>
                  <X aria-hidden className="size-4" />
                </span>
              </Dialog.Close>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3">
              <nav aria-label="Mobile navigation" className="flex flex-col">
                {NAV_LINKS.map((link, index) => {
                  const active = isLinkActive(link.href);
                  return (
                    <Link
                      key={link.href}
                      prefetch={PREFETCH_NAV_LINKS.has(link.href) ? null : false}
                      prefetchOnIntent={!PREFETCH_NAV_LINKS.has(link.href)}
                      href={link.href}
                      onClick={closeMobileMenu}
                      aria-current={active ? "page" : undefined}
                      style={{ "--menu-item-delay": `${96 + index * 24}ms` } as CSSProperties}
                      className={cn(
                        styles.reveal,
                        "block rounded-xl px-3 py-2 text-xl font-medium tracking-tight transition-colors",
                        active
                          ? "bg-orange-500/10 text-orange-800 dark:text-orange-300"
                          : "text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-white/5"
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className={cn(styles.reveal, styles.moreTools, "mt-2 border-t border-slate-100 pt-2 dark:border-white/10")}>
                <button
                  type="button"
                  onClick={() => setExploreOpen((open) => !open)}
                  aria-expanded={exploreOpen}
                  className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5"
                >
                  <span>More tools</span>
                  <m.span animate={{ rotate: exploreOpen ? 180 : 0 }} transition={reducedMotion ? { duration: 0 } : motionSpring}>
                    <ChevronDown className="w-4 h-4" />
                  </m.span>
                </button>

                <AnimatePresence>
                  {exploreOpen && (
                    <m.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={reducedMotion ? { duration: 0 } : { ...motionReveal, opacity: motionFade }}
                      className="overflow-hidden"
                    >
                      <div className="grid gap-1 px-3 pb-2">
                        {EXPLORE_LINKS.map((item) => {
                          const itemActive = pathname === item.path || (pathname && pathname.startsWith(item.path + "/"));
                          return (
                            <Link
                              key={item.path}
                              prefetchOnIntent
                              prefetch={false}
                              href={item.path}
                              onClick={closeMobileMenu}
                              aria-current={itemActive ? "page" : undefined}
                              className={cn(
                                "block py-2 text-base transition-colors",
                                itemActive
                                  ? "font-medium text-orange-800 dark:text-orange-300"
                                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-light"
                              )}
                            >
                              {item.label}
                            </Link>
                          );
                        })}
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className={cn(styles.reveal, styles.account, "shrink-0 border-t border-slate-100 px-4 py-3 dark:border-white/10")}>
              {user ? (
                <div className="flex items-center justify-between">
                  <Link href="/account" onClick={closeMobileMenu} className="rounded-xl bg-orange-500/10 px-3 py-2.5 text-sm font-semibold text-orange-800 dark:text-orange-300">
                    {user.subscription_tier} · Account
                  </Link>
                  <button
                    onClick={() => { closeMobileMenu(); onSignOut(); }}
                    className="px-3 py-2.5 text-sm font-semibold text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={closeMobileMenu}
                    className="rounded-xl border border-slate-200 py-2.5 text-center text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={closeMobileMenu}
                    className="rounded-xl bg-slate-900 py-2.5 text-center text-sm font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* ===================== DESKTOP NAV ===================== */}
      <m.nav
        className={`hidden min-[1180px]:block fixed left-0 right-0 top-0 z-50 py-3 bg-transparent transition-transform duration-[var(--motion-reveal)] ${isScrolled ? 'translate-y-0' : 'translate-y-3'}`}
        initial={false}
        animate={{ y: 0, opacity: 1 }}
        transition={motionFade}
      >
        <div className="flex items-center justify-between px-8 relative">
          {/* Desktop Logo */}
          <Link href="/" className="flex items-center z-30 group">
            <div className="flex items-center gap-3">
              <Image src="/logo-128.webp" alt="TomatoTool Logo" width={40} height={40} unoptimized loading="eager" className="w-10 h-10 group-hover:scale-105 transition-transform" />
              <span className="font-bold tracking-wide bg-gradient-to-r from-[#ff512f] to-[#dd2476] bg-clip-text text-transparent font-[Montserrat] text-2xl">
                tomato<span className="font-light">Tool</span>
              </span>
            </div>
          </Link>

          {/* Liquid Glass Nav Pill */}
          <m.div
            className="absolute left-1/2 -translate-x-1/2 z-30"
            animate={{ scale: 1 }}
            transition={motionReveal}
          >
            <div
              className="flex items-center gap-1.5 
                backdrop-blur-md bg-white/50 dark:bg-black/50
                border border-white/50 dark:border-white/10
                shadow-xl shadow-black/5
                rounded-full px-5 py-2.5 xl:w-max
                relative overflow-visible
                transition-all duration-300"
              onMouseLeave={() => setHoveredHref(null)}
            >
              <span className="text-xs bg-gradient-to-r from-orange-500 to-pink-600 text-white px-3 py-1 rounded-full font-semibold shadow-sm mr-1 pointer-events-none select-none">
                Beta
              </span>

              {NAV_LINKS.map((link) => {
                const active = isLinkActive(link.href);
                const isHovered = hoveredHref === link.href;

                return (
                  <Link
                    key={link.href}
                    prefetch={PREFETCH_NAV_LINKS.has(link.href) ? null : false}
                    prefetchOnIntent={!PREFETCH_NAV_LINKS.has(link.href)}
                    href={link.href}
                    onMouseEnter={() => setHoveredHref(link.href)}
                    onClick={(e) => link.href !== "/#categories" && link.href !== "/trending" && link.href !== "/tools" ? onProtectedLink(e, link.href) : undefined}
                    className={cn(
                      "relative px-4 py-2 rounded-full text-sm xl:whitespace-nowrap transition-colors duration-200 flex items-center justify-center select-none",
                      active
                        ? "text-slate-950 dark:text-white font-semibold"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-medium"
                    )}
                  >
                    {/* Active Background Pill with Smooth Layout Animation */}
                    {active && (
                      <m.span
                        layoutId="navbar-active-pill"
                        className="absolute inset-0 rounded-full bg-white dark:bg-white/20 shadow-md border border-slate-200/80 dark:border-white/20 -z-10"
                        transition={motionSpring}
                      />
                    )}

                    {/* Shared Hover Background Pill */}
                    {!active && isHovered && (
                      <m.span
                        layoutId="navbar-hover-pill"
                        className="absolute inset-0 rounded-full bg-slate-900/5 dark:bg-white/10 -z-10"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={motionFade}
                      />
                    )}

                    <span className="relative z-10">{link.label}</span>
                  </Link>
                );
              })}

              {/* Desktop "More" dropdown (the extra tools) */}
              <div
                className="relative group/dropdown"
                onMouseEnter={() => setHoveredHref("explore")}
              >
                <button
                  className={cn(
                    "relative flex items-center gap-1.5 px-4 py-2 rounded-full text-sm transition-colors duration-200 select-none cursor-pointer",
                    isExploreActive
                      ? "text-slate-950 dark:text-white font-semibold"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-medium"
                  )}
                >
                  {isExploreActive && (
                    <m.span
                      layoutId="navbar-active-pill"
                      className="absolute inset-0 rounded-full bg-white dark:bg-white/20 shadow-md border border-slate-200/80 dark:border-white/20 -z-10"
                      transition={motionSpring}
                    />
                  )}

                  {!isExploreActive && hoveredHref === "explore" && (
                    <m.span
                      layoutId="navbar-hover-pill"
                      className="absolute inset-0 rounded-full bg-slate-900/5 dark:bg-white/10 -z-10"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={motionFade}
                    />
                  )}

                  <span className="relative z-10 flex items-center gap-1">
                    More
                    <ChevronDown className="w-4 h-4 opacity-60 transition-transform duration-300 group-hover/dropdown:rotate-180" />
                  </span>
                </button>

                <div className="absolute top-full right-0 mt-2 pt-2 w-52 opacity-0 invisible group-hover/dropdown:opacity-100 group-hover/dropdown:visible transition-all duration-200 origin-top-right scale-95 group-hover/dropdown:scale-100 z-50">
                  <div className="backdrop-blur-2xl bg-white/95 dark:bg-[#111111]/95 border border-slate-200/80 dark:border-white/10 shadow-2xl rounded-2xl p-1.5 flex flex-col max-h-[60vh] overflow-y-auto no-scrollbar">
                    {EXPLORE_LINKS.map((item) => {
                      const itemActive = pathname === item.path || (pathname && pathname.startsWith(item.path + "/"));
                      return (
                        <Link
                          key={item.path}
                          prefetchOnIntent
                          prefetch={false}
                          href={item.path}
                          className={cn(
                            "px-3.5 py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-between",
                            itemActive
                              ? "bg-orange-500/10 text-orange-600 dark:text-orange-400 font-semibold"
                              : "text-slate-700 dark:text-slate-300 hover:text-slate-955 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                          )}
                        >
                          <span>{item.label}</span>
                          {itemActive && (
                            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </m.div>

          {/* Desktop Right */}
          <div className="flex items-center gap-3 ml-auto z-30">
            <ThemeToggleButton variant="circle-blur" start="top-right" />
            {user ? (
              <div className="flex items-center gap-2">
                <Link href="/account" title="Your account, usage and invite link" className="text-xs bg-blue-500/20 text-blue-700 dark:text-blue-300 px-3.5 py-1.5 rounded-full border border-blue-500/30 font-semibold hover:bg-blue-500/30 transition-colors">
                  {user.subscription_tier} · Account
                </Link>
                <button
                  onClick={onSignOut}
                  className="text-sm font-medium text-slate-600 hover:text-red-500 dark:hover:text-red-400 transition-colors px-2 py-1"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors px-2 py-1">
                  Login
                </Link>
                <Link href="/register" className="text-sm font-semibold text-white px-5 py-2.5 rounded-full bg-gradient-to-r from-orange-500 to-pink-600 hover:opacity-90 transition-all shadow-md shadow-orange-500/20">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </m.nav>

      {/* Self-contained style block for hiding scrollbars without globals.css edits */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .no-scrollbar::-webkit-scrollbar { display: none !important; }
        .no-scrollbar { -ms-overflow-style: none !important; scrollbar-width: none !important; }
      `}} />
    </>
    </LazyMotion>
  );
}

