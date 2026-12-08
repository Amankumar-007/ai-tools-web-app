'use client'

import dynamic from 'next/dynamic'
import type { ComponentType } from 'react'

import type { ToolPeer } from '@/lib/daily-tools/categories'

function Skeleton() {
  return <div className="h-96 animate-pulse rounded-3xl border border-zinc-200/80 bg-white dark:border-white/[0.07] dark:bg-white/[0.025]" aria-label="Loading tool" />
}

/** Each on-device tool is its own chunk, so opening one never downloads the others (the PDF engine alone is large). */
const AiToolRunner = dynamic(() => import('./AiToolRunner'), { loading: Skeleton })

const LOCAL: Record<string, ComponentType> = {
  'pdf-converter': dynamic(() => import('./local/PdfConverter'), { loading: Skeleton }),
  'pdf-tools': dynamic(() => import('./local/PdfTools'), { loading: Skeleton }),
  'favicon-generator': dynamic(() => import('./local/FaviconGenerator'), { loading: Skeleton }),
  'image-converter': dynamic(() => import('./local/ImageConverter'), { loading: Skeleton }),
  'qr-code-generator': dynamic(() => import('./local/QrGenerator'), { loading: Skeleton }),
  'youtube-thumbnail-downloader': dynamic(() => import('./local/YoutubeThumbnail'), { loading: Skeleton }),
  'linkedin-video-downloader': dynamic(() => import('./local/LinkedInDownloader'), { loading: Skeleton }),
  'x-video-downloader': dynamic(() => import('./local/XVideoDownloader'), { loading: Skeleton }),
  'resume-builder': dynamic(() => import('./local/ResumeBuilder'), { loading: Skeleton }),
  'resume-keyword-matcher': dynamic(() => import('./local/ResumeKeywordMatcher'), { loading: Skeleton }),
  'invoice-generator': dynamic(() => import('./local/InvoiceGenerator'), { loading: Skeleton }),
  'day-planner': dynamic(() => import('./local/DayPlanner'), { loading: Skeleton }),
  'emi-calculator': dynamic(() => import('./local/EmiCalculator'), { loading: Skeleton }),
  'sip-calculator': dynamic(() => import('./local/SipCalculator'), { loading: Skeleton }),
  'gst-calculator': dynamic(() => import('./local/GstCalculator'), { loading: Skeleton }),
  'percentage-calculator': dynamic(() => import('./local/PercentageCalculator'), { loading: Skeleton }),
  'bill-splitter': dynamic(() => import('./local/BillSplitter'), { loading: Skeleton }),
  'bmi-calorie-calculator': dynamic(() => import('./local/BmiCalculator'), { loading: Skeleton }),
  'age-date-calculator': dynamic(() => import('./local/AgeDateCalculator'), { loading: Skeleton }),
  'unit-converter': dynamic(() => import('./local/UnitConverter'), { loading: Skeleton }),
  'password-generator': dynamic(() => import('./local/PasswordTool'), { loading: Skeleton }),
  'text-toolkit': dynamic(() => import('./local/TextToolkit'), { loading: Skeleton }),
  'income-tax-calculator': dynamic(() => import('./local/IncomeTaxCalculator'), { loading: Skeleton }),
  'salary-calculator': dynamic(() => import('./local/SalaryCalculator'), { loading: Skeleton }),
  'fd-rd-calculator': dynamic(() => import('./local/FdRdCalculator'), { loading: Skeleton }),
  'internet-speed-test': dynamic(() => import('./local/SpeedTest'), { loading: Skeleton }),
  'what-is-my-ip': dynamic(() => import('./local/MyIp'), { loading: Skeleton }),
  'json-formatter': dynamic(() => import('./local/JsonFormatter'), { loading: Skeleton }),
  'base64-encoder-decoder': dynamic(() => import('./local/EncoderDecoder'), { loading: Skeleton }),
  'diff-checker': dynamic(() => import('./local/DiffChecker'), { loading: Skeleton }),
  'color-picker': dynamic(() => import('./local/ColorPicker'), { loading: Skeleton }),
  'passport-photo-maker': dynamic(() => import('./local/PassportPhoto'), { loading: Skeleton }),
  'signature-maker': dynamic(() => import('./local/SignatureMaker'), { loading: Skeleton }),
  'barcode-generator': dynamic(() => import('./local/BarcodeGenerator'), { loading: Skeleton }),
  'url-shortener': dynamic(() => import('./local/UrlShortener'), { loading: Skeleton }),
  'fancy-text-generator': dynamic(() => import('./local/FancyText'), { loading: Skeleton }),
  'typing-speed-test': dynamic(() => import('./local/TypingTest'), { loading: Skeleton }),
  'spin-the-wheel': dynamic(() => import('./local/SpinWheel'), { loading: Skeleton }),
  'online-timer': dynamic(() => import('./local/OnlineTimer'), { loading: Skeleton }),
  // On-device AI (Transformers.js in a Web Worker; the model downloads on first use)
  'background-remover': dynamic(() => import('./ml/BackgroundTools').then((m) => m.BackgroundRemover), { loading: Skeleton }),
  'blur-background': dynamic(() => import('./ml/BackgroundTools').then((m) => m.BlurBackground), { loading: Skeleton }),
  'profile-picture-maker': dynamic(() => import('./ml/BackgroundTools').then((m) => m.ProfilePhotoMaker), { loading: Skeleton }),
  'image-upscaler': dynamic(() => import('./ml/ImageUpscaler'), { loading: Skeleton }),
  'image-to-text': dynamic(() => import('./ml/VisionTools').then((m) => m.ImageToText), { loading: Skeleton }),
  'image-caption-generator': dynamic(() => import('./ml/VisionTools').then((m) => m.ImageCaption), { loading: Skeleton }),
  'voice-to-text': dynamic(() => import('./ml/SpeechTools').then((m) => m.VoiceToText), { loading: Skeleton }),
  'subtitle-generator': dynamic(() => import('./ml/SpeechTools').then((m) => m.SubtitleGenerator), { loading: Skeleton }),
  'text-summarizer': dynamic(() => import('./ml/TextTools').then((m) => m.TextSummarizer), { loading: Skeleton }),
  'sentiment-analyzer': dynamic(() => import('./ml/TextTools').then((m) => m.SentimentAnalyzer), { loading: Skeleton }),
}

export const LOCAL_SLUGS = Object.keys(LOCAL)

export default function ToolBody({ slug, kind, peers }: { slug: string; kind: 'ai' | 'local' | 'online'; peers: ToolPeer[] }) {
  if (kind === 'ai') return <AiToolRunner slug={slug} peers={peers} />
  const Tool = LOCAL[slug]
  return Tool ? <Tool /> : null
}
