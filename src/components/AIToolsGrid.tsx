"use client";

import React from "react";
import Image from "next/image";
import Link from "@/components/PageTransitionLink";
import { motion } from "framer-motion";
import { motionFade } from "@/lib/motion";

interface Feature {
  title: string;
  bgColor: string;
  imageSrc: string;
  link: string;
}

const features: Feature[] = [
  {
    title: "summarization",
    bgColor: "bg-gradient-to-r from-yellow-400 via-orange-500 to-red-500",
    imageSrc: "/feature1.png",
    link: "/summarization",
  },
  {
    title: "n8n templates",
    bgColor: "bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600",
    imageSrc: "/feature2.png",
    link: "/n8n-templates",
  },
  {
    title: "Roadmap With AI",
    bgColor: "bg-gradient-to-r from-purple-600 via-violet-700 to-indigo-800",
    imageSrc: "/feature3.png",
    link: "/roadmap",
  },
  {
    title: "Score And Fix Your Resume",
    bgColor: "bg-gradient-to-r from-green-400 via-teal-500 to-cyan-600",
    imageSrc: "/feature-4.png",
    link: "/resume-analyzer",
  },
  {
    title: "Resume Builder",
    bgColor: "bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-700",
    imageSrc: "/feature5.png",
    link: "/tools/resume-builder",
  },
  {
    title: "Optimize prompt",
    bgColor: "bg-gradient-to-r from-red-600 via-pink-600 to-purple-700",
    imageSrc: "/feature6.png",
    link: "/prompt-generator",
  },
];

const FeatureCard = ({
  title,
  imageSrc,
  link,
  bgColor,
  priority = false,
}: Feature & { priority?: boolean }) => {
  return (
    <motion.div
      whileHover={{ scale: 1.03, boxShadow: "0 15px 35px rgba(0,0,0,0.2)" }}
      transition={motionFade}
      className={`${bgColor} relative rounded-2xl shadow-lg sm:shadow-xl cursor-pointer group min-h-[128px] sm:min-h-[170px] h-full overflow-hidden`}
    >
      <Link href={link} className="block h-full w-full" {...(link.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {/* Background Image */}
        <div className="absolute inset-0 scale-95">
          <Image
            src={imageSrc}
            alt=""
            fill
            // A faint (15%) decorative texture: low quality and width are invisible here but cut the bytes.
            // The first card is the largest paint on phones, so it is fetched early instead of lazily.
            quality={45}
            priority={priority}
            className="object-cover opacity-15 group-hover:opacity-25 transition-opacity duration-300"
            sizes="(max-width: 640px) 60vw, (max-width: 1024px) 40vw, 25vw"
          />
        </div>

        {/* Content Overlay */}
        <div className="relative z-10 p-3.5 sm:p-5 flex flex-col justify-between h-full">
          <h3 className="text-white font-bold text-[15px] leading-snug first-letter:uppercase sm:text-xl drop-shadow-md">
            {title}
          </h3>
          <span className="mt-3 text-xs sm:text-base font-medium text-white bg-black/25 group-hover:bg-black/35 backdrop-blur-sm px-3 py-1 sm:px-4 sm:py-1.5 rounded-full transition-all duration-200 w-fit">
            Get Started
          </span>
        </div>
      </Link>
    </motion.div>
  );
};

export default function FeatureList() {
  return (
    <section className="w-full px-0 pb-8 pt-6 sm:px-6 sm:py-16">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 text-center sm:mb-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Built-in assistants</p>
          <h2 className="mt-2 text-balance text-[1.75rem] font-bold leading-tight tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
            Explore <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">AI tools</span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">Ready-made helpers for writing, careers and automation. Pick one and start in seconds.</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {features.map((feature, index) => (
            <FeatureCard key={index} {...feature} priority={index === 0} />
          ))}
        </div>
      </div>
    </section>
  );
}
