import Link from "@/components/PageTransitionLink"
import { ArrowRight, ArrowUpRight } from "lucide-react"
import type { ReactNode } from "react"

import { FEATURED_DAILY_TOOLS } from "@/lib/daily-tools/featured-links"

/**
 * The Daily Tools on the home page: a compact "bento" of six visual tools, each with a small drawn preview of what it
 * makes, and one quiet line of links to the rest (calculators, invoices and so on). On a phone the tiles slide sideways
 * so the section stays short. Server-rendered (no script); every tool is a plain link, so visitors and search engines
 * can reach it from the front page. The previews are decorative drawings, not real output.
 */

const bySlug = new Map(FEATURED_DAILY_TOOLS.map((tool) => [tool.slug, tool]))

const chip = "rounded-md border border-neutral-950/10 px-2 py-1 text-xs font-medium text-neutral-700 dark:border-white/15 dark:text-neutral-300"
/** The paper used in the small document drawings. */
const paper = "border border-neutral-950/15 bg-white dark:border-transparent dark:bg-neutral-100"

/** A small picture that reads as a QR code: three corner "eyes" and a fixed scatter of dots. */
const QR_SIZE = 15
function qrCell(x: number, y: number): boolean {
  const inEye = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7
  const eyes: Array<[number, number]> = [[0, 0], [QR_SIZE - 7, 0], [0, QR_SIZE - 7]]
  for (const [ox, oy] of eyes) {
    if (inEye(ox, oy)) {
      const ring = Math.max(Math.abs(x - ox - 3), Math.abs(y - oy - 3))
      return ring === 3 || ring <= 1
    }
  }
  if (x === 7 || y === 7 || x === QR_SIZE - 8 || y === QR_SIZE - 8) return false // quiet strip beside the eyes
  return (x * 5 + y * 3 + x * y) % 4 < 2
}

// Every dark cell becomes one square of a single SVG path, so the picture is one element instead of 225.
const QR_PATH = Array.from({ length: QR_SIZE * QR_SIZE }, (_, i) => [i % QR_SIZE, Math.floor(i / QR_SIZE)] as const)
  .filter(([x, y]) => qrCell(x, y))
  .map(([x, y]) => `M${x} ${y}h1v1h-1z`)
  .join("")

function MiniQr() {
  return (
    <div className="h-14 w-14 shrink-0 rounded-md bg-white p-1.5 dark:bg-neutral-100" aria-hidden="true">
      <svg viewBox={`0 0 ${QR_SIZE} ${QR_SIZE}`} className="h-full w-full" shapeRendering="crispEdges">
        <path d={QR_PATH} className="fill-neutral-950" />
      </svg>
    </div>
  )
}

/** A page with a few lines of text, optionally tagged. */
function Page({ tag, tagClass = "bg-red-600", large = false, className = "" }: { tag?: string; tagClass?: string; large?: boolean; className?: string }) {
  return (
    <div className={`${tag ? "relative" : ""} shrink-0 rounded-[3px] ${large ? "h-24 w-[4.5rem] p-2" : "h-16 w-12 p-1.5"} ${paper} ${className}`} aria-hidden="true">
      {tag && <span className={`absolute -left-1.5 top-3 rounded-[2px] px-1 font-bold text-white ${large ? "text-[9px] leading-[13px]" : "text-[7px] leading-[10px]"} ${tagClass}`}>{tag}</span>}
      <span className={`block h-px w-full bg-neutral-300 ${large ? "mt-7" : "mt-4"}`} />
      <span className={`block h-px w-[60%] bg-neutral-300 ${large ? "mt-2.5" : "mt-1.5"}`} />
      <span className={`block h-px w-full bg-neutral-300 ${large ? "mt-2.5" : "mt-1.5"}`} />
      <span className={`block h-px w-[45%] bg-neutral-300 ${large ? "mt-2.5" : "mt-1.5"}`} />
      {large && <span className="mt-2.5 block h-px w-full bg-neutral-300" />}
    </div>
  )
}

function Format({ label, colour }: { label: string; colour: string }) {
  return (
    <span className="flex w-[4.25rem] items-center gap-1.5 rounded-md border border-neutral-950/10 bg-white/70 px-1.5 py-1.5 text-xs font-medium sm:w-[5.5rem] sm:px-2 sm:text-sm text-neutral-800 dark:border-white/15 dark:bg-white/[0.06] dark:text-neutral-200" aria-hidden="true">
      <span className={`h-3 w-3 shrink-0 rounded-[3px] ${colour}`} />
      {label}
    </span>
  )
}

function Tile({ slug, className = "", children }: { slug: string; className?: string; children: ReactNode }) {
  const tool = bySlug.get(slug)
  if (!tool) return null
  return (
    <Link
      href={`/tools/${tool.slug}`}
      prefetch={false}
      className={`tile-reveal group relative flex min-h-[10.5rem] w-[78%] shrink-0 snap-start flex-col justify-between rounded-2xl border border-neutral-950/10 bg-white/80 p-5 transition duration-200 hover:-translate-y-0.5 hover:border-neutral-950/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-white/35 ${className}`}
    >
      <ArrowUpRight
        className="absolute right-4 top-4 h-5 w-5 text-neutral-400 transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-orange-700 motion-reduce:transition-none dark:group-hover:text-orange-400"
        aria-hidden="true"
      />
      <div className="pr-7">
        <h3 className="text-lg font-semibold leading-snug text-neutral-950 dark:text-white">{tool.name}</h3>
        <p className="mt-1 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{tool.tagline}</p>
      </div>
      <div className="mt-5">{children}</div>
    </Link>
  )
}

const TILE_SLUGS = ["pdf-converter", "youtube-thumbnail-downloader", "qr-code-generator", "resume-builder", "pdf-tools", "image-converter"]

export default function DailyToolsSection() {
  const more = FEATURED_DAILY_TOOLS.filter((tool) => !TILE_SLUGS.includes(tool.slug))

  return (
    <section
      aria-labelledby="daily-tools-heading"
      className="w-full px-0 py-12 sm:px-8 md:py-20 [contain-intrinsic-size:auto_640px] [content-visibility:auto]"
    >
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">200+ free tools</p>
            <h2 id="daily-tools-heading" className="mt-2 text-balance text-[1.75rem] font-bold leading-tight tracking-tight text-zinc-950 sm:text-4xl dark:text-white">
              Free <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-violet-500 bg-clip-text text-transparent">daily tools</span> for India
            </h2>
            <p className="mt-3 text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
              Small jobs, done in one click. Files stay in your browser; no sign-in, no watermark.
            </p>
          </div>
          <Link
            href="/tools"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-neutral-950 underline decoration-neutral-950/25 underline-offset-[6px] transition-colors hover:decoration-orange-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-600 dark:text-white dark:decoration-white/30 dark:hover:decoration-orange-400"
          >
            See all 200+ tools
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
          </Link>
        </div>

        {/* Phones: one row you slide through. From 640px: a grid with two wide tiles. */}
        <div
          className="-mx-4 mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-10 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden"
          role="group"
          aria-label="Popular Daily Tools"
          tabIndex={0}
        >
          <Tile slug="pdf-converter" className="sm:col-span-2">
            <div className="flex items-center gap-2 sm:gap-4" aria-hidden="true">
              <Page tag="PDF" large />
              <ArrowRight className="hidden h-5 w-5 shrink-0 text-neutral-400 sm:block" />
              <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                <Format label="Word" colour="bg-blue-600" />
                <Format label="Excel" colour="bg-green-600" />
                <Format label="Text" colour="bg-neutral-500" />
                <Format label="Images" colour="bg-orange-500" />
              </div>
            </div>
          </Tile>

          <Tile slug="youtube-thumbnail-downloader">
            <div className="relative aspect-video w-full max-w-[13rem] overflow-hidden rounded-lg bg-neutral-900 ring-1 ring-neutral-950/10 dark:bg-neutral-800 dark:ring-white/15" aria-hidden="true">
              <span className="absolute left-1/2 top-1/2 flex h-7 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg bg-red-600">
                <span className="ml-0.5 block h-0 w-0 border-y-[5px] border-l-[9px] border-y-transparent border-l-white" />
              </span>
              <span className="absolute bottom-1.5 right-1.5 rounded bg-black/75 px-1 text-[10px] font-medium leading-4 text-white">1280 × 720</span>
            </div>
          </Tile>

          <Tile slug="qr-code-generator">
            <div className="flex items-end gap-3">
              <MiniQr />
              <div className="flex flex-wrap gap-1.5"><span className={chip}>UPI</span><span className={chip}>WhatsApp</span><span className={chip}>Wi-Fi</span></div>
            </div>
          </Tile>

          <Tile slug="resume-builder">
            <div className="flex items-end gap-3">
              <div className={`h-16 w-12 shrink-0 rounded-[3px] p-1.5 ${paper}`} aria-hidden="true">
                <span className="block h-1.5 w-7 rounded-sm bg-orange-600" />
                <span className="mt-1.5 block h-px w-full bg-neutral-300" />
                <span className="mt-1 block h-px w-8 bg-neutral-300" />
                <span className="mt-1 block h-px w-full bg-neutral-300" />
                <span className="mt-1 block h-px w-6 bg-neutral-300" />
              </div>
              <span className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">6 designs. PDF and Word.</span>
            </div>
          </Tile>

          <Tile slug="pdf-tools">
            <div className="flex items-center gap-3" aria-hidden="true">
              <div className="relative h-16 w-[4.5rem] shrink-0">
                <Page className="absolute left-0 top-0 -rotate-6" />
                <Page className="absolute left-3 top-0" />
                <Page className="absolute left-6 top-0 rotate-6" />
              </div>
              <span className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">Merge, split, rotate</span>
            </div>
          </Tile>

          <Tile slug="image-converter" className="sm:col-span-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3" aria-hidden="true">
              <div className="flex items-center gap-1.5"><span className={chip}>JPG</span><span className={chip}>PNG</span><span className={chip}>WebP</span></div>
              <div className="flex min-w-[8rem] flex-1 items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                Quality
                <span className="relative h-1 flex-1 rounded-full bg-neutral-950/10 dark:bg-white/15">
                  <span className="absolute inset-y-0 left-0 w-[78%] rounded-full bg-neutral-950 dark:bg-white" />
                  <span className="absolute left-[78%] top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-neutral-950 bg-white dark:border-white dark:bg-neutral-900" />
                </span>
              </div>
            </div>
            <p className="mt-3 text-xs text-neutral-600 dark:text-neutral-400">Resize, compress, convert many at once, download as ZIP.</p>
          </Tile>
        </div>

        {/* Phones: one sliding row of pills. From 640px: a wrapped line of links. */}
        <p className="-mx-5 mt-5 flex items-center gap-2 overflow-x-auto whitespace-nowrap px-5 pb-1 text-sm text-neutral-600 [scrollbar-width:none] dark:text-neutral-400 sm:mx-0 sm:mt-6 sm:flex-wrap sm:items-baseline sm:gap-x-5 sm:gap-y-2 sm:overflow-visible sm:whitespace-normal sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
          <span className="shrink-0">Also:</span>
          {more.map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              prefetch={false}
              className="shrink-0 rounded-full border border-neutral-950/10 bg-white/60 px-3 py-1.5 font-medium text-neutral-950 no-underline decoration-neutral-950/25 underline-offset-4 transition-colors dark:border-white/10 dark:bg-white/[0.04] sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:underline dark:sm:bg-transparent hover:decoration-orange-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 dark:text-white dark:decoration-white/30 dark:hover:decoration-orange-400"
            >
              {tool.name}
            </Link>
          ))}
        </p>
      </div>
    </section>
  )
}
