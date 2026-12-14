'use client'

import { formatIN, formatINR, rupeesInWords } from '@/lib/daily-tools/calc/format'
import { chmodFromOctal } from '@/lib/daily-tools/more/dev'
import { parseNum } from '../ui'
import FormTool from './FormTool'
import type { Output, ToolDef, Values } from './types'

const num = (v: unknown) => parseNum(String(v ?? ''))
const pct = (x: number, d = 2) => `${formatIN(x, d)}%`
const ok = (x: number) => Number.isFinite(x)

// Normal distribution helpers for the A/B test.
function erf(x: number): number {
  const s = Math.sign(x); x = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * x)
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return s * y
}
const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2))
function normInv(p: number): number {
  // Acklam's approximation
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239]
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572]
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783]
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416]
  const q = p < 0.5 ? p : 1 - p
  let x: number
  if (q < 0.02425) { const r = Math.sqrt(-2 * Math.log(q)); x = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1) }
  else { const r = q - 0.5, s = r * r; x = (((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r / (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1) }
  return p < 0.5 ? x : -x
}

const randInt = (lo: number, hi: number) => { const span = hi - lo + 1; const buf = new Uint32Array(1); const lim = Math.floor(0x100000000 / span) * span; let x: number; do { crypto.getRandomValues(buf); x = buf[0] } while (x >= lim); return lo + (x % span) }

const COMPOUND: Record<string, number> = { Yearly: 1, 'Half-yearly': 2, Quarterly: 4, Monthly: 12, Daily: 365 }

export const DEFS: Record<string, ToolDef> = {
  'compound-interest-calculator': {
    fields: [
      { id: 'p', label: 'Starting amount', kind: 'number', prefix: '₹', default: '100000' },
      { id: 'r', label: 'Interest rate (per year)', kind: 'number', suffix: '%', default: '8' },
      { id: 't', label: 'Time', kind: 'number', suffix: 'years', default: '10' },
      { id: 'n', label: 'Compounded', kind: 'select', options: Object.keys(COMPOUND), default: 'Quarterly' },
      { id: 'm', label: 'Add every month (optional)', kind: 'number', prefix: '₹', default: '' },
      { id: 'infl', label: 'Inflation, to show today\'s value (optional)', kind: 'number', suffix: '%', default: '' },
    ],
    run: (v) => {
      const P = num(v.p), r = num(v.r) / 100, t = num(v.t), n = COMPOUND[v.n], m = num(v.m) || 0, inf = num(v.infl) / 100 || 0
      if (!ok(P) || !ok(r) || !ok(t) || t <= 0 || t > 100 || P < 0) return { error: 'Enter an amount, a rate and a time between 0 and 100 years.' }
      const rm = Math.pow(1 + r / n, n / 12) - 1
      let bal = P, invested = P
      const rows: Array<Array<string | number>> = []
      for (let mo = 1; mo <= Math.round(t * 12); mo++) {
        bal = bal * (1 + rm) + m; invested += m
        if (mo % 12 === 0 || mo === Math.round(t * 12)) rows.push([`Year ${formatIN(mo / 12, 1)}`, formatINR(invested), formatINR(bal - invested), formatINR(bal)])
      }
      const eff = Math.pow(1 + r / n, n) - 1
      const real = inf ? bal / Math.pow(1 + inf, t) : null
      return {
        stats: [
          { label: 'Maturity value', value: formatINR(bal), sub: rupeesInWords(Math.round(bal)), tone: 'good' },
          { label: 'Interest earned', value: formatINR(bal - invested), sub: `${formatIN(((bal - invested) / Math.max(1, invested)) * 100, 1)}% on what you put in` },
          { label: 'Total invested', value: formatINR(invested), sub: `Effective annual rate ${pct(eff * 100)}` },
          ...(real !== null ? [{ label: "In today's money", value: formatINR(real), sub: `After ${pct(inf * 100, 1)} yearly inflation` }] : []),
        ],
        table: { head: ['Year', 'Invested', 'Interest', 'Balance'], rows: rows.length > 40 ? rows.filter((_, i) => i % 5 === 4 || i === rows.length - 1) : rows },
        note: `Formula: A = P(1 + r/n)^(nt), with monthly additions compounded at the equivalent monthly rate. Doubling time at ${pct(r * 100, 1)}: about ${formatIN(Math.log(2) / Math.log(1 + eff), 1)} years (rule of 72: ${formatIN(72 / (r * 100 || 1), 1)}).`,
      }
    },
  },

  'roi-calculator': {
    fields: [
      { id: 'cost', label: 'Amount invested', kind: 'number', prefix: '₹', default: '50000' },
      { id: 'ret', label: 'Amount returned (final value)', kind: 'number', prefix: '₹', default: '72000' },
      { id: 'years', label: 'Over how long? (optional)', kind: 'number', suffix: 'years', default: '3' },
      { id: 'extra', label: 'Other costs: fees, tax, etc. (optional)', kind: 'number', prefix: '₹', default: '' },
    ],
    run: (v) => {
      const c = num(v.cost) + (num(v.extra) || 0), r = num(v.ret), y = num(v.years)
      if (!ok(c) || !ok(r) || c <= 0) return { error: 'Enter how much you invested and what it returned.' }
      const gain = r - c, roi = (gain / c) * 100
      const cagr = y > 0 && r > 0 ? (Math.pow(r / c, 1 / y) - 1) * 100 : null
      return { stats: [
        { label: 'Return on investment', value: pct(roi), tone: roi >= 0 ? 'good' : 'bad', sub: `${roi >= 0 ? 'Profit' : 'Loss'} of ${formatINR(Math.abs(gain))}` },
        { label: 'Annualised return (CAGR)', value: cagr === null ? '—' : pct(cagr), sub: cagr === null ? 'Add the time to see yearly growth' : `Over ${formatIN(y, 1)} years` },
        { label: 'Money multiple', value: `${formatIN(r / c, 2)}×`, sub: `${formatINR(c)} became ${formatINR(r)}` },
      ], note: 'ROI = (final value − total cost) ÷ total cost × 100. CAGR = (final ÷ cost)^(1 ÷ years) − 1: use it to compare investments held for different lengths of time.' }
    },
  },

  'tip-calculator': {
    fields: [
      { id: 'bill', label: 'Bill amount', kind: 'number', prefix: '₹', default: '2450' },
      { id: 'tip', label: 'Tip', kind: 'segmented', options: ['0', '5', '10', '12', '15', '20'].map((x) => ({ value: x, label: `${x}%` })), default: '10' },
      { id: 'custom', label: 'Or a custom tip %', kind: 'number', suffix: '%', default: '' },
      { id: 'people', label: 'Split between', kind: 'number', suffix: 'people', default: '4' },
      { id: 'sc', label: 'Service charge already on the bill?', kind: 'number', suffix: '%', default: '', hint: 'Many restaurants add 5 to 10%. Service charge is optional: you can ask for it to be removed.' },
      { id: 'round', label: 'Round each share up to the next ₹10', kind: 'checkbox', default: false },
    ],
    run: (v) => {
      const bill = num(v.bill), tipPct = v.custom !== '' && ok(num(v.custom)) ? num(v.custom) : Number(v.tip), people = Math.max(1, Math.floor(num(v.people) || 1)), sc = num(v.sc) || 0
      if (!ok(bill) || bill <= 0) return { error: 'Enter the bill amount.' }
      const tip = (bill * tipPct) / 100
      const total = bill + tip
      let each = total / people
      if (v.round) each = Math.ceil(each / 10) * 10
      return { stats: [
        { label: 'Tip', value: formatINR(tip, true), sub: `${formatIN(tipPct, 1)}% of the bill` },
        { label: 'Total to pay', value: formatINR(v.round ? each * people : total, true) },
        { label: 'Each person pays', value: formatINR(each, true), sub: `${people} ${people === 1 ? 'person' : 'people'}`, tone: 'good' },
      ], note: sc ? `The bill already includes a ${formatIN(sc, 1)}% service charge (${formatINR((bill * sc) / (100 + sc), true)}). Adding a tip on top means tipping twice.` : 'In India a 5 to 10% tip is common at sit-down restaurants; check the bill for a service charge first.' }
    },
  },

  'ab-test-calculator': {
    fields: [
      { id: 'va', label: 'Visitors in A (control)', kind: 'number', default: '5000' },
      { id: 'ca', label: 'Conversions in A', kind: 'number', default: '200' },
      { id: 'vb', label: 'Visitors in B (variant)', kind: 'number', default: '5000' },
      { id: 'cb', label: 'Conversions in B', kind: 'number', default: '245' },
      { id: 'conf', label: 'Confidence level', kind: 'segmented', options: ['90', '95', '99'].map((x) => ({ value: x, label: `${x}%` })), default: '95' },
    ],
    run: (v) => {
      const va = num(v.va), ca = num(v.ca), vb = num(v.vb), cb = num(v.cb), conf = Number(v.conf) / 100
      if ([va, ca, vb, cb].some((x) => !ok(x) || x < 0) || va === 0 || vb === 0) return { error: 'Enter visitors and conversions for both versions.' }
      if (ca > va || cb > vb) return { error: 'Conversions cannot be more than visitors.' }
      const pa = ca / va, pb = cb / vb, pp = (ca + cb) / (va + vb)
      const se = Math.sqrt(pp * (1 - pp) * (1 / va + 1 / vb))
      const z = se ? (pb - pa) / se : 0
      const p = 2 * (1 - normCdf(Math.abs(z)))
      const sig = p < 1 - conf
      const lift = pa ? ((pb - pa) / pa) * 100 : 0
      const seDiff = Math.sqrt((pa * (1 - pa)) / va + (pb * (1 - pb)) / vb)
      const zc = normInv(1 - (1 - conf) / 2)
      const lo = (pb - pa - zc * seDiff) * 100, hi = (pb - pa + zc * seDiff) * 100
      // Sample size per variant to detect the observed lift with 80% power.
      const delta = Math.abs(pb - pa)
      const need = delta ? Math.ceil(Math.pow(zc + 0.8416, 2) * (pa * (1 - pa) + pb * (1 - pb)) / (delta * delta)) : Infinity
      return { stats: [
        { label: 'A converts at', value: pct(pa * 100) },
        { label: 'B converts at', value: pct(pb * 100), sub: `${lift >= 0 ? '+' : ''}${formatIN(lift, 1)}% relative change`, tone: lift >= 0 ? 'good' : 'bad' },
        { label: 'Result', value: sig ? `${pb > pa ? 'B' : 'A'} wins` : 'Not significant yet', tone: sig ? 'good' : 'warn', sub: `p-value ${p < 0.0001 ? '< 0.0001' : formatIN(p, 4)} · z = ${formatIN(z, 2)}` },
      ], note: <>Difference in conversion rate: {formatIN(lo, 2)} to {formatIN(hi, 2)} percentage points ({Math.round(conf * 100)}% confidence interval). {sig ? 'The interval does not include zero, so the difference is unlikely to be chance.' : `To reliably detect a difference this size you need about ${ok(need) ? formatIN(need, 0) : '—'} visitors per version (80% power).`} Two-sided two-proportion z-test. Decide the sample size before you start and do not stop the test the moment it turns significant.</> }
    },
  },

  'cpm-calculator': {
    fields: [
      { id: 'mode', label: 'Calculate', kind: 'segmented', options: [{ value: 'cpm', label: 'CPM' }, { value: 'cost', label: 'Campaign cost' }, { value: 'imp', label: 'Impressions' }], default: 'cpm' },
      { id: 'cost', label: 'Campaign cost', kind: 'number', prefix: '₹', default: '25000', show: (v) => v.mode !== 'cost' },
      { id: 'imp', label: 'Impressions', kind: 'number', default: '500000', show: (v) => v.mode !== 'imp' },
      { id: 'cpm', label: 'CPM (cost per 1,000 impressions)', kind: 'number', prefix: '₹', default: '50', show: (v) => v.mode !== 'cpm' },
      { id: 'clicks', label: 'Clicks (optional)', kind: 'number', default: '4500' },
      { id: 'conv', label: 'Conversions / sales (optional)', kind: 'number', default: '' },
      { id: 'revenue', label: 'Revenue from the campaign (optional)', kind: 'number', prefix: '₹', default: '' },
    ],
    run: (v) => {
      let cost = num(v.cost), imp = num(v.imp), cpm = num(v.cpm)
      if (v.mode === 'cpm') cpm = (cost / imp) * 1000
      else if (v.mode === 'cost') cost = (cpm * imp) / 1000
      else imp = (cost / cpm) * 1000
      if (![cost, imp, cpm].every((x) => ok(x) && x > 0)) return { error: 'Fill in the two numbers above.' }
      const clicks = num(v.clicks), conv = num(v.conv), rev = num(v.revenue)
      const stats: Output['stats'] = [
        { label: 'CPM', value: formatINR(cpm, true), sub: 'Cost per 1,000 impressions' },
        { label: 'Campaign cost', value: formatINR(cost, true) },
        { label: 'Impressions', value: formatIN(imp, 0) },
      ]
      if (ok(clicks) && clicks > 0) stats.push({ label: 'CTR', value: pct((clicks / imp) * 100), sub: `${formatIN(clicks, 0)} clicks` }, { label: 'CPC', value: formatINR(cost / clicks, true), sub: 'Cost per click' })
      if (ok(conv) && conv > 0) stats.push({ label: 'CPA', value: formatINR(cost / conv, true), sub: `Cost per conversion${ok(clicks) && clicks > 0 ? ` · ${pct((conv / clicks) * 100)} of clicks convert` : ''}` })
      if (ok(rev) && rev > 0) stats.push({ label: 'ROAS', value: `${formatIN(rev / cost, 2)}×`, sub: `${formatINR(rev - cost)} ${rev >= cost ? 'profit' : 'loss'} before other costs`, tone: rev >= cost ? 'good' : 'bad' })
      return { stats, note: 'CPM = cost ÷ impressions × 1,000 · CTR = clicks ÷ impressions · CPC = cost ÷ clicks · CPA = cost ÷ conversions · ROAS = revenue ÷ ad spend.' }
    },
  },

  'gold-price-calculator': {
    fields: [
      { id: 'rate', label: "Today's 24K gold rate", kind: 'number', prefix: '₹', suffix: 'per 10 g', default: '', placeholder: 'Check your jeweller or a news site', hint: 'Rates change daily and differ by city. Enter the 24K (999) rate you were quoted.' },
      { id: 'w', label: 'Weight', kind: 'number', suffix: 'grams', default: '10' },
      { id: 'k', label: 'Purity', kind: 'select', options: [{ value: '24', label: '24K (99.9%)' }, { value: '22', label: '22K (91.6%) jewellery' }, { value: '18', label: '18K (75%)' }, { value: '14', label: '14K (58.5%)' }], default: '22' },
      { id: 'mc', label: 'Making charges', kind: 'number', default: '12' },
      { id: 'mct', label: 'Making charges are', kind: 'segmented', options: [{ value: 'pct', label: '% of gold value' }, { value: 'pg', label: '₹ per gram' }, { value: 'flat', label: 'Flat ₹' }], default: 'pct' },
      { id: 'gst', label: 'Add 3% GST on gold + making (as on your bill)', kind: 'checkbox', default: true },
    ],
    run: (v) => {
      const rate = num(v.rate), w = num(v.w), k = Number(v.k), mc = num(v.mc) || 0
      if (!ok(rate) || rate <= 0) return { note: "Enter today's 24K rate per 10 grams to see the price." }
      if (!ok(w) || w <= 0) return { error: 'Enter the weight in grams.' }
      const purity = { 24: 0.999, 22: 0.916, 18: 0.75, 14: 0.585 }[k as 24 | 22 | 18 | 14]
      const perGram = (rate / 10) * (purity / 0.999)
      const gold = perGram * w
      const making = v.mct === 'pct' ? (gold * mc) / 100 : v.mct === 'pg' ? mc * w : mc
      const gst = v.gst ? (gold + making) * 0.03 : 0
      const total = gold + making + gst
      return { stats: [
        { label: 'You pay', value: formatINR(total), tone: 'good', sub: rupeesInWords(Math.round(total)) },
        { label: `${k}K gold value`, value: formatINR(gold), sub: `${formatINR(perGram, true)} per gram` },
        { label: 'Making charges', value: formatINR(making), sub: `${formatIN((making / gold) * 100, 1)}% of the gold value` },
        { label: 'GST', value: formatINR(gst), sub: v.gst ? '3% on gold and making' : 'Not added' },
      ], note: 'Ask for a BIS hallmark (HUID) on jewellery. When you sell or exchange, jewellers usually pay only the gold value: making charges and GST are not returned.' }
    },
  },

  'grade-calculator': {
    fields: [
      { id: 'marks', label: 'Marks, one subject per line', kind: 'textarea', rows: 6, default: 'English 78/100\nMaths 91/100\nScience 85/100\nSocial Science 72/100\nHindi 88/100', hint: 'Write "Subject marks/total". The total defaults to 100.' },
      { id: 'cbse', label: 'Grading scale', kind: 'select', options: [{ value: 'cbse', label: 'CBSE 9-point (A1–E)' }, { value: 'us', label: 'US letter grade (A–F, 4.0 GPA)' }], default: 'cbse' },
      { id: 'cgpa', label: 'Or convert a CGPA to percentage', kind: 'number', suffix: '/ 10', default: '' },
    ],
    run: (v) => {
      const out: Output = { stats: [] }
      const cg = num(v.cgpa)
      if (ok(cg) && cg > 0) {
        if (cg > 10) return { error: 'CGPA is out of 10.' }
        out.stats!.push({ label: `CGPA ${formatIN(cg, 2)} as percentage`, value: pct(cg * 9.5, 1), sub: 'CBSE formula: CGPA × 9.5. Many universities use their own factor: check yours.' })
      }
      const rows = String(v.marks).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const m = l.match(/^(.*?)[\s:,-]*(\d+(?:\.\d+)?)\s*(?:\/\s*(\d+(?:\.\d+)?))?\s*$/)
        if (!m) return null
        return { name: m[1].trim() || 'Subject', got: Number(m[2]), total: Number(m[3] ?? 100) }
      }).filter((r): r is { name: string; got: number; total: number } => !!r && r.total > 0 && r.got <= r.total)
      if (!rows.length) return out.stats!.length ? out : { error: 'Write each subject like "Maths 91/100".' }
      const grade = (p: number) => v.cbse === 'cbse'
        ? (p > 90 ? ['A1', 10] : p > 80 ? ['A2', 9] : p > 70 ? ['B1', 8] : p > 60 ? ['B2', 7] : p > 50 ? ['C1', 6] : p > 40 ? ['C2', 5] : p > 32 ? ['D', 4] : ['E', 0]) as [string, number]
        : (p >= 93 ? ['A', 4] : p >= 90 ? ['A−', 3.7] : p >= 87 ? ['B+', 3.3] : p >= 83 ? ['B', 3] : p >= 80 ? ['B−', 2.7] : p >= 77 ? ['C+', 2.3] : p >= 73 ? ['C', 2] : p >= 70 ? ['C−', 1.7] : p >= 67 ? ['D+', 1.3] : p >= 60 ? ['D', 1] : ['F', 0]) as [string, number]
      const got = rows.reduce((a, r) => a + r.got, 0), total = rows.reduce((a, r) => a + r.total, 0)
      const percent = (got / total) * 100
      const points = rows.map((r) => grade((r.got / r.total) * 100)[1])
      const avgPts = points.reduce((a, b) => a + b, 0) / points.length
      out.stats!.unshift(
        { label: 'Percentage', value: pct(percent, 2), sub: `${formatIN(got, 1)} of ${formatIN(total, 1)} marks`, tone: 'good' },
        { label: v.cbse === 'cbse' ? 'CGPA (average grade point)' : 'GPA', value: formatIN(avgPts, 2), sub: v.cbse === 'cbse' ? `About ${pct(avgPts * 9.5, 1)} by CGPA × 9.5` : 'Unweighted, 4.0 scale' },
        { label: 'Overall grade', value: grade(percent)[0] },
      )
      out.table = { head: ['Subject', 'Marks', '%', 'Grade'], rows: rows.map((r) => { const p = (r.got / r.total) * 100; return [r.name, `${r.got}/${r.total}`, formatIN(p, 1), grade(p)[0]] }) }
      return out
    },
  },

  'ppf-calculator': {
    fields: [
      { id: 'dep', label: 'Yearly deposit', kind: 'number', prefix: '₹', default: '150000', hint: 'Between ₹500 and ₹1,50,000 a year.' },
      { id: 'rate', label: 'Interest rate', kind: 'number', suffix: '% a year', default: '7.1', hint: 'The government sets the PPF rate every quarter. 7.1% has applied since April 2020: check the current rate.' },
      { id: 'yrs', label: 'Keep it for', kind: 'segmented', options: [{ value: '15', label: '15 years' }, { value: '20', label: '20 (+1 extension)' }, { value: '25', label: '25 (+2)' }, { value: '30', label: '30 (+3)' }], default: '15' },
      { id: 'when', label: 'Deposit timing', kind: 'segmented', options: [{ value: 'start', label: 'By 5 April each year' }, { value: 'end', label: 'At year end' }], default: 'start' },
    ],
    run: (v) => {
      const dep = num(v.dep), r = num(v.rate) / 100, yrs = Number(v.yrs)
      if (!ok(dep) || dep < 500 || dep > 150000) return { error: 'PPF allows ₹500 to ₹1,50,000 a year.' }
      if (!ok(r) || r <= 0 || r > 0.2) return { error: 'Enter the interest rate (for example 7.1).' }
      let bal = 0
      const rows: Array<Array<string | number>> = []
      for (let y = 1; y <= yrs; y++) {
        const start = bal
        const interest = v.when === 'start' ? (bal + dep) * r : bal * r
        bal = bal + dep + interest
        rows.push([y, formatINR(dep), formatINR(interest), formatINR(bal)])
        void start
      }
      const invested = dep * yrs
      return { stats: [
        { label: 'Maturity value', value: formatINR(bal), sub: rupeesInWords(Math.round(bal)), tone: 'good' },
        { label: 'Total deposited', value: formatINR(invested) },
        { label: 'Interest earned (tax-free)', value: formatINR(bal - invested), sub: `${formatIN(((bal - invested) / invested) * 100, 0)}% on deposits` },
      ], table: { head: ['Year', 'Deposit', 'Interest', 'Balance'], rows }, note: 'PPF is EEE: deposits qualify for Section 80C (old regime), and interest and maturity are tax-free. Interest is worked out monthly on the lowest balance between the 5th and month end and credited once a year, so depositing by 5 April earns the most. Partial withdrawals are allowed from year 7.' }
    },
  },

  'village-interest-calculator': {
    intro: <>Works the way interest is spoken in villages and markets: <b>“2 rupaye sekda”</b> means ₹2 a month on every ₹100 (24% a year).</>,
    fields: [
      { id: 'p', label: 'Amount lent or borrowed (mool)', kind: 'number', prefix: '₹', default: '50000' },
      { id: 'r', label: 'Rate: rupees per ₹100 per month', kind: 'number', suffix: '₹ sekda', default: '2' },
      { id: 'from', label: 'From date', kind: 'date', default: '' },
      { id: 'to', label: 'To date', kind: 'date', default: '' },
      { id: 'y', label: 'Or years', kind: 'number', default: '1', show: (v) => !v.from || !v.to },
      { id: 'm', label: 'months', kind: 'number', default: '0', show: (v) => !v.from || !v.to },
      { id: 'd', label: 'days', kind: 'number', default: '0', show: (v) => !v.from || !v.to },
      { id: 'type', label: 'Interest type', kind: 'segmented', options: [{ value: 'simple', label: 'Simple (byaj)' }, { value: 'yearly', label: 'Compound yearly' }], default: 'simple' },
    ],
    run: (v) => {
      const P = num(v.p), r = num(v.r)
      if (!ok(P) || P <= 0 || !ok(r) || r < 0) return { error: 'Enter the amount and the rate.' }
      let months: number, label: string
      if (v.from && v.to) {
        const a = new Date(v.from), b = new Date(v.to)
        if (!(b > a)) return { error: 'The "to" date must be after the "from" date.' }
        let mm = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
        let dd = b.getDate() - a.getDate()
        if (dd < 0) { mm -= 1; dd += 30 }
        months = mm + dd / 30
        label = `${Math.floor(mm / 12)} years, ${mm % 12} months, ${dd} days`
      } else {
        const y = num(v.y) || 0, m = num(v.m) || 0, d = num(v.d) || 0
        months = y * 12 + m + d / 30
        label = `${y} years, ${m} months, ${d} days`
      }
      if (months <= 0) return { error: 'Enter the time period.' }
      const annual = r * 12
      let interest: number
      if (v.type === 'simple') interest = (P * r * months) / 100
      else { const yrs = Math.floor(months / 12); const rest = months - yrs * 12; const afterYears = P * Math.pow(1 + annual / 100, yrs); interest = afterYears * (1 + (annual / 100) * (rest / 12)) - P }
      return { stats: [
        { label: 'Interest (byaj)', value: formatINR(interest, true), sub: rupeesInWords(Math.round(interest)) },
        { label: 'Total to repay', value: formatINR(P + interest, true), tone: 'good' },
        { label: 'Same as', value: `${formatIN(annual, 2)}% a year`, sub: `${formatINR((P * r) / 100, true)} every month · ${label}` },
      ], note: `Months are counted as 30 days, the usual way in hand calculations.${annual > 24 ? ' This rate is far above bank loan rates: compare a bank, NBFC or cooperative loan before borrowing.' : ''}` }
    },
  },

  'youtube-money-calculator': {
    fields: [
      { id: 'views', label: 'Views per day', kind: 'number', default: '20000' },
      { id: 'niche', label: 'Channel topic', kind: 'select', options: [
        { value: '25-70', label: 'General / entertainment' }, { value: '15-45', label: 'Vlogs, comedy, music' }, { value: '10-35', label: 'Gaming' }, { value: '40-120', label: 'Education & how-to' },
        { value: '60-180', label: 'Tech & gadgets' }, { value: '100-350', label: 'Finance, business, investing' }, { value: '35-100', label: 'Health & fitness' }, { value: '1-6', label: 'Shorts only' },
      ], default: '25-70', hint: 'RPM is what you earn per 1,000 views after YouTube’s share. These are typical ranges for an Indian audience; US and UK viewers pay several times more.' },
      { id: 'rpm', label: 'Or your own RPM (from YouTube Studio)', kind: 'number', prefix: '₹', default: '' },
      { id: 'mon', label: 'Share of views that are monetised', kind: 'range', min: 30, max: 100, default: '80', suffix: '%' },
    ],
    run: (v) => {
      const views = num(v.views)
      if (!ok(views) || views <= 0) return { error: 'Enter your average daily views.' }
      const own = num(v.rpm)
      const [lo, hi] = ok(own) && own > 0 ? [own, own] : String(v.niche).split('-').map(Number)
      const share = Number(v.mon) / 100
      const per = (days: number, rpm: number) => (views * days * share * rpm) / 1000
      const range = (days: number) => (lo === hi ? formatINR(per(days, lo)) : `${formatINR(per(days, lo))} – ${formatINR(per(days, hi))}`)
      return { stats: [
        { label: 'Per day', value: range(1) },
        { label: 'Per month', value: range(30), tone: 'good' },
        { label: 'Per year', value: range(365) },
      ], note: 'An estimate, not a promise: real earnings depend on viewer country, season (Q4 pays most), video length, ad blockers and how many viewers watch ads. You need the YouTube Partner Programme (1,000 subscribers and 4,000 watch hours, or 10 million Shorts views in 90 days) before ads pay. Sponsorships often pay more than ads.' }
    },
  },

  'engagement-rate-calculator': {
    fields: [
      { id: 'platform', label: 'Platform', kind: 'segmented', options: ['Instagram', 'TikTok', 'LinkedIn', 'X', 'Facebook', 'YouTube'], default: 'Instagram' },
      { id: 'followers', label: 'Followers', kind: 'number', default: '12500' },
      { id: 'likes', label: 'Likes (total across the posts)', kind: 'number', default: '4200' },
      { id: 'comments', label: 'Comments', kind: 'number', default: '310' },
      { id: 'shares', label: 'Shares + saves (optional)', kind: 'number', default: '180' },
      { id: 'posts', label: 'Number of posts counted', kind: 'number', default: '10' },
      { id: 'reach', label: 'Average reach per post (optional)', kind: 'number', default: '', hint: 'From Insights. Reach-based rates are the fairest way to compare posts.' },
    ],
    run: (v) => {
      const f = num(v.followers), posts = Math.max(1, num(v.posts) || 1), reach = num(v.reach)
      const inter = (num(v.likes) || 0) + (num(v.comments) || 0) + (num(v.shares) || 0)
      if (!ok(f) || f <= 0) return { error: 'Enter the follower count.' }
      const perPost = inter / posts
      const er = (perPost / f) * 100
      const bench: Record<string, [number, number]> = { Instagram: [1, 3.5], TikTok: [3, 9], LinkedIn: [2, 5], X: [0.3, 1], Facebook: [0.5, 1.5], YouTube: [2, 5] }
      const [lo, hi] = bench[v.platform]
      const tone = er >= hi ? 'good' : er >= lo ? 'default' : 'warn'
      return { stats: [
        { label: 'Engagement rate (by followers)', value: pct(er), tone, sub: er >= hi ? 'Above typical for this platform' : er >= lo ? 'In the typical range' : 'Below the typical range' },
        { label: 'Average interactions per post', value: formatIN(perPost, 0) },
        { label: 'By reach', value: ok(reach) && reach > 0 ? pct((perPost / reach) * 100) : '—', sub: ok(reach) && reach > 0 ? 'Interactions ÷ people reached' : 'Add reach to see this' },
      ], note: `Typical ${v.platform} engagement is roughly ${lo}% to ${hi}%, and smaller accounts usually score higher than big ones. Engagement rate = (likes + comments + shares + saves) ÷ posts ÷ followers × 100. Use the same posts and the same formula when comparing accounts.` }
    },
  },

  'aspect-ratio-calculator': {
    fields: [
      { id: 'w', label: 'Width', kind: 'number', suffix: 'px', default: '1920' },
      { id: 'h', label: 'Height', kind: 'number', suffix: 'px', default: '1080' },
      { id: 'nw', label: 'New width (to find the height)', kind: 'number', suffix: 'px', default: '1280' },
      { id: 'nh', label: 'Or new height (to find the width)', kind: 'number', suffix: 'px', default: '' },
    ],
    run: (v) => {
      const w = num(v.w), h = num(v.h)
      if (!ok(w) || !ok(h) || w <= 0 || h <= 0) return { error: 'Enter a width and a height.' }
      const g = (a: number, b: number): number => (b < 0.0001 ? a : g(b, a % b))
      const scale = Number.isInteger(w) && Number.isInteger(h) ? 1 : 1000
      const d = g(Math.round(w * scale), Math.round(h * scale))
      const rw = Math.round(w * scale) / d, rh = Math.round(h * scale) / d
      const known: Record<string, string> = { '16:9': 'HD video, YouTube, TVs', '9:16': 'Reels, Shorts, Stories, TikTok', '4:3': 'Older screens, iPad', '3:2': 'DSLR photos', '1:1': 'Square posts', '4:5': 'Instagram portrait post', '21:9': 'Ultrawide', '16:10': 'Laptops (MacBook)', '2:3': 'Pinterest pins, portrait photos', '1.91:1': 'Link previews (Open Graph)' }
      const ratio = `${rw}:${rh}`
      const nw = num(v.nw), nh = num(v.nh)
      const stats: Output['stats'] = [{ label: 'Aspect ratio', value: rw > 100 || rh > 100 ? `${formatIN(w / h, 3)}:1` : ratio, sub: known[ratio] ?? `${formatIN(w / h, 4)} : 1` }]
      if (ok(nw) && nw > 0) stats.push({ label: `Height at ${formatIN(nw, 0)} px wide`, value: `${formatIN((nw * h) / w, 1)} px`, tone: 'good' })
      if (ok(nh) && nh > 0) stats.push({ label: `Width at ${formatIN(nh, 0)} px high`, value: `${formatIN((nh * w) / h, 1)} px`, tone: 'good' })
      return { stats, view: (
        <div className="flex items-center justify-center rounded-2xl bg-zinc-100 p-6 dark:bg-zinc-950/50">
          <div className="flex items-center justify-center rounded-lg border-2 border-orange-500 bg-orange-500/10 text-sm font-semibold text-orange-700 dark:text-orange-300" style={{ aspectRatio: `${w} / ${h}`, width: w >= h ? 'min(100%, 320px)' : 'auto', height: w < h ? '220px' : 'auto' }}>{ratio}</div>
        </div>
      ), table: { head: ['Common size', 'Width × height'], rows: [480, 720, 1080, 1440, 2160].map((base) => (w >= h ? [`${base}p`, `${Math.round((base * w) / h)} × ${base}`] : [`${base} wide`, `${base} × ${Math.round((base * h) / w)}`])) } }
    },
  },

  'px-to-rem-converter': {
    fields: [
      { id: 'base', label: 'Root font size', kind: 'number', suffix: 'px', default: '16', hint: 'Browsers default to 16px.' },
      { id: 'dir', label: 'Convert', kind: 'segmented', options: [{ value: 'px', label: 'px → rem' }, { value: 'rem', label: 'rem → px' }], default: 'px' },
      { id: 'vals', label: 'Values (several allowed: spaces, commas or new lines)', kind: 'textarea', rows: 3, default: '12 14 16 18 24 32 48', mono: true },
    ],
    run: (v) => {
      const base = num(v.base)
      if (!ok(base) || base <= 0) return { error: 'Enter the root font size.' }
      const vals = String(v.vals).split(/[\s,;]+/).map((x) => parseFloat(x.replace(/px|rem|em/gi, ''))).filter((x) => ok(x))
      if (!vals.length) return { error: 'Type at least one value.' }
      const conv = (x: number) => (v.dir === 'px' ? x / base : x * base)
      const unit = v.dir === 'px' ? 'rem' : 'px'
      const fmt = (x: number) => `${+conv(x).toFixed(4)}${unit}`
      return { stats: vals.length === 1 ? [{ label: `${vals[0]}${v.dir === 'px' ? 'px' : 'rem'}`, value: fmt(vals[0]), tone: 'good' }] : undefined,
        table: { head: [v.dir === 'px' ? 'px' : 'rem', unit, 'Tailwind spacing'], rows: vals.map((x) => [x, fmt(x), v.dir === 'px' && base === 16 && Number.isInteger(x / 4) ? `${x / 4} (e.g. p-${x / 4})` : '—']) },
        blocks: [{ label: 'CSS', text: vals.map((x) => fmt(x)).join(' ') }] }
    },
  },

  'chmod-calculator': {
    fields: [
      { id: 'oct', label: 'Numeric (octal) permission', kind: 'text', default: '755', mono: true, placeholder: 'e.g. 644, 755, 2775' },
      { id: 'file', label: 'File or folder name (for the command)', kind: 'text', default: 'script.sh', mono: true },
      { id: 'rec', label: 'Apply to everything inside a folder (-R)', kind: 'checkbox', default: false },
    ],
    run: (v) => {
      const raw = String(v.oct).trim()
      let octal = raw
      if (/^[-dl]?[rwxsStT-]{9}$/.test(raw)) {
        const s = raw.slice(-9)
        const d = [0, 1, 2].map((g) => (s[g * 3] !== '-' ? 4 : 0) + (s[g * 3 + 1] !== '-' ? 2 : 0) + (/[xst]/.test(s[g * 3 + 2]) ? 1 : 0))
        const sp = (/[sS]/.test(s[2]) ? 4 : 0) + (/[sS]/.test(s[5]) ? 2 : 0) + (/[tT]/.test(s[8]) ? 1 : 0)
        octal = `${sp || ''}${d.join('')}`
      }
      const r = chmodFromOctal(octal)
      if (!r.ok) return { error: 'Enter 3 or 4 digits from 0 to 7 (like 755), or a symbolic string (like rwxr-xr-x).' }
      const who = ['Owner', 'Group', 'Others']
      const file = String(v.file).trim() || 'file'
      return {
        stats: [{ label: 'Octal', value: octal }, { label: 'Symbolic', value: <span className="font-mono">{r.symbolic}</span>, sub: r.special || undefined }],
        table: { head: ['', 'Read', 'Write', 'Execute'], rows: who.map((w, i) => [w, r.bits[i * 3] ? '✓' : '—', r.bits[i * 3 + 1] ? '✓' : '—', r.bits[i * 3 + 2] ? '✓' : '—']) },
        blocks: [{ label: 'Command', text: `chmod ${v.rec ? '-R ' : ''}${octal} ${/\s/.test(file) ? `"${file}"` : file}` }],
        note: { '644': 'Typical for files: owner can edit, everyone can read.', '755': 'Typical for folders and scripts: everyone can read and run, only the owner can change.', '600': 'Private file (SSH keys need this).', '700': 'Private folder or script.', '777': 'Anyone can change or run it. Avoid on servers: it is a security risk.', '666': 'Anyone can edit. Rarely what you want.' }[octal.slice(-3)] ?? 'Read = 4, write = 2, execute = 1: add them up for each of owner, group and others.',
      }
    },
  },

  'timestamp-converter': {
    fields: [
      { id: 'input', label: 'Unix timestamp or date', kind: 'text', default: '', mono: true, placeholder: 'e.g. 1765704600, 1765704600000 or 2026-12-14 15:00', hint: 'Leave empty for the current time.' },
      { id: 'tz', label: 'Show in time zone', kind: 'select', options: ['Asia/Kolkata', 'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'], default: 'Asia/Kolkata' },
    ],
    run: (v) => {
      const s = String(v.input).trim()
      let d: Date
      if (!s) d = new Date()
      else if (/^-?\d{1,16}(\.\d+)?$/.test(s)) { const n = Number(s); d = new Date(Math.abs(n) >= 1e11 ? n : n * 1000) }
      else d = new Date(s)
      if (Number.isNaN(d.getTime())) return { error: 'Could not read that. Use a Unix timestamp (seconds or milliseconds) or a date like 2026-12-14 15:30.' }
      const tz = String(v.tz)
      const fmt = new Intl.DateTimeFormat('en-IN', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' }).format(d)
      const diff = (d.getTime() - Date.now()) / 1000
      const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
      const abs = Math.abs(diff)
      const rel = abs < 60 ? rtf.format(Math.round(diff), 'second') : abs < 3600 ? rtf.format(Math.round(diff / 60), 'minute') : abs < 86400 ? rtf.format(Math.round(diff / 3600), 'hour') : abs < 86400 * 60 ? rtf.format(Math.round(diff / 86400), 'day') : abs < 86400 * 730 ? rtf.format(Math.round(diff / 2592000), 'month') : rtf.format(Math.round(diff / 31536000), 'year')
      return {
        stats: [{ label: 'Unix seconds', value: Math.floor(d.getTime() / 1000) }, { label: 'Relative', value: rel }, { label: tz, value: <span className="text-base">{fmt}</span> }],
        blocks: [
          { label: 'ISO 8601 (UTC)', text: d.toISOString() },
          { label: 'Milliseconds', text: String(d.getTime()) },
          { label: 'RFC 2822 / HTTP date', text: d.toUTCString() },
          { label: 'Your browser’s local time', text: d.toString() },
        ],
      }
    },
  },

  'random-number-generator': {
    live: false, action: 'Generate',
    fields: [
      { id: 'min', label: 'From', kind: 'number', default: '1' },
      { id: 'max', label: 'To', kind: 'number', default: '100' },
      { id: 'count', label: 'How many', kind: 'number', default: '1' },
      { id: 'unique', label: 'No repeats', kind: 'checkbox', default: true },
      { id: 'sort', label: 'Sort the results', kind: 'checkbox', default: false },
    ],
    run: (v) => {
      const lo = Math.ceil(num(v.min)), hi = Math.floor(num(v.max)), count = Math.floor(num(v.count) || 1)
      if (![lo, hi].every(ok) || lo > hi) return { error: '"From" must be a whole number below "To".' }
      if (count < 1 || count > 10000) return { error: 'Generate between 1 and 10,000 numbers.' }
      if (v.unique && count > hi - lo + 1) return { error: `There are only ${hi - lo + 1} different numbers in that range.` }
      const seen = new Set<number>(); const out: number[] = []
      while (out.length < count) { const x = randInt(lo, hi); if (v.unique) { if (seen.has(x)) continue; seen.add(x) } out.push(x) }
      if (v.sort) out.sort((a, b) => a - b)
      return {
        view: out.length <= 12 ? <div className="flex flex-wrap justify-center gap-3 py-4">{out.map((n, i) => <span key={i} className="min-w-16 rounded-2xl bg-orange-500 px-5 py-4 text-center text-3xl font-bold tabular-nums text-white shadow-sm">{n}</span>)}</div> : undefined,
        blocks: [{ label: `${out.length} number${out.length === 1 ? '' : 's'}`, text: out.join(out.length > 12 ? '\n' : ', ') }],
        note: 'Made with your browser’s cryptographic random generator (crypto.getRandomValues), so every number is equally likely.',
      }
    },
  },

  'coin-flip': {
    live: false, action: 'Flip',
    fields: [{ id: 'n', label: 'Number of coins', kind: 'segmented', options: ['1', '3', '5', '10', '100'], default: '1' }],
    run: (v) => {
      const n = Number(v.n)
      const flips = Array.from({ length: n }, () => (randInt(0, 1) ? 'Heads' : 'Tails'))
      const heads = flips.filter((f) => f === 'Heads').length
      return {
        view: n === 1 ? (
          <div className="flex justify-center py-6">
            <div key={Math.random()} className="flex h-40 w-40 animate-[spin_0.6s_ease-out] items-center justify-center rounded-full border-8 border-amber-300 bg-gradient-to-br from-amber-300 to-amber-500 text-2xl font-black text-amber-900 shadow-xl">{flips[0] === 'Heads' ? '₹ HEADS' : 'TAILS'}</div>
          </div>
        ) : n <= 10 ? <div className="flex flex-wrap justify-center gap-2 py-3">{flips.map((f, i) => <span key={i} className={`flex h-14 w-14 items-center justify-center rounded-full text-sm font-bold shadow ${f === 'Heads' ? 'bg-amber-400 text-amber-950' : 'bg-zinc-300 text-zinc-800'}`}>{f[0]}</span>)}</div> : undefined,
        stats: n > 1 ? [{ label: 'Heads', value: heads, sub: pct((heads / n) * 100, 0) }, { label: 'Tails', value: n - heads, sub: pct(((n - heads) / n) * 100, 0) }] : undefined,
        note: 'Every flip uses crypto.getRandomValues: a true 50/50 each time, no matter what came before.',
      }
    },
  },

  'pan-card-validator': {
    fields: [
      { id: 'pan', label: 'PAN number', kind: 'text', default: '', mono: true, placeholder: 'ABCPE1234F' },
      { id: 'name', label: 'Surname or entity name (optional)', kind: 'text', default: '', hint: 'The 5th character of an individual’s PAN is the first letter of the surname.' },
    ],
    run: (v) => {
      const pan = String(v.pan).toUpperCase().replace(/\s/g, '')
      if (!pan) return { note: 'Type a PAN to check its format. Nothing is sent anywhere.' }
      const types: Record<string, string> = { P: 'Individual (person)', C: 'Company', H: 'Hindu Undivided Family (HUF)', F: 'Firm / LLP', A: 'Association of Persons (AOP)', T: 'Trust', B: 'Body of Individuals (BOI)', L: 'Local authority', J: 'Artificial juridical person', G: 'Government', E: 'Limited liability partnership', K: 'Krish (special)' }
      const checks = [
        { ok: pan.length === 10, text: `10 characters (${pan.length} typed)` },
        { ok: /^[A-Z]{5}/.test(pan), text: 'First 5 are letters' },
        { ok: /^.{5}\d{4}/.test(pan), text: 'Characters 6 to 9 are digits' },
        { ok: /^.{9}[A-Z]$/.test(pan), text: 'Last character is a letter' },
        { ok: !!types[pan[3]], text: `4th letter is a valid holder type${types[pan[3]] ? `: ${types[pan[3]]}` : ''}` },
      ]
      const surname = String(v.name).trim()
      if (surname && pan[3] === 'P') checks.push({ ok: surname[0].toUpperCase() === pan[4], text: `5th letter matches the surname initial (${surname[0].toUpperCase()})` })
      const valid = checks.every((c) => c.ok)
      return {
        stats: [{ label: 'Format', value: valid ? 'Valid' : 'Invalid', tone: valid ? 'good' : 'bad' }, { label: 'Holder type', value: types[pan[3]] ?? '—' }],
        view: <ul className="space-y-1.5 text-sm">{checks.map((c, i) => <li key={i} className="flex gap-2"><span className={c.ok ? 'text-emerald-600' : 'text-red-600'}>{c.ok ? '✓' : '✗'}</span>{c.text}</li>)}</ul>,
        note: 'This checks the format only. To confirm a PAN is real and active, use “Verify Your PAN” on the Income Tax e-filing portal (incometax.gov.in).',
      }
    },
  },

  'screen-resolution-checker': {
    fields: [],
    run: () => {
      if (typeof window === 'undefined') return null
      const s = window.screen, dpr = window.devicePixelRatio || 1
      const conn = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number } }).connection
      return {
        stats: [
          { label: 'Screen resolution', value: `${s.width} × ${s.height}`, sub: 'CSS pixels', tone: 'good' },
          { label: 'Physical pixels', value: `${Math.round(s.width * dpr)} × ${Math.round(s.height * dpr)}`, sub: `Device pixel ratio ${formatIN(dpr, 2)}` },
          { label: 'Browser window (viewport)', value: `${window.innerWidth} × ${window.innerHeight}`, sub: 'Resize the window, then press Reset to refresh' },
        ],
        table: { head: ['Detail', 'Value'], rows: [
          ['Available screen (minus taskbar)', `${s.availWidth} × ${s.availHeight}`],
          ['Colour depth', `${s.colorDepth}-bit`],
          ['Orientation', s.orientation?.type ?? (s.width >= s.height ? 'landscape' : 'portrait')],
          ['Touch points', navigator.maxTouchPoints || 0],
          ['Dark mode preferred', window.matchMedia('(prefers-color-scheme: dark)').matches ? 'Yes' : 'No'],
          ['Reduced motion preferred', window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Yes' : 'No'],
          ['CPU threads', navigator.hardwareConcurrency || 'Not shared'],
          ['Network (estimate)', conn?.effectiveType ? `${conn.effectiveType.toUpperCase()}${conn.downlink ? ` · ~${conn.downlink} Mbps` : ''}` : 'Not shared by this browser'],
          ['Language', navigator.language],
          ['Time zone', Intl.DateTimeFormat().resolvedOptions().timeZone],
        ] },
        note: 'Read from your browser on this device. Nothing is sent or stored.',
      }
    },
  },
}

export default function CalcGroup({ slug }: { slug: string }) {
  const def = DEFS[slug]
  return def ? <FormTool key={slug} def={def} /> : null
}

export type { Values }
