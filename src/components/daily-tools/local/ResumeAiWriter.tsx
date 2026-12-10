'use client'

import { useRef, useState } from 'react'
import { Loader2, Sparkles, X } from 'lucide-react'
import { postAiTool } from '@/lib/ai-tool-request'
import AiToolNotice from '@/components/AiToolNotice'

interface Suggestion { options: string[]; consider: string[]; confirmNumbers: string[] }

/**
 * "Write it for me" under one box of the resume builder. It shows the suggestion first: nothing the person typed is
 * replaced until they choose it.
 */
export default function ResumeAiWriter({ action, label, context, onUse }: { action: 'summary' | 'bullets' | 'skills'; label: string; context: () => string; onUse: (text: string) => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [result, setResult] = useState<Suggestion | null>(null)
  const running = useRef(false)

  async function write() {
    if (running.current) return
    running.current = true
    setBusy(true); setError(null)
    try { setResult(await postAiTool<Suggestion>('/api/resume-assist', { action, context: context() })) }
    catch (cause) { setError(cause) }
    finally { running.current = false; setBusy(false) }
  }

  return (
    <div className="mt-3">
      <button type="button" onClick={() => void write()} disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-orange-300 bg-orange-50 px-3.5 py-1.5 text-sm font-medium text-orange-800 transition-colors hover:bg-orange-100 disabled:opacity-60 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300 dark:hover:bg-orange-500/20">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}{busy ? 'Writing' : label}
      </button>
      <AiToolNotice error={error} onRetry={() => void write()} className="mt-3" />
      {result && (
        <div className="mt-3 rounded-2xl border border-orange-200 bg-orange-50/50 p-4 dark:border-orange-500/20 dark:bg-orange-500/[0.06]" aria-live="polite">
          <div className="flex items-center justify-between"><p className="text-sm font-semibold">{result.options.length > 1 ? 'Pick one' : 'Suggestion'}</p><button type="button" onClick={() => setResult(null)} aria-label="Close the suggestion" className="rounded-full p-1 text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-white/10"><X className="h-4 w-4" aria-hidden /></button></div>
          {result.options.map((text, index) => (
            <div key={index} className="mt-3 border-t border-orange-200/70 pt-3 first-of-type:border-0 first-of-type:pt-0 dark:border-orange-500/15">
              <p className="whitespace-pre-line text-sm leading-relaxed">{text}</p>
              <button type="button" onClick={() => { onUse(text); setResult(null) }} className="mt-2.5 rounded-full bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200">Use this</button>
            </div>
          ))}
          {result.consider.length > 0 && <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400">Do you also have: {result.consider.join(', ')}? Add only the ones that are true.</p>}
          {(result.confirmNumbers.length > 0 || result.options.some((o) => o.includes('[add'))) && <p className="mt-3 text-xs font-medium text-amber-800 dark:text-amber-300">{result.confirmNumbers.length > 0 ? `Check these numbers, which you did not enter: ${result.confirmNumbers.join(', ')}. ` : ''}{result.options.some((o) => o.includes('[add')) ? 'Replace every [add ...] with your real detail.' : ''}</p>}
        </div>
      )}
    </div>
  )
}
