import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === 'production';

/**
 * Content-Security-Policy. Notes:
 *  - Production drops 'unsafe-eval' (nothing here needs it); development keeps it for hot reload.
 *  - 'unsafe-inline' for scripts remains because Next.js/Google Analytics emit inline scripts; a
 *    nonce-based policy would force every page to render dynamically and lose static/ISR speed.
 *    Injection risk is instead reduced at the source (HTML-escaping of model output, safe JSON-LD).
 *  - connect-src lists only hosts the *browser* talks to. AI providers (OpenRouter, OpenAI, Gemini)
 *    are called by the server only, so the browser is not allowed to reach them.
 */
function contentSecurityPolicy(): string {
  // Whatever Supabase URL is configured (a custom domain or self-hosted instance is not under *.supabase.co).
  let supabaseOrigin = '';
  try { supabaseOrigin = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').origin; } catch { /* not configured */ }
  const google = [
    'https://www.googletagmanager.com', 'https://*.googletagmanager.com',
    'https://www.google-analytics.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com',
    'https://*.g.doubleclick.net', 'https://*.google.com', 'https://*.gstatic.com',
  ];
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${isProd ? '' : "'unsafe-eval' "}'unsafe-inline' https://checkout.razorpay.com ${google.join(' ')}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com https://fonts.googleapis.com https://unpkg.com https://cdn.jsdelivr.net",
    `img-src 'self' data: blob: https:${isProd ? '' : ' http:'}`,
    `connect-src 'self' https://*.supabase.co ${supabaseOrigin} https://api.cloudinary.com https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://api.logo.dev https://i.ytimg.com https://*.licdn.com https://video.twimg.com https://pbs.twimg.com ${google.join(' ')} https://stats.g.doubleclick.net https://*.doubleclick.net https://*.google.co.in https://*.vercel-storage.com https://speed.cloudflare.com https://huggingface.co https://*.huggingface.co https://*.hf.co`,
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.doubleclick.net https://*.google.com",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (isProd) directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}

const nextConfig: NextConfig = {
  // NEXT_DIST_DIR lets a second local server run beside the usual one without sharing its cache.
  distDir: process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next'),
  turbopack: {
    root: process.cwd(),
  },
  outputFileTracingRoot: process.cwd(),
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'serpapi.com' },
      { protocol: 'https', hostname: 'encrypted-tbn0.gstatic.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'assets.lummi.ai' },
      { protocol: 'https', hostname: 'hebbkx1anhila5yf.public.blob.vercel-storage.com' },
      // Logo & favicon services
      { protocol: 'https', hostname: 'www.google.com' },
      { protocol: 'https', hostname: 'logo.clearbit.com' },
      { protocol: 'https', hostname: 'icon.horse' },
      { protocol: 'https', hostname: 't0.gstatic.com' },
      { protocol: 'https', hostname: 't1.gstatic.com' },
      { protocol: 'https', hostname: 't2.gstatic.com' },
      { protocol: 'https', hostname: 't3.gstatic.com' },
    ],
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60 * 60 * 24 * 365, // 1 year
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // Performance optimizations
  poweredByHeader: false,
  compress: true,
  generateEtags: true,
  // Never ship source maps: the original source is not downloadable from the browser.
  productionBrowserSourceMaps: false,
  // Strip console.log/info/debug from production bundles (errors and warnings stay).
  compiler: {
    removeConsole: isProd ? { exclude: ['error', 'warn'] } : false,
  },
  experimental: {
    // Import only the icons/components actually used from these large packages.
    // Put the site stylesheet inside each page instead of a separate render-blocking request:
    // on slow phones the first paint no longer waits for a second download.
    inlineCss: true,
    optimizePackageImports: ['framer-motion', 'motion', 'sonner', 'react-icons', '@heroicons/react', 'lucide-react', 'recharts', '@xyflow/react', 'es-toolkit', '@radix-ui/react-icons'],
  },
  // SEO optimizations
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '0', // legacy auditor is disabled: it could itself introduce vulnerabilities
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=(), usb=(), bluetooth=(), serial=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")',
          },
          {
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin-allow-popups',
          },
          {
            key: 'X-Permitted-Cross-Domain-Policies',
            value: 'none',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy(),
          },
        ],
      },
      {
        // The QR Code Reader is the one page that may use the camera (same origin only). Listed after the site-wide
        // rule so this Permissions-Policy replaces the camera=() default for this path alone.
        source: '/tools/qr-code-reader',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(self), geolocation=(), usb=(), bluetooth=(), serial=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=(), payment=(self "https://checkout.razorpay.com" "https://api.razorpay.com")',
          },
        ],
      },
      {
        source: '/robots.txt',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=86400',
          },
        ],
      },
      {
        source: '/sitemap.xml',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, s-maxage=86400',
          },
        ],
      },
      {
        // Files in /public are not fingerprinted, so they cannot be cached forever; a week plus background refresh is safe.
        source: '/:all*(svg|jpg|jpeg|png|gif|webp|avif|ico|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            // Turbopack can reuse asset URLs during local edits.
            value: isProd ? 'public, max-age=31536000, immutable' : 'no-store',
          },
        ],
      },
      {
        source: '/images/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Tool logos (scripts/fetch-logos.mjs) change rarely: a month, refreshed in the background. Listed after the
        // generic image rule so this value wins.
        source: '/logos/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=2592000, stale-while-revalidate=86400',
          },
        ],
      },
      {
        // Member avatars (src/app/avatar): the picture for a URL never changes, so a year is safe. Listed last so these
        // values replace the site-wide CSP and the generic .svg cache rule: an SVG opened on its own can run nothing.
        source: '/avatar/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
          { key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'unsafe-inline'; sandbox" },
          { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
        ],
      },
    ]
  },
  // Old and renamed addresses. Real permanent redirects: a redirect() inside a page under a loading.tsx is sent as
  // "200 OK" with a meta refresh, which search engines treat as a duplicate or a soft 404. Query strings are kept.
  async redirects() {
    const moved: Array<[string, string]> = [
      ['/roadmap-generator', '/roadmap'],
      ['/tomato-ai/chat', '/tomato-ai'],
      ['/resume-generator', '/tools/resume-builder'],
      ['/image-generator', '/tomato-ai'],
      ['/thumbnail-generator', '/search-thumbnail'],
      ['/food-analyzer', '/tools/bmi-calorie-calculator'],
      ['/signup', '/register'],
      ['/checkout', '/pricing'],
      ['/ai-tools/dall-e-3', '/ai-tools/chatgpt-images'],
      ['/ai-tools/anthropic-claude', '/ai-tools/claude'],
      ['/ai-tools/constant-contact-ai', '/ai-tools/constant-contact'],
      // Tools whose sites no longer exist (domain gone or 404, Dec 2026): sent to the closest live alternative.
      ['/ai-tools/hix-bypass', '/ai-tools/phrasly'],
      ['/ai-tools/cliptalk', '/ai-tools/pictory'],
      ['/ai-tools/biread', '/ai-tools/talkio-ai'],
      ['/ai-tools/ghostcontent', '/ai-tools/alphana'],
      ['/ai-tools/letplant', '/ai-tools'],
      ['/ai-tools/sysarchitect', '/ai-tools/bubble-ai'],
      // The community feed was called Blog; old links and bookmarks keep working.
      ['/blog', '/explore'],
      ['/blog/:path*', '/explore/:path*'],
    ];
    return [
      ...moved.map(([source, destination]) => ({ source, destination, permanent: true })),
      {
        source: '/home',
        destination: '/',
        permanent: true,
      },
      {
        source: '/index.html',
        destination: '/',
        permanent: true,
      },
    ]
  },
};

// `ANALYZE=true next build` writes an HTML report; add `ANALYZE_MODE=json` to get machine-readable stats instead.
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
  openAnalyzer: false,
  analyzerMode: process.env.ANALYZE_MODE === 'json' ? 'json' : 'static',
})

module.exports = withBundleAnalyzer(nextConfig);
