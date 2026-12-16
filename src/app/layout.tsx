import type { Metadata } from "next";
import "./globals.css";
import "@/components/PageTransition.css";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { MotionProvider } from "@/components/ui/motion-provider";
import PageTransition from "@/components/PageTransition";
import { Toaster } from "sonner";
import Script from "next/script";
import JsonLd, { WebSiteStructuredData, OrganizationStructuredData } from "@/components/JsonLd";
import { SITE_URL } from '@/metadata-utils'

export const metadata: Metadata = {
  title: {
    default: "TomatoAi India - Best AI Tools Directory & Reviews 2026",
    template: "%s | TomatoAi"
  },
  description: "Discover and compare the best AI tools for every need. Reviews, features and pricing for productivity, creativity and automation. Updated daily.",
  keywords: [
    "AI tools",
    "artificial intelligence",
    "AI directory",
    "best AI tools 2026",
    "AI software",
    "machine learning tools",
    "AI productivity",
    "AI automation",
    "AI assistants",
    "AI reviews",
    "ChatGPT alternatives",
    "AI writing tools",
    "AI image generators",
    "AI video editors",
    "AI code assistants",
    "AI marketing tools"
  ],
  authors: [{ name: "TomatoAi Team" }],
  creator: "TomatoAi",
  publisher: "TomatoAi",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    title: 'TomatoAi India - Best AI Tools Directory & Reviews 2026',
    description: 'Discover and explore the best AI tools for every need. Compare features, read reviews, and find the perfect AI assistant for productivity, creativity, and automation.',
    siteName: 'TomatoAi India',
    images: [
      {
        url: '/og-default.jpg',
        width: 1200,
        height: 630,
        alt: 'TomatoAi - AI Tools Directory',
      },
      {
        url: '/logo.png',
        width: 1024,
        height: 1024,
        alt: 'TomatoAi - AI Tools Directory',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TomatoAi India - Best AI Tools Directory & Reviews 2026',
    description: 'Discover and explore the best AI tools for every need. Compare features, read reviews, and find the perfect AI assistant.',
    site: '@tomatoai',
    creator: '@tomatoai',
    images: ['/og-default.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION || process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION
    ? {
      verification: {
        ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION && { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }),
        ...(process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION && { yandex: process.env.NEXT_PUBLIC_YANDEX_SITE_VERIFICATION }),
        ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION && { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }),
      },
    }
    : {}),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
    other: [
      { rel: 'manifest', url: '/site.webmanifest' },
    ],
  },
  manifest: "/site.webmanifest",
  other: {
    'msapplication-TileColor': '#da532c',
    'theme-color': '#ffffff',
    'apple-mobile-web-app-title': 'TomatoAi India',
    'application-name': 'TomatoAi India',
  },
};

import LiveTracker from "@/components/LiveTracker";
import { GrowthBootstrap } from "@/components/growth/growth-bootstrap";
import ToolLauncher from "@/components/daily-tools/ToolLauncher";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <JsonLd data={WebSiteStructuredData} />
        <JsonLd data={OrganizationStructuredData} />
      </head>
      <body
        className="antialiased font-inter"
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          <MotionProvider>
            <PageTransition>{children}</PageTransition>
            <Toaster position="top-center" richColors />
            <LiveTracker />
            <GrowthBootstrap />
            <ToolLauncher />
          </MotionProvider>

        </ThemeProvider>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-YDZ0RQNZ2M" strategy="lazyOnload" />
        <Script id="google-analytics" strategy="lazyOnload">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-YDZ0RQNZ2M');
          `}
        </Script>
      </body>
    </html>
  );
}
