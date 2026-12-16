"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";

type Phase = "initial" | "idle" | "covering" | "revealing";
type ScheduleNavigation = (href: string, navigate: () => void) => boolean;

const NavigationContext = createContext<ScheduleNavigation>(() => false);
const coverDuration = 360;
const navigationTimeout = 2400;

export function useScheduleNavigation() {
  return useContext(NavigationContext);
}

export function usePageRouter() {
  const router = useRouter();
  const schedule = useScheduleNavigation();

  return useMemo(() => ({
    ...router,
    push(href: string, options?: Parameters<typeof router.push>[1]) {
      const navigate = () => router.push(href, options);
      if (!schedule(href, navigate)) navigate();
    },
    replace(href: string, options?: Parameters<typeof router.replace>[1]) {
      const navigate = () => router.replace(href, options);
      if (!schedule(href, navigate)) navigate();
    },
  }), [router, schedule]);
}

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const lastPathname = useRef(pathname);
  const [phase, setPhase] = useState<Phase>("initial");
  const overlay = useRef<HTMLDivElement>(null);
  const pendingNavigation = useRef<(() => void) | null>(null);
  const coverTimer = useRef<number>(undefined);
  const recoveryTimer = useRef<number>(undefined);

  const clearTimers = useCallback(() => {
    pendingNavigation.current = null;
    window.clearTimeout(coverTimer.current);
    window.clearTimeout(recoveryTimer.current);
  }, []);

  const commitNavigation = useCallback(() => {
    const navigate = pendingNavigation.current;
    if (!navigate) return;

    pendingNavigation.current = null;
    window.clearTimeout(coverTimer.current);
    recoveryTimer.current = window.setTimeout(() => setPhase("revealing"), navigationTimeout);
    navigate();
  }, []);

  const schedule = useCallback<ScheduleNavigation>((href, navigate) => {
    const current = window.location;
    let destination: URL;
    try {
      destination = new URL(href, current.href);
    } catch {
      return false;
    }
    if (
      destination.origin !== current.origin ||
      destination.pathname.replace(/\/$/, "") === current.pathname.replace(/\/$/, "") ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) return false;

    clearTimers();
    pendingNavigation.current = navigate;
    setPhase("covering");
    coverTimer.current = window.setTimeout(commitNavigation, coverDuration + 100);
    if (process.env.NODE_ENV === "production") {
      router.prefetch(destination.pathname + destination.search);
    }
    return true;
  }, [clearTimers, commitNavigation, router]);

  useLayoutEffect(() => {
    if (pathname === lastPathname.current) return;

    lastPathname.current = pathname;
    clearTimers();
    setPhase(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "idle" : "revealing");
  }, [pathname, clearTimers]);

  useEffect(() => {
    // A visit can finish its CSS animation before the app hydrates.
    if (!overlay.current?.getAnimations().some((animation) => animation.playState === "running")) {
      setPhase((current) => current === "initial" ? "idle" : current);
    }
    return clearTimers;
  }, [clearTimers]);

  return (
    <NavigationContext.Provider value={schedule}>
      <div
        key={pathname}
        ref={overlay}
        className="page-transition"
        data-phase={phase}
        aria-hidden="true"
        style={{ "--page-cover-duration": `${coverDuration}ms` } as CSSProperties}
        onAnimationEnd={(event) => {
          if (phase === "covering" && event.animationName === "page-transition-cover") {
            commitNavigation();
          } else if (event.target === event.currentTarget && (phase === "initial" || phase === "revealing")) {
            setPhase("idle");
          }
        }}
      >
        <div className="page-transition-curtain" />
      </div>
      {children}
    </NavigationContext.Provider>
  );
}
