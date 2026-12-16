"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, type ComponentProps } from "react";
import { useScheduleNavigation } from "./PageTransition";

export default function PageTransitionLink({
  onClick,
  onNavigate,
  replace,
  scroll,
  ...props
}: ComponentProps<typeof Link>) {
  const router = useRouter();
  const schedule = useScheduleNavigation();
  const clickedHref = useRef<string | null>(null);

  return (
    <Link
      {...props}
      replace={replace}
      scroll={scroll}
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
        const scheduled = schedule(href, () => {
          if (replace) router.replace(href, { scroll });
          else router.push(href, { scroll });
        });
        if (scheduled) event.preventDefault();
      }}
    />
  );
}
