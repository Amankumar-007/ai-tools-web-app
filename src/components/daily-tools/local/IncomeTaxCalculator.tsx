'use client'

import { useMemo } from 'react'

import { compareRegimes, OLD_CAPS, TAX_YEAR_LABEL, type AgeGroup, type TaxResult } from '@/lib/daily-tools/calc/tax'
import { compactINR, formatINR, rupeesInWords } from '@/lib/daily-tools/calc/format'
import { useShareableState } from '../hooks'
import { Card, NumberField, Note, parseNum, SelectField, ShareBar, Stat } from '../ui'

const DEFAULTS = { salary: '1500000', other: '', enps: '', age: 'below60', c80: '150000', d80: '25000', nps: '', home: '', hra: '', oth: '' }
const n = (s: string) => { const v = parseNum(s); return Number.isFinite(v) && v > 0 ? v : 0 }
const pct = (r: number) => `${(r * 100).toFixed(1)}%`

function Breakdown({ r, best }: { r: TaxResult; best: boolean }) {
  return (
    <div className={`rounded-3xl border p-5 ${best ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-200 dark:border-zinc-800'}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{r.regime === 'new' ? 'New regime' : 'Old regime'}</h3>
        {best && <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white">Lower tax</span>}
      </div>
      <p className="mt-2 text-3xl font-semibold tabular-nums">{formatINR(r.totalTax)}</p>
      <p className="text-xs text-zinc-500">{formatINR(Math.round(r.totalTax / 12))} a month · effective rate {pct(r.effectiveRate)}</p>
      <dl className="mt-4 space-y-1.5 text-sm">
        {[
          ['Gross income', r.grossIncome],
          ['Standard deduction', -r.standardDeduction],
          ['Deductions', -r.deductionsUsed],
          ['Taxable income', r.taxableIncome],
          ['Tax on slabs', r.slabTax],
          ['Rebate u/s 87A', -r.rebate],
          ['Surcharge', r.surcharge],
          ['Health & education cess (4%)', r.cess],
        ].filter(([, v], i) => i < 5 || v !== 0).map(([k, v]) => (
          <div key={k as string} className={`flex justify-between gap-3 ${k === 'Taxable income' ? 'border-t border-zinc-200 pt-1.5 font-medium dark:border-zinc-800' : ''}`}>
            <dt className="text-zinc-600 dark:text-zinc-400">{k}</dt>
            <dd className="tabular-nums">{(v as number) < 0 ? `− ${formatINR(-(v as number))}` : formatINR(v as number)}</dd>
          </div>
        ))}
      </dl>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-zinc-500">Slab-by-slab</summary>
        <table className="mt-2 w-full text-xs">
          <tbody>
            {r.rows.filter((row) => row.tax > 0 || row.rate === 0).map((row) => (
              <tr key={row.from} className="border-b border-zinc-100 dark:border-zinc-800/60">
                <td className="py-1">{compactINR(row.from)} – {Number.isFinite(row.to) ? compactINR(row.to) : 'above'}</td>
                <td className="py-1 text-right">{row.rate}%</td>
                <td className="py-1 text-right tabular-nums">{formatINR(row.tax)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      {r.notes.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-zinc-500">{r.notes.map((t) => <li key={t}>{t}</li>)}</ul>}
    </div>
  )
}

export default function IncomeTaxCalculator() {
  const { state, set, link } = useShareableState(DEFAULTS)
  const res = useMemo(() => compareRegimes({
    age: state.age as AgeGroup,
    salary: n(state.salary),
    otherIncome: n(state.other),
    employerNps: n(state.enps),
    deductions: { c80: n(state.c80), d80: n(state.d80), nps: n(state.nps), homeLoan: n(state.home), hra: n(state.hra), other: n(state.oth) },
  }), [state])

  const summary = () => `Income tax ${TAX_YEAR_LABEL}\nIncome: ${formatINR(res.new.grossIncome)}\nNew regime: ${formatINR(res.new.totalTax)}\nOld regime: ${formatINR(res.old.totalTax)}\n${res.better === 'same' ? 'Both regimes cost the same.' : `${res.better === 'new' ? 'New' : 'Old'} regime saves ${formatINR(res.saving)}.`}`

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card className="print:hidden">
        <div className="space-y-4">
          <NumberField label="Salary or pension (gross, per year)" prefix="₹" value={state.salary} onChange={(v) => set({ salary: v })} hint={n(state.salary) ? rupeesInWords(n(state.salary)) : 'Before standard deduction, including bonus.'} />
          <NumberField label="Other income (per year)" prefix="₹" value={state.other} onChange={(v) => set({ other: v })} placeholder="0" hint="FD and savings interest, rent (after 30%), freelance profit. Not capital gains." />
          <SelectField label="Your age" value={state.age} onChange={(v) => set({ age: v })} options={[{ value: 'below60', label: 'Below 60' }, { value: 'senior', label: '60 to 79 (senior citizen)' }, { value: 'superSenior', label: '80 or above' }]} />
          <NumberField label="Employer's NPS contribution, 80CCD(2)" prefix="₹" value={state.enps} onChange={(v) => set({ enps: v })} placeholder="0" hint="Allowed in both regimes." />
          <fieldset className="space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <legend className="px-1 text-sm font-semibold">Old-regime deductions</legend>
            <NumberField label="80C: PPF, EPF, ELSS, LIC, tuition" prefix="₹" value={state.c80} onChange={(v) => set({ c80: v })} hint={`Capped at ${formatINR(OLD_CAPS.c80)}. Include your own PF.`} />
            <NumberField label="80D: health insurance" prefix="₹" value={state.d80} onChange={(v) => set({ d80: v })} hint="Up to ₹25,000 for you (₹50,000 if senior) plus parents." />
            <NumberField label="80CCD(1B): your own NPS" prefix="₹" value={state.nps} onChange={(v) => set({ nps: v })} placeholder="0" hint="Up to ₹50,000." />
            <NumberField label="Home-loan interest, 24(b)" prefix="₹" value={state.home} onChange={(v) => set({ home: v })} placeholder="0" hint="Self-occupied: up to ₹2,00,000." />
            <NumberField label="HRA exemption (exempt part)" prefix="₹" value={state.hra} onChange={(v) => set({ hra: v })} placeholder="0" />
            <NumberField label="Other: 80E, 80G, 80TTA..." prefix="₹" value={state.oth} onChange={(v) => set({ oth: v })} placeholder="0" />
          </fieldset>
        </div>
      </Card>
      <div className="min-w-0 space-y-6">
        <Card>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Better choice" value={res.better === 'same' ? 'Either' : res.better === 'new' ? 'New regime' : 'Old regime'} tone="good" />
            <Stat label="You save" value={formatINR(res.saving)} sub={res.saving ? `${formatINR(Math.round(res.saving / 12))} a month` : 'Same tax either way'} tone={res.saving ? 'good' : 'default'} />
            <Stat label="Tax year" value="FY 2026-27" sub="AY 2027-28, Budget 2026 rates" />
          </div>
          <div className="mt-5"><ShareBar getSummary={summary} getLink={link} /></div>
        </Card>
        <div className="grid gap-4 xl:grid-cols-2">
          <Breakdown r={res.new} best={res.better === 'new'} />
          <Breakdown r={res.old} best={res.better === 'old'} />
        </div>
        <Note>Estimate for resident individuals. New regime: nil up to ₹4 lakh, then 5% to 30% in ₹4 lakh steps, ₹75,000 standard deduction, and no tax up to ₹12 lakh taxable (₹12.75 lakh salary) thanks to the 87A rebate. Capital gains, agricultural income and special-rate income are not included. Check with a CA or the income-tax portal before you file.</Note>
      </div>
    </div>
  )
}
