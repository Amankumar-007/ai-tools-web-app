"use client";

import React from "react";
import Link from "@/components/PageTransitionLink";
import { motion } from "framer-motion";
import { motionReveal } from "@/lib/motion";

const ROW_1 = [
  { name: "ChatGPT", icon: "/icons/models/chatgpt.svg", slug: "chatgpt" },
  { name: "Claude", icon: "/icons/models/claude-color.svg", slug: "claude" },
  { name: "Gemini", icon: "/icons/models/gemini-color.svg", slug: "gemini" },
  { name: "Perplexity", icon: "/icons/models/perplexity-color.svg", slug: "perplexity" },
  { name: "Midjourney", icon: "/icons/models/midjourney.svg", slug: "midjourney" },
];

const ROW_2 = [
  { name: "Mistral", icon: "/icons/models/mistral-color.svg", slug: "mistral-le-chat" },
  { name: "Jasper", icon: "/logos/jasper-ai.webp", slug: "jasper-ai" },
  { name: "Copy.ai", icon: "/logos/copy-ai.webp", slug: "copy-ai" },
  { name: "Grok", icon: "/icons/models/grok.svg", slug: "grok" },
  { name: "Meta AI", icon: "/icons/models/meta-color.svg", slug: "meta-ai" },
];

// Each logo links to that tool's review page, so the home page passes visitors (and crawlers) straight into the
// directory. The strip is repeated for the seamless loop; only the first copy is focusable and read aloud.
const LogoCard = ({ tool, copy }: { tool: (typeof ROW_1)[0]; copy: boolean }) => (
  <Link
    href={`/ai-tools/${tool.slug}`}
    prefetch={false}
    {...(copy ? { "aria-hidden": true, tabIndex: -1 } : { "aria-label": `${tool.name} review` })}
    className="relative flex-shrink-0 flex items-center justify-center transition-all duration-500 hover:-translate-y-1 group px-4 md:px-6"
  >
    <div className="flex items-center gap-3 md:gap-4 transition-transform duration-500 group-hover:scale-105">
      <div className="relative flex-shrink-0">
        <div className="absolute inset-0 bg-red-500/10 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
        <img
          src={tool.icon}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          decoding="async"
          // Single-colour marks are black: flip them to white on the dark theme.
          className={`relative w-8 h-8 md:w-10 md:h-10 object-contain transition-all duration-500 ${/\/(grok|midjourney)\.svg$/.test(tool.icon) ? "dark:invert" : ""}`}
        />
      </div>
      <span className="text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white font-bold text-base md:text-xl tracking-tight transition-colors duration-500 whitespace-nowrap">
        {tool.name}
      </span>
    </div>
  </Link>
);

const MarqueeRow = ({ items, direction = "left", speed = 35 }: { items: typeof ROW_1, direction?: "left" | "right", speed?: number }) => {
  // The list is repeated so the strip can slide by half its width and loop without a seam.
  const duplicated = [...items, ...items, ...items, ...items];

  return (
    <div className="flex overflow-hidden py-4 md:py-8 select-none">
      <div
        className={`marquee-track flex w-max gap-8 md:gap-24 pr-8 md:pr-24 ${direction === "right" ? "marquee-reverse" : ""}`}
        style={{ animationDuration: `${speed}s` }}
      >
        {duplicated.map((item, i) => (
          <LogoCard key={`${item.name}-${i}`} tool={item} copy={i >= items.length} />
        ))}
      </div>
    </div>
  );
};

export default function ProfessionalBentoMarquee() {
  return (
    <section className="marquee-section relative w-full py-10 md:py-20 overflow-hidden bg-transparent">
      {/* Header */}
      <div className="max-w-7xl mx-auto px-6 mb-8 md:mb-16 text-center relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={motionReveal}
        >
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Works with</p>
          <h2 className="mt-2 text-balance text-[1.75rem] font-bold leading-tight tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            Every top model, <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">one place.</span>
          </h2>
        </motion.div>
      </div>

      <div className="flex flex-col gap-1 md:gap-4 relative z-20">
        {/* Row 1 */}
        <MarqueeRow items={ROW_1} direction="left" speed={30} />

        {/* Row 2: Staggered offset for the creative "broken grid" look */}
        <div className="md:pl-48">
          <MarqueeRow items={ROW_2} direction="right" speed={40} />
        </div>
      </div>
    </section>
  );
}
