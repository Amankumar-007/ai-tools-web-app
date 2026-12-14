"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { m, LazyMotion, AnimatePresence, useReducedMotion } from "framer-motion";
import { motionFade, motionReveal, motionSpring } from "@/lib/motion";
import ThemeToggleButton from "@/components/ui/theme-toggle-button";
import Link from "next/link";
import Image from "next/image";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 60);
      if (drawerOpen) setDrawerOpen(false);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [drawerOpen]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  const closeDrawer = () => setDrawerOpen(false);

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
      {/* Below 1180px the full menu does not fit (its pill ran over the logo and the sign-in buttons): use the drawer. */}
      {/* ===================== MOBILE TOP BAR ===================== */}
      <header className={`min-[1180px]:hidden fixed left-0 right-0 z-50 transition-all duration-300 
        ${isScrolled
          ? 'top-0 bg-white/80 dark:bg-[#0A0A0A]/80 backdrop-blur-md py-3 shadow-xs border-b border-black/5 dark:border-white/5'
          : 'top-0 bg-transparent py-4'
        }`}
      >
        <div className="flex items-center justify-between px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2" onClick={closeDrawer}>
            <Image src="/logo.png" alt="TomatoTool Logo" width={32} height={32} priority className="w-8 h-8" />
            <span className="font-bold tracking-tight bg-gradient-to-r from-[#ff512f] to-[#dd2476] bg-clip-text text-transparent font-[Montserrat] text-lg">
              tomato<span className="font-light">Tool</span>
            </span>
          </Link>

          {/* Right: Theme + Hamburger (2-line minimal icon) */}
          <div className="flex items-center gap-3">
            <ThemeToggleButton variant="circle-blur" start="top-right" />
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="w-10 h-10 flex flex-col justify-center items-end gap-1.5 px-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              <span className="w-6 h-0.5 bg-slate-800 dark:bg-slate-200 rounded-full" />
              <span className="w-4 h-0.5 bg-slate-800 dark:bg-slate-200 rounded-full" />
            </button>
          </div>
        </div>
      </header>

      {/* ===================== MOBILE DRAWER ===================== */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            {/* Backdrop */}
            <m.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={motionFade}
              className="min-[1180px]:hidden fixed inset-0 z-[60] bg-black/40"
              onClick={closeDrawer}
            />

            <m.div
              key="drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={motionReveal}
              className="min-[1180px]:hidden fixed top-0 right-0 bottom-0 z-[70] w-[85vw] max-w-sm bg-white dark:bg-[#070708] flex flex-col"
            >
              <div className="flex items-center justify-between px-8 pt-8 pb-4">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-600">
                  Navigation
                </span>
                <button
                  onClick={closeDrawer}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto no-scrollbar px-8 py-4">
                {/* Main Nav Links */}
                <nav className="flex flex-col gap-6 mb-8">
                  {NAV_LINKS.map((link) => {
                    const active = isLinkActive(link.href);
                    return (
                      <Link
                        key={link.href}
                        prefetch={false}
                        href={link.href}
                        onClick={closeDrawer}
                        className={cn(
                          "text-2xl font-light tracking-tight transition-colors block py-1",
                          active
                            ? "text-blue-600 dark:text-blue-400 font-normal"
                            : "text-slate-800 dark:text-slate-100 hover:text-blue-500 dark:hover:text-blue-400"
                        )}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
                </nav>

                <div className="border-t border-slate-100 dark:border-white/5 pt-6">
                  <button
                    onClick={() => setExploreOpen(!exploreOpen)}
                    className="flex items-center justify-between w-full text-slate-400 dark:text-slate-500 text-sm font-semibold tracking-wider uppercase mb-4"
                  >
                    <span>More tools</span>
                    <m.span animate={{ rotate: exploreOpen ? 180 : 0 }} transition={motionSpring}>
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
                        <div className="grid grid-cols-1 gap-4 py-2">
                          {EXPLORE_LINKS.map((item) => {
                            const itemActive = pathname === item.path || (pathname && pathname.startsWith(item.path + "/"));
                            return (
                              <Link
                                key={item.path}
                                prefetch={false}
                                href={item.path}
                                onClick={closeDrawer}
                                className={cn(
                                  "text-base transition-colors block py-0.5",
                                  itemActive
                                    ? "text-blue-600 dark:text-blue-400 font-medium"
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

              <div className="px-8 py-8 border-t border-slate-100 dark:border-white/5">
                {user ? (
                  <div className="flex items-center justify-between">
                    <Link href="/account" onClick={closeDrawer} className="text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-md">
                      {user.subscription_tier} · Account
                    </Link>
                    <button
                      onClick={() => { closeDrawer(); onSignOut(); }}
                      className="text-xs font-semibold uppercase tracking-wider text-red-500 hover:text-red-600"
                    >
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <Link
                      href="/login"
                      onClick={closeDrawer}
                      className="w-full text-center text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 py-3.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 transition-all"
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      onClick={closeDrawer}
                      className="w-full text-center text-xs font-bold uppercase tracking-wider text-white py-3.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-black hover:opacity-90 transition-all"
                    >
                      Sign Up
                    </Link>
                  </div>
                )}
              </div>
            </m.div>
          </>
        )}
      </AnimatePresence>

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
              <Image src="/logo.png" alt="TomatoTool Logo" width={40} height={40} priority className="w-10 h-10 group-hover:scale-105 transition-transform" />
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
                    prefetch={false}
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

