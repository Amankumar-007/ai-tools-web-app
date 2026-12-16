"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ComponentProps } from "react";
import { useScheduleNavigation } from "./PageTransition";

type Props = ComponentProps<typeof Link> & { prefetchOnIntent?: boolean };

export default function PageTransitionLink({
  onClick,
  onNavigate,
  onMouseEnter,
  onFocus,
  prefetchOnIntent,
  replace,
  scroll,
  ...props
}: Props) {
  const router = useRouter();
  const schedule = useScheduleNavigation();
  const clickedHref = useRef<string | null>(null);

  function warm(href: string) {
    if (!prefetchOnIntent || process.env.NODE_ENV !== "production") return;
    const destination = new URL(href, window.location.href);
    if (destination.origin === window.location.origin && destination.pathname !== window.location.pathname) {
      router.prefetch(destination.pathname + destination.search);
    }
  }

  return (
    <Link
      {...props}
      replace={replace}
      scroll={scroll}
      onMouseEnter={(event) => {
        onMouseEnter?.(event);
        warm(event.currentTarget.href);
      }}
      onFocus={(event) => {
        onFocus?.(event);
        warm(event.currentTarget.href);
      }}
      onClick={(event) => {
        clickedHref.current = event.currentTarget.getAttribute("href");
        onClick?.(event);
      }}
      onNavigate={(event) => {
        let prevented = false;
        onNavigate?.({
          preventDefault() {
            prevented = true;
            event.preventDefault();
          },
        });

        const href = clickedHref.current;
        if (prevented || !href) return;

        if (schedule(href, () => {
          if (replace) router.replace(href, { scroll });
          else router.push(href, { scroll });
        })) event.preventDefault();
      }}
    />
  );
}
