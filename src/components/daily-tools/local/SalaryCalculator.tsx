'use client'

import { useMemo } from 'react'

import { ctcToInHand, type PfMode } from '@/lib/daily-tools/calc/salary'
import type { AgeGroup, Regime } from '@/lib/daily-tools/calc/tax'
import { compactINR, formatINR, rupeesInWords } from '@/lib/daily-tools/calc/format'
import { useShareableState } from '../hooks'
import { Card, NumberField, Note, parseNum, Segmented, SelectField, ShareBar, StackedBar, Stat } from '../ui'

const DEFAULTS = { ctc: '1200000', basic: '40', pf: 'capped', grat: 'yes', variable: '10', pt: '2400', regime: 'new', age: 'below60', c80: '', d80: '', hra: '' }
const n = (s: string) => { const v = parseNum(s); return Number.isFinite(v) && v > 0 ? v : 0 }

export default function SalaryCalculator() {
  const { state, set, link } = useShareableState(DEFAULTS)
  const r = useMemo(() => ctcToInHand({
    ctc: n(state.ctc),
    basicShare: n(state.basic) / 100,
    pf: state.pf as PfMode,
    gratuityInCtc: state.grat === 'yes',
    variableShare: n(state.variable) / 100,
    professionalTax: n(state.pt),
    regime: state.regime as Regime,
    age: state.age as AgeGroup,
    extraOldDeductions: { c80: n(state.c80), d80: n(state.d80), nps: 0, hra: n(state.hra), homeLoan: 0, other: 0 },
  }), [state])

  const ctc = n(state.ctc)
  const summary = () => `CTC ${formatINR(ctc)} → in-hand about ${formatINR(Math.round(r.monthlyInHand))} a month (${state.regime} tax regime).\nYearly take-home with bonus: ${formatINR(Math.round(r.annualTakeHome))}\nIncome tax: ${formatINR(r.tax.totalTax)} · Your PF: ${formatINR(Math.round(r.employeePf))}`

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card className="print:hidden">
        <div className="space-y-4">
          <NumberField label="CTC (cost to company, per year)" prefix="₹" value={state.ctc} onChange={(v) => set({ ctc: v })} hint={ctc ? rupeesInWords(ctc) : undefined} />
          <NumberField label="Basic pay as % of CTC" suffix="%" value={state.basic} onChange={(v) => set({ basic: v })} hint="Usually 40% to 50%. Check your offer letter." />
          <SelectField label="Provident fund (PF)" value={state.pf} onChange={(v) => set({ pf: v })} options={[{ value: 'capped', label: 'Capped: ₹1,800 a month each side' }, { value: 'full', label: '12% of full basic' }, { value: 'none', label: 'No PF' }]} />
          <NumberField label="Variable pay / bonus as % of CTC" suffix="%" value={state.variable} onChange={(v) => set({ variable: v })} placeholder="0" />
          <Segmented label="Gratuity inside CTC" value={state.grat as 'yes' | 'no'} onChange={(v) => set({ grat: v })} options={[{ value: 'yes', label: 'Gratuity in CTC' }, { value: 'no', label: 'Not in CTC' }]} />
          <NumberField label="Professional tax (per year)" prefix="₹" value={state.pt} onChange={(v) => set({ pt: v })} hint="₹2,400 to ₹2,500 in Maharashtra, Karnataka, West Bengal and others; nil in Delhi, UP, Haryana." />
          <Segmented label="Tax regime" value={state.regime as 'new' | 'old'} onChange={(v) => set({ regime: v })} options={[{ value: 'new', label: 'New regime' }, { value: 'old', label: 'Old regime' }]} />
          <SelectField label="Your age" value={state.age} onChange={(v) => set({ age: v })} options={[{ value: 'below60', label: 'Below 60' }, { value: 'senior', label: '60 to 79' }, { value: 'superSenior', label: '80 or above' }]} />
          {state.regime === 'old' && (
            <fieldset className="space-y-4 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
              <legend className="px-1 text-sm font-semibold">Old-regime extras</legend>
              <NumberField label="Other 80C (beyond your PF)" prefix="₹" value={state.c80} onChange={(v) => set({ c80: v })} placeholder="0" hint="Your PF already counts. 80C total is capped at ₹1.5 lakh." />
              <NumberField label="80D health insurance" prefix="₹" value={state.d80} onChange={(v) => set({ d80: v })} placeholder="0" />
              <NumberField label="HRA exemption (exempt part)" prefix="₹" value={state.hra} onChange={(v) => set({ hra: v })} placeholder="0" />
            </fieldset>
          )}
        </div>
      </Card>
      <div className="min-w-0 space-y-6">
        <Card>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="In-hand per month" value={formatINR(Math.round(r.monthlyInHand))} sub="Fixed pay, after PF, tax and PT" tone="good" />
            <Stat label="Average month with bonus" value={formatINR(Math.round(r.monthlyWithBonus))} sub="If the full bonus is paid" />
            <Stat label="Take-home per year" value={compactINR(r.annualTakeHome)} sub={formatINR(Math.round(r.annualTakeHome))} />
          </div>
          <div className="mt-5">
            <StackedBar parts={[
              { label: 'Take-home', value: r.annualTakeHome, color: '#10b981' },
              { label: 'Income tax', value: r.tax.totalTax, color: '#ef4444' },
              { label: 'PF (yours + employer)', value: r.employeePf + r.employerPf, color: '#3b82f6' },
              { label: 'Gratuity', value: r.gratuity, color: '#a855f7' },
              { label: 'Professional tax', value: r.professionalTax, color: '#a1a1aa' },
            ]} />
          </div>
          <div className="mt-5"><ShareBar getSummary={summary} getLink={link} /></div>
        </Card>
        <Card title="Where your CTC goes (yearly)">
          <dl className="space-y-1.5 text-sm">
            {([
              ['CTC', ctc],
              ['Employer PF (kept for you)', -r.employerPf],
              ['Gratuity provision (paid after 5 years)', -r.gratuity],
              ['Variable pay / bonus', -r.variable],
              ['Fixed gross salary', r.fixedGross],
              ['Your PF (12% of basic)', -r.employeePf],
              ['Professional tax', -r.professionalTax],
              ['Income tax on all pay', -r.tax.totalTax],
            ] as Array<[string, number]>).map(([k, v]) => (
              <div key={k} className={`flex justify-between gap-3 ${k === 'Fixed gross salary' ? 'border-t border-zinc-200 pt-1.5 font-medium dark:border-zinc-800' : ''}`}>
                <dt className="text-zinc-600 dark:text-zinc-400">{k}</dt>
                <dd className="tabular-nums">{v < 0 ? `− ${formatINR(Math.round(-v))}` : formatINR(Math.round(v))}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-zinc-500">Basic {formatINR(Math.round(r.basic))} a year ({formatINR(Math.round(r.basic / 12))} a month). Taxable income {formatINR(r.tax.taxableIncome)}, effective tax rate {(r.tax.effectiveRate * 100).toFixed(1)}%.</p>
        </Card>
        <Note>An estimate: real payslips differ with allowances, meal cards, insurance deductions and how the bonus is paid. Employer PF and gratuity are part of your CTC but do not reach your bank each month; both still belong to you. Tax uses FY 2026-27 rates.</Note>
      </div>
    </div>
  )
}
