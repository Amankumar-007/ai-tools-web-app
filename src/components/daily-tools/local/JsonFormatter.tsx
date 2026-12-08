'use client'

import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'

import { formatJson, jsonStats } from '@/lib/daily-tools/devtext'
import { downloadBlob } from '../download'
import { Card, CopyButton, ErrorNote, Note, SelectField } from '../ui'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const SAMPLE = '{"name":"TomatoAi","tools":67,"free":true,"tags":["pdf","qr","invoice"],"owner":{"country":"India","since":2026}}'

export default function JsonFormatter() {
  const [text, setText] = useState(SAMPLE)
  const [indent, setIndent] = useState('2')
  const [sort, setSort] = useState(false)

  const res = useMemo(() => formatJson(text, indent === 'tab' ? '\t' : Number(indent), sort), [text, indent, sort])
  const stats = useMemo(() => (res.ok ? jsonStats(res.value) : null), [res])

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card title="Your JSON">
        <div className="space-y-3">
          <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 2_000_000))} spellCheck={false} aria-label="JSON input" className="h-80 w-full resize-y rounded-xl border border-zinc-300 bg-white p-3 font-mono text-xs leading-relaxed outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900" placeholder="Paste JSON here" />
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Format" value={indent} onChange={setIndent} options={[{ value: '2', label: 'Pretty, 2 spaces' }, { value: '4', label: 'Pretty, 4 spaces' }, { value: 'tab', label: 'Pretty, tabs' }, { value: '0', label: 'Minify (one line)' }]} />
            <label className="flex items-end gap-2 pb-3 text-sm"><input type="checkbox" checked={sort} onChange={(e) => setSort(e.target.checked)} /> Sort keys A-Z</label>
          </div>
          {!res.ok && <ErrorNote>{res.line ? `Line ${res.line}, column ${res.column}: ` : ''}{res.error}</ErrorNote>}
          {res.ok && stats && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">Valid JSON · {plural(stats.objects, 'object')}, {plural(stats.arrays, 'array')}, {plural(stats.keys, 'key')}, {plural(stats.depth, 'level')} deep</p>}
        </div>
      </Card>
      <Card title="Result">
        <div className="space-y-3">
          <pre className="h-80 overflow-auto rounded-xl border border-zinc-200 bg-zinc-50 p-3 font-mono text-xs leading-relaxed dark:border-zinc-800 dark:bg-zinc-950">{res.ok ? res.output : ''}</pre>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={res.ok ? res.output : ''} label="Copy" />
            <button type="button" disabled={!res.ok} onClick={() => res.ok && downloadBlob(res.output, 'formatted.json', 'application/json')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium disabled:opacity-50 dark:border-zinc-700"><Download className="h-4 w-4" /> Download .json</button>
          </div>
        </div>
      </Card>
      <div className="xl:col-span-2"><Note>Strict JSON only: keys and strings in double quotes, no trailing commas, no comments. Everything is checked in your browser, so API keys or customer data you paste are never sent anywhere. Numbers larger than 2^53 (about 9 quadrillion) lose precision in any JavaScript tool, including this one.</Note></div>
    </div>
  )
}
