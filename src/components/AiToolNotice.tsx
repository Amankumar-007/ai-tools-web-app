"use client";

import Link from "@/components/PageTransitionLink";
import { usePathname } from "next/navigation";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { AiToolError } from "@/lib/ai-tool-request";

/** Shows why an AI tool could not answer, with the one thing that helps: sign in, see plans, or try again. */
export default function AiToolNotice({ error, onRetry, className = "" }: { error: unknown; onRetry?: () => void; className?: string }) {
  const pathname = usePathname();
  if (!error) return null;
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "Something went wrong. Please try again.";
  const action = error instanceof AiToolError ? error.action : undefined;
  const button = "inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-700";
  return (
    <div role="alert" className={`flex flex-wrap items-center gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300 ${className}`}>
      <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 basis-48">{message}</p>
      {action === "login" && <Link href={`/login?redirect=${encodeURIComponent(pathname || "/")}`} className={button}>Sign in</Link>}
      {action === "upgrade" && <Link href="/pricing" className={button}>See plans</Link>}
      {!action && onRetry && <button type="button" onClick={onRetry} className={button}><RotateCcw className="h-3.5 w-3.5" aria-hidden /> Try again</button>}
    </div>
  );
}
