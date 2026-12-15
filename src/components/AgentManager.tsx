import Image from 'next/image';

export default function AgentManagerSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-10 sm:px-6 sm:py-16 md:py-24  rounded-3xl overflow-hidden">
      <div className="flex flex-col md:flex-row items-center gap-6 sm:gap-12 lg:gap-20">

        {/* Left Side: Image/UI Preview */}
        <div className="w-full md:w-2/3 relative">
          <div className="relative rounded-2xl shadow-2xl overflow-hidden border border-gray-200 dark:border-white/10">
            <Image
              src="/side2.png" // Replace with your actual image path
              alt="Tomato AI UI Preview"
              width={1000}
              height={600}
              sizes="(max-width: 768px) 100vw, 66vw"
              className="w-full h-auto object-cover"
            />
          </div>

          {/* Subtle background glow effect (optional) */}
          <div className="absolute -top-10 -left-10 w-64 h-64  blur-3xl rounded-full -z-10" />
        </div>

        {/* Right Side: Content */}
        <div className="w-full md:w-1/3 space-y-4 sm:space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Meet the assistant</p>
            <h2 className="mt-2 text-balance text-[1.75rem] font-bold leading-tight tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
              Tomato <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">AI</span>
            </h2>
          </div>
          <p className="text-base sm:text-lg text-gray-700 dark:text-gray-300 leading-relaxed">
            Your intelligent assistant for managing multiple agents in parallel,
            across multiple workspaces.
          </p>
          <ul className="grid grid-cols-1 gap-2 text-[15px] text-gray-700 dark:text-gray-300 sm:block sm:space-y-3 sm:text-lg">
            <li className="flex items-start">
              <span className="text-red-500 mr-2">•</span>
              <span>Manage multiple AI agents simultaneously</span>
            </li>
            <li className="flex items-start">
              <span className="text-red-500 mr-2">•</span>
              <span>Seamless workspace integration</span>
            </li>
            <li className="flex items-start">
              <span className="text-red-500 mr-2">•</span>
              <span>Real-time collaboration tools</span>
            </li>
            <li className="flex items-start">
              <span className="text-red-500 mr-2">•</span>
              <span>Advanced task automation</span>
            </li>
          </ul>
        </div>

      </div>
    </section>
  );
}