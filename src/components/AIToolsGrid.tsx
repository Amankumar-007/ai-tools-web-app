import Image from "next/image";
import Link from "@/components/PageTransitionLink";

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
    imageSrc: "/home/feature1.webp",
    link: "/summarization",
  },
  {
    title: "n8n templates",
    bgColor: "bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-600",
    imageSrc: "/home/feature2.webp",
    link: "/n8n-templates",
  },
  {
    title: "Roadmap With AI",
    bgColor: "bg-gradient-to-r from-purple-600 via-violet-700 to-indigo-800",
    imageSrc: "/home/feature3.webp",
    link: "/roadmap",
  },
  {
    title: "Score And Fix Your Resume",
    bgColor: "bg-gradient-to-r from-green-400 via-teal-500 to-cyan-600",
    imageSrc: "/home/feature-4.webp",
    link: "/resume-analyzer",
  },
  {
    title: "Resume Builder",
    bgColor: "bg-gradient-to-r from-blue-500 via-indigo-600 to-purple-700",
    imageSrc: "/home/feature5.webp",
    link: "/tools/resume-builder",
  },
  {
    title: "Optimize prompt",
    bgColor: "bg-gradient-to-r from-red-600 via-pink-600 to-purple-700",
    imageSrc: "/home/feature6.webp",
    link: "/prompt-generator",
  },
];

function FeatureCard({ title, imageSrc, link, bgColor }: Feature) {
  return (
    <Link
      href={link}
      className={`${bgColor} group relative flex h-full min-h-[128px] flex-col overflow-hidden rounded-2xl shadow-lg transition-[scale,box-shadow] duration-200 hover:shadow-[0_15px_35px_rgba(0,0,0,0.2)] motion-safe:hover:scale-[1.03] sm:min-h-[170px] sm:shadow-xl`}
    >
      <div className="absolute inset-0 scale-95">
        <Image src={imageSrc} alt="" fill unoptimized className="object-cover opacity-15 transition-opacity duration-300 group-hover:opacity-25" />
      </div>
      <div className="relative z-10 flex flex-1 flex-col justify-between p-3.5 sm:p-5">
        <h3 className="text-[15px] font-bold leading-snug text-white drop-shadow-md first-letter:uppercase sm:text-xl">
          {title}
        </h3>
        <span className="mt-3 w-fit rounded-full bg-black/25 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm transition-colors duration-200 group-hover:bg-black/35 sm:px-4 sm:py-1.5 sm:text-base">
          Get Started
        </span>
      </div>
    </Link>
  );
}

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
          {features.map((feature) => (
            <FeatureCard key={feature.link} {...feature} />
          ))}
        </div>
      </div>
    </section>
  );
}
