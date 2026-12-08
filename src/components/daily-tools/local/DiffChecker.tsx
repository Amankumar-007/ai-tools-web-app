'use client'

import { Fragment, useDeferredValue, useMemo, useState } from 'react'

import { diffLines, type LineRow } from '@/lib/daily-tools/diff'
import { Card, ErrorNote, Note, Segmented, Stat } from '../ui'

const MAX_LINES = 5000
const LEFT = 'TomatoAi Daily Tools\nFree PDF converter\nQR code generator\nInvoice maker with GST\nResume builder'
const RIGHT = 'TomatoAi Daily Tools\nFree PDF converter and toolkit\nQR code generator\nGST invoice maker with UPI QR\nResume builder\nTyping speed test'

function Words({ row, side }: { row: LineRow; side: 'left' | 'right' }) {
  return (
    <>
      {row.words!.map((w, i) => {
        if (w.op === 'equal') return <span key={i}>{w.value}</span>
        if (side === 'left' && w.op === 'delete') return <del key={i} className="rounded bg-red-500/30 no-underline">{w.value}</del>
        if (side === 'right' && w.op === 'insert') return <ins key={i} className="rounded bg-emerald-500/30 no-underline">{w.value}</ins>
        return null
      })}
    </>
  )
}

export default function DiffChecker() {
  const [left, setLeft] = useState(LEFT)
  const [right, setRight] = useState(RIGHT)
  const [ignoreCase, setIgnoreCase] = useState(false)
  const [ignoreWs, setIgnoreWs] = useState(false)
  const [view, setView] = useState<'split' | 'unified'>('split')
  const [onlyChanges, setOnlyChanges] = useState(false)
  const dl = useDeferredValue(left), dr = useDeferredValue(right)

  const tooBig = dl.split('\n').length > MAX_LINES || dr.split('\n').length > MAX_LINES
  const res = useMemo(() => (tooBig ? null : diffLines(dl, dr, { ignoreCase, ignoreWhitespace: ignoreWs })), [dl, dr, ignoreCase, ignoreWs, tooBig])
  const rows = res ? (onlyChanges ? res.rows.filter((r) => r.kind !== 'same') : res.rows) : []
  const identical = res && res.added + res.removed + res.changed === 0

  const cell = 'whitespace-pre-wrap break-all px-2 py-0.5 font-mono text-xs'
  const no = 'w-10 select-none px-2 py-0.5 text-right font-mono text-[11px] text-zinc-400'

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[{ label: 'Original text', v: left, set: setLeft }, { label: 'Changed text', v: right, set: setRight }].map((b) => (
          <Card key={b.label} title={b.label}>
            <textarea value={b.v} onChange={(e) => b.set(e.target.value.slice(0, 1_000_000))} spellCheck={false} aria-label={b.label} className="h-56 w-full resize-y rounded-xl border border-zinc-300 bg-white p-3 font-mono text-xs leading-relaxed outline-none focus:border-orange-500 dark:border-zinc-700 dark:bg-zinc-900" />
          </Card>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <Segmented label="View" value={view} onChange={setView} options={[{ value: 'split', label: 'Side by side' }, { value: 'unified', label: 'One column' }]} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} /> Ignore case</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={ignoreWs} onChange={(e) => setIgnoreWs(e.target.checked)} /> Ignore extra spaces</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={onlyChanges} onChange={(e) => setOnlyChanges(e.target.checked)} /> Only show changes</label>
      </div>
      {tooBig && <ErrorNote>That is more than {MAX_LINES.toLocaleString('en-IN')} lines on one side. Compare a smaller part at a time.</ErrorNote>}
      {res && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Added lines" value={res.added} tone={res.added ? 'good' : 'default'} />
          <Stat label="Removed lines" value={res.removed} tone={res.removed ? 'bad' : 'default'} />
          <Stat label="Changed lines" value={res.changed} tone={res.changed ? 'warn' : 'default'} />
          <Stat label="Unchanged" value={res.same} />
        </div>
      )}
      {identical && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">The two texts are identical{ignoreCase || ignoreWs ? ' (with your ignore options)' : ''}.</p>}
      {res && !identical && (
        <Card className="overflow-x-auto !p-0">
          <table className="w-full border-collapse">
            <tbody>
              {rows.map((r, i) => view === 'split' ? (
                <tr key={i} className="border-b border-zinc-100 align-top dark:border-zinc-800/60">
                  <td className={no}>{r.left?.no ?? ''}</td>
                  <td className={`${cell} w-1/2 ${r.kind === 'removed' || r.kind === 'changed' ? 'bg-red-500/10' : ''}`}>{r.kind === 'changed' ? <Words row={r} side="left" /> : r.left?.text}</td>
                  <td className={no}>{r.right?.no ?? ''}</td>
                  <td className={`${cell} w-1/2 ${r.kind === 'added' || r.kind === 'changed' ? 'bg-emerald-500/10' : ''}`}>{r.kind === 'changed' ? <Words row={r} side="right" /> : r.kind === 'removed' ? '' : r.right?.text}</td>
                </tr>
              ) : (
                <Fragment key={i}>
                  {(r.kind === 'removed' || r.kind === 'changed' || r.kind === 'same') && (
                    <tr key={`${i}a`} className={r.kind === 'same' ? '' : 'bg-red-500/10'}><td className={no}>{r.left?.no}</td><td className={no}>{r.kind === 'same' ? r.right?.no : ''}</td><td className={cell}>{r.kind === 'same' ? '  ' : '- '}{r.kind === 'changed' ? <Words row={r} side="left" /> : r.left?.text}</td></tr>
                  )}
                  {(r.kind === 'added' || r.kind === 'changed') && (
                    <tr key={`${i}b`} className="bg-emerald-500/10"><td className={no}></td><td className={no}>{r.right?.no}</td><td className={cell}>{'+ '}{r.kind === 'changed' ? <Words row={r} side="right" /> : r.right?.text}</td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <Note>Lines are compared with the same method as git diff (Myers), and changed lines are compared word by word. Both texts stay in your browser, so it is safe for contracts, code and drafts.</Note>
    </div>
  )
}
