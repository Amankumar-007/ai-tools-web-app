'use client'

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowUpDown, Download, FileUp, Loader2, RotateCcw, Sparkles, Wand2 } from 'lucide-react'

import { downloadBlob, formatBytes } from '../download'
import { Card, CopyButton, ErrorNote, Field, inputClass, Note, Stat } from '../ui'
import type { FieldSpec, Option, Output, ToolDef, Values } from './types'

const opt = (o: Option) => (typeof o === 'string' ? { value: o, label: o } : o)

export function defaultsOf(def: ToolDef): Values {
  const v: Values = {}
  for (const f of def.fields) v[f.id] = f.default ?? (f.kind === 'checkbox' ? false : f.kind === 'file' ? null : f.kind === 'select' || f.kind === 'segmented' ? opt(f.options![0]).value : '')
  return v
}

function isPromise<T>(x: unknown): x is Promise<T> {
  return !!x && typeof (x as Promise<T>).then === 'function'
}

function FieldInput({ f, value, set }: { f: FieldSpec; value: any; set: (v: any) => void }) {
  const id = useId()
  const mono = f.mono ? 'font-mono text-[13px]' : ''
  switch (f.kind) {
    case 'textarea':
      return <Field label={f.label} hint={f.hint} htmlFor={id}><textarea id={id} value={value ?? ''} rows={f.rows ?? 6} placeholder={f.placeholder} spellCheck={!f.mono} onChange={(e) => set(e.target.value)} className={`${inputClass} resize-y ${mono}`} /></Field>
    case 'select':
      return <Field label={f.label} hint={f.hint} htmlFor={id}><select id={id} value={value} onChange={(e) => set(e.target.value)} className={inputClass}>{f.options!.map(opt).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></Field>
    case 'segmented':
      return (
        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">{f.label}</p>
          <div role="group" aria-label={f.label} className="flex flex-wrap gap-1 rounded-2xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {f.options!.map(opt).map((o) => (
              <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => set(o.value)} className={`flex-1 whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${value === o.value ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white' : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'}`}>{o.label}</button>
            ))}
          </div>
          {f.hint && <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">{f.hint}</p>}
        </div>
      )
    case 'checkbox':
      return (
        <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm dark:border-zinc-800">
          <input type="checkbox" checked={!!value} onChange={(e) => set(e.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-500" />
          <span><span className="font-medium text-zinc-800 dark:text-zinc-200">{f.label}</span>{f.hint && <span className="block text-xs text-zinc-500 dark:text-zinc-400">{f.hint}</span>}</span>
        </label>
      )
    case 'range':
      return (
        <div>
          <label htmlFor={id} className="mb-1.5 flex justify-between text-sm font-medium text-zinc-700 dark:text-zinc-300"><span>{f.label}</span><span className="tabular-nums text-zinc-500">{value}{f.suffix ?? ''}</span></label>
          <input id={id} type="range" min={f.min} max={f.max} step={f.step ?? 1} value={value} onChange={(e) => set(e.target.value)} className="w-full accent-orange-500" />
          {f.hint && <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{f.hint}</p>}
        </div>
      )
    case 'color':
      return (
        <Field label={f.label} hint={f.hint} htmlFor={id}>
          <div className="flex gap-2">
            <input type="color" aria-label={`${f.label} picker`} value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => set(e.target.value)} className="h-[42px] w-12 shrink-0 cursor-pointer rounded-xl border border-zinc-300 bg-white p-1 dark:border-zinc-700 dark:bg-zinc-900" />
            <input id={id} value={value} onChange={(e) => set(e.target.value.slice(0, 40))} className={`${inputClass} font-mono`} />
          </div>
        </Field>
      )
    case 'file': {
      const file = value as File | null
      return (
        <div>
          <p className="mb-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300">{f.label}</p>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-4 py-5 transition-colors hover:border-orange-400 hover:bg-orange-50/40 dark:border-zinc-700 dark:bg-zinc-950/40 dark:hover:bg-orange-500/5"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const d = e.dataTransfer.files?.[0]; if (d) set(d) }}>
            <FileUp className="h-6 w-6 shrink-0 text-orange-500" />
            <span className="min-w-0 text-sm">
              {file ? <><span className="block truncate font-medium">{file.name}</span><span className="text-xs text-zinc-500">{formatBytes(file.size)} · click to change</span></> : <><span className="font-medium">Choose a file</span> <span className="text-zinc-500">or drop it here</span>{f.hint && <span className="block text-xs text-zinc-500">{f.hint}</span>}</>}
            </span>
            <input type="file" accept={f.accept} className="sr-only" onChange={(e) => { const x = e.target.files?.[0]; if (x) set(x); e.target.value = '' }} />
          </label>
        </div>
      )
    }
    default: {
      const type = f.kind === 'number' ? 'text' : f.kind
      return (
        <Field label={f.label} hint={f.hint} htmlFor={id}>
          <div className="relative">
            {f.prefix && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-500">{f.prefix}</span>}
            <input id={id} type={type} value={value ?? ''} placeholder={f.placeholder} autoComplete="off" spellCheck={false}
              inputMode={f.kind === 'number' ? 'decimal' : undefined}
              onChange={(e) => set(f.kind === 'number' ? e.target.value.replace(/[^\d.,\-]/g, '').slice(0, 24) : e.target.value)}
              className={`${inputClass} ${mono} ${f.prefix ? 'pl-8' : ''} ${f.suffix ? 'pr-16' : ''}`} />
            {f.suffix && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-500 dark:text-zinc-400">{f.suffix}</span>}
          </div>
        </Field>
      )
    }
  }
}

const WIDE = new Set(['textarea', 'file', 'segmented'])

function OutputView({ out }: { out: Output }) {
  if (out.error) return <ErrorNote>{out.error}</ErrorNote>
  return (
    <div className="space-y-5">
      {out.stats && out.stats.length > 0 && (
        <div className={`grid gap-3 ${out.stats.length === 1 ? '' : out.stats.length === 2 || out.stats.length === 4 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
          {out.stats.map((s, i) => <Stat key={i} label={s.label} value={s.value} sub={s.sub} tone={s.tone} />)}
        </div>
      )}
      {out.view}
      {out.images && out.images.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {out.images.map((im, i) => (
            <figure key={i} className={`overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 ${out.images!.length === 1 ? 'sm:col-span-2' : ''}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.url} alt={im.alt} className="mx-auto max-h-[480px] w-auto max-w-full object-contain" style={im.checker ? { background: 'repeating-conic-gradient(#e4e4e7 0% 25%, #fff 0% 50%) 50% / 16px 16px' } : undefined} />
              {im.caption && <figcaption className="border-t border-zinc-200 px-3 py-2 text-xs text-zinc-500 dark:border-zinc-800">{im.caption}</figcaption>}
            </figure>
          ))}
        </div>
      )}
      {out.files && out.files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {out.files.map((f, i) => (
            <button key={i} type="button" onClick={() => downloadBlob(f.blob, f.filename, f.blob.type)} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-600">
              <Download className="h-4 w-4" /> {f.label} <span className="font-normal opacity-80">({formatBytes(f.blob.size)})</span>
            </button>
          ))}
        </div>
      )}
      {out.table && (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-950/50"><tr>{out.table.head.map((h, i) => <th key={i} className="px-3.5 py-2.5 font-medium">{h}</th>)}</tr></thead>
            <tbody>{out.table.rows.map((r, i) => <tr key={i} className="border-t border-zinc-100 dark:border-zinc-800">{r.map((c, j) => <td key={j} className="px-3.5 py-2 tabular-nums">{c}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {out.blocks?.map((b, i) => (
        <div key={i}>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">{b.label}</span>
            <span className="flex gap-2">
              {b.filename && <button type="button" onClick={() => downloadBlob(b.text, b.filename!, b.mime ?? 'text/plain;charset=utf-8')} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3.5 py-1.5 text-sm font-medium transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><Download className="h-4 w-4" /> Download</button>}
              <CopyButton text={b.text} />
            </span>
          </div>
          <textarea readOnly value={b.text} rows={b.rows ?? Math.min(16, Math.max(3, b.text.split('\n').length + 1))} aria-label={b.label} className={`${inputClass} resize-y ${b.mono === false ? '' : 'font-mono text-[13px]'}`} />
        </div>
      ))}
      {out.note && <Note>{out.note}</Note>}
    </div>
  )
}

export default function FormTool({ def }: { def: ToolDef }) {
  const [values, setValues] = useState<Values>(() => defaultsOf(def))
  const [out, setOut] = useState<Output | null>(null)
  const [busy, setBusy] = useState(false)
  const live = def.live !== false
  const seq = useRef(0)
  const urls = useRef<string[]>([])

  const show = useCallback((o: Output | null) => {
    for (const u of urls.current) URL.revokeObjectURL(u)
    urls.current = (o?.images ?? []).map((im) => im.url).filter((u) => u.startsWith('blob:'))
    setOut(o)
  }, [])
  useEffect(() => () => { for (const u of urls.current) URL.revokeObjectURL(u) }, [])

  const execute = useCallback(async (v: Values) => {
    const n = ++seq.current
    try {
      const r = def.run(v)
      if (isPromise<Output | null>(r)) {
        setBusy(true)
        const done = await r
        if (n === seq.current) show(done)
      } else show(r)
    } catch (e) {
      if (n === seq.current) show({ error: e instanceof Error ? e.message : 'Something went wrong. Check the input and try again.' })
    } finally {
      if (n === seq.current) setBusy(false)
    }
  }, [def, show])

  // Live tools recompute as you type (async ones after a short pause).
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => void execute(values), 120)
    return () => clearTimeout(t)
  }, [values, live, execute])

  const set = (id: string, v: any) => { setValues((cur) => ({ ...cur, [id]: v })); if (!live) setOut(null) }
  const visible = useMemo(() => def.fields.filter((f) => !f.show || f.show(values)), [def.fields, values])
  const cols = def.columns === 1 ? '' : def.columns === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'

  return (
    <div className="space-y-5">
      <Card>
        {def.intro && <div className="mb-4 text-sm text-zinc-600 dark:text-zinc-400">{def.intro}</div>}
        <form onSubmit={(e) => { e.preventDefault(); void execute(values) }} className={`grid gap-4 ${cols}`}>
          {visible.map((f) => (
            <div key={f.id} className={WIDE.has(f.kind) || f.wide ? 'sm:col-span-full' : ''}><FieldInput f={f} value={values[f.id]} set={(v) => set(f.id, v)} /></div>
          ))}
          <div className="flex flex-wrap items-center gap-2 sm:col-span-full">
            {!live && (
              <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-600 disabled:opacity-60">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} {def.action ?? 'Run'}
              </button>
            )}
            {def.swap && (
              <button type="button" onClick={() => { const [a, b] = def.swap!; setValues((cur) => ({ ...cur, [a]: cur[b], [b]: cur[a] })) }} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><ArrowUpDown className="h-4 w-4" /> Swap</button>
            )}
            {def.example && (
              <button type="button" onClick={() => { const v = { ...defaultsOf(def), ...def.example }; setValues(v); if (!live) void execute(v) }} className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"><Sparkles className="h-4 w-4 text-orange-500" /> Try an example</button>
            )}
            <button type="button" onClick={() => { const d = defaultsOf(def); setValues(d); if (live) void execute(d); else show(null) }} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"><RotateCcw className="h-4 w-4" /> Reset</button>
            {live && busy && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" aria-label="Working" />}
          </div>
        </form>
      </Card>
      {out && (out.error || out.stats?.length || out.blocks?.length || out.files?.length || out.images?.length || out.table || out.view || out.note) && (
        <Card><div aria-live="polite"><OutputView out={out} /></div></Card>
      )}
    </div>
  )
}
