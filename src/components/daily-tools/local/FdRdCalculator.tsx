'use client'

import { useMemo } from 'react'

import { fdMaturity, fdPayout, rdMaturity, type Compounding } from '@/lib/daily-tools/calc/deposit'
import { compactINR, formatINR, rupeesInWords } from '@/lib/daily-tools/calc/format'
import { useShareableState } from '../hooks'
import { Card, ErrorNote, NumberField, Note, parseNum, Segmented, SelectField, ShareBar, StackedBar, Stat } from '../ui'

const DEFAULTS = { type: 'fd', amount: '100000', rate: '7', years: '5', months: '0', comp: 'quarterly', senior: 'no', tds: 'no' }
const SENIOR_BONUS = 0.5

export default function FdRdCalculator() {
  const { state, set, link } = useShareableState(DEFAULTS)
  const amount = parseNum(state.amount)
  const baseRate = parseNum(state.rate)
  const rate = Number.isFinite(baseRate) ? baseRate + (state.senior === 'yes' ? SENIOR_BONUS : 0) : NaN
  const months = Math.round((parseNum(state.years) || 0) * 12 + (parseNum(state.months) || 0))
  const isFd = state.type === 'fd'

  const error = !(amount > 0) ? 'Enter the deposit amount.' : !(baseRate >= 0 && baseRate <= 20) ? 'Enter an interest rate between 0% and 20%.' : !(months >= 1 && months <= 600) ? 'Enter a tenure between 1 month and 50 years.' : ''
  const fd = useMemo(() => (!error && isFd ? fdMaturity(amount, rate, months, state.comp as Compounding) : null), [error, isFd, amount, rate, months, state.comp])
  const rd = useMemo(() => (!error && !isFd ? rdMaturity(amount, rate, months) : null), [error, isFd, amount, rate, months])

  const deposited = fd ? amount : rd ? rd.deposited : 0
  const maturity = fd ? fd.maturity : rd ? rd.maturity : 0
  const interest = maturity - deposited
  const yearsF = months / 12
  // Banks deduct 10% TDS when FD/RD interest at one bank crosses ₹50,000 a year (₹1 lakh for seniors) if PAN is given.
  const yearlyInterest = yearsF > 0 ? interest / yearsF : 0
  const tdsLimit = state.senior === 'yes' ? 100_000 : 50_000
  const tds = state.tds === 'yes' && yearlyInterest > tdsLimit ? interest * 0.1 : 0
  const tenureLabel = `${Math.floor(months / 12) ? `${Math.floor(months / 12)} yr ` : ''}${months % 12 ? `${months % 12} mo` : ''}`.trim()

  const summary = () => `${isFd ? 'Fixed deposit' : 'Recurring deposit'}: ${formatINR(amount)}${isFd ? '' : ' a month'} at ${rate}% for ${tenureLabel}\nYou deposit: ${formatINR(Math.round(deposited))}\nInterest: ${formatINR(Math.round(interest))}\nMaturity: ${formatINR(Math.round(maturity))}`

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card className="print:hidden">
        <div className="space-y-4">
          <Segmented label="Deposit type" value={state.type as 'fd' | 'rd'} onChange={(v) => set({ type: v, amount: v === 'fd' ? '100000' : '5000' })} options={[{ value: 'fd', label: 'Fixed deposit (FD)' }, { value: 'rd', label: 'Recurring deposit (RD)' }]} />
          <NumberField label={isFd ? 'Deposit amount' : 'Monthly instalment'} prefix="₹" value={state.amount} onChange={(v) => set({ amount: v })} hint={amount > 0 ? rupeesInWords(amount) : undefined} />
          <NumberField label="Interest rate (per year)" suffix="% p.a." value={state.rate} onChange={(v) => set({ rate: v })} hint="Bank FD rates are about 6% to 7.5% in late 2026; small finance banks pay more." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Years" value={state.years} onChange={(v) => set({ years: v })} inputMode="numeric" />
            <NumberField label="Months" value={state.months} onChange={(v) => set({ months: v })} inputMode="numeric" />
          </div>
          {isFd && <SelectField label="Interest compounding" value={state.comp} onChange={(v) => set({ comp: v })} options={[{ value: 'quarterly', label: 'Quarterly (most banks)' }, { value: 'monthly', label: 'Monthly' }, { value: 'halfYearly', label: 'Half-yearly' }, { value: 'yearly', label: 'Yearly' }]} />}
          <Segmented label="Senior citizen" value={state.senior as 'no' | 'yes'} onChange={(v) => set({ senior: v })} options={[{ value: 'no', label: 'Regular rate' }, { value: 'yes', label: 'Senior (+0.5%)' }]} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={state.tds === 'yes'} onChange={(e) => set({ tds: e.target.checked ? 'yes' : 'no' })} /> Show TDS the bank may deduct</label>
        </div>
      </Card>
      <div className="min-w-0 space-y-6">
        {error && <ErrorNote>{error}</ErrorNote>}
        {!error && (fd || rd) && (
          <>
            <Card>
              <div className="grid gap-3 sm:grid-cols-3">
                <Stat label="Maturity amount" value={compactINR(maturity)} sub={formatINR(Math.round(maturity))} tone="good" />
                <Stat label="Interest earned" value={compactINR(interest)} sub={formatINR(Math.round(interest))} />
                <Stat label="You deposit" value={compactINR(deposited)} sub={isFd ? 'once' : `${formatINR(amount)} × ${months} months`} />
              </div>
              <div className="mt-5"><StackedBar parts={[{ label: 'Deposited', value: deposited, color: '#3b82f6' }, { label: 'Interest', value: interest, color: '#10b981' }]} /></div>
              {fd && <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">Effective annual yield {(fd.effectiveYield * 100).toFixed(2)}% (because interest earns interest). Prefer regular income? A non-cumulative FD pays about {formatINR(Math.round(fdPayout(amount, rate, 'monthly')))} a month or {formatINR(Math.round(fdPayout(amount, rate, 'quarterly')))} a quarter.</p>}
              {state.tds === 'yes' && <p className="mt-3 text-sm">{tds > 0 ? <>Interest averages {formatINR(Math.round(yearlyInterest))} a year, above the {formatINR(tdsLimit)} limit, so the bank deducts 10% TDS: about <strong>{formatINR(Math.round(tds))}</strong> over the term (claim it back in your return if your income is below the taxable limit, or submit Form 15G/15H).</> : <>Average yearly interest ({formatINR(Math.round(yearlyInterest))}) stays under the {formatINR(tdsLimit)} TDS limit at one bank.</>}</p>}
              <div className="mt-5"><ShareBar getSummary={summary} getLink={link} /></div>
            </Card>
            {fd && fd.schedule.length > 1 && (
              <Card title="Balance year by year">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs uppercase text-zinc-500"><th className="py-1.5">Year</th><th className="py-1.5 text-right">Balance</th><th className="py-1.5 text-right">Interest that year</th></tr></thead>
                  <tbody>
                    {fd.schedule.map((s, i) => (
                      <tr key={s.year} className="border-t border-zinc-100 dark:border-zinc-800/60">
                        <td className="py-1.5">{s.year}</td>
                        <td className="py-1.5 text-right tabular-nums">{formatINR(Math.round(s.balance))}</td>
                        <td className="py-1.5 text-right tabular-nums">{formatINR(Math.round(s.balance - (i ? fd.schedule[i - 1].balance : amount)))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}
          </>
        )}
        <Note>FD uses compound interest at the chosen frequency; RD compounds quarterly on each instalment for the months it stays deposited, the same method banks publish. Interest is taxable at your slab rate every year, even on a cumulative FD. Deposits are insured by DICGC up to ₹5 lakh per bank.</Note>
      </div>
    </div>
  )
}
