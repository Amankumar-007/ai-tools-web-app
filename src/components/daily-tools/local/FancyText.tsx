'use client'

import { useMemo, useState } from 'react'

import { FANCY_STYLES } from '@/lib/daily-tools/fancy-text'
import { Card, CopyButton, Note, inputClass } from '../ui'

export default function FancyText() {
  const [text, setText] = useState('TomatoAi Daily Tools')
  const out = useMemo(() => FANCY_STYLES.map((s) => ({ ...s, value: s.convert(text) })), [text])

  return (
    <div className="space-y-6">
      <Card>
        <label htmlFor="fancy-in" className="mb-1.5 block text-sm font-medium">Type your text</label>
        <input id="fancy-in" value={text} onChange={(e) => setText(e.target.value.slice(0, 300))} className={`${inputClass} text-lg`} placeholder="Your name or bio line" />
        <p className="mt-2 text-xs text-zinc-500">{text.length}/300 · English letters and numbers change style; other characters stay as they are.</p>
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {out.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{s.name}</p>
              <p className="mt-1 break-words text-lg">{s.value || ' '}</p>
            </div>
            <CopyButton text={s.value} className="shrink-0" />
          </div>
        ))}
      </div>
      <Note>These are real Unicode characters, not a font, so they paste into Instagram bios, WhatsApp, X and YouTube names. Screen readers may read them letter by letter or skip them, so keep important words in plain text, and some older phones show boxes for rarer styles.</Note>
    </div>
  )
}
