/**
 * Indian income tax for individuals, FY 2026-27 (AY 2027-28). Budget 2026 kept the FY 2025-26 slabs, so the same
 * rules apply to both years. Pure functions, rupees in, rupees out (rounded to whole rupees at the end, as the
 * department does). Not covered: special-rate income (capital gains, lottery), AMT, agricultural income.
 */

export type Regime = 'new' | 'old';
export type AgeGroup = 'below60' | 'senior' | 'superSenior';

export const TAX_YEAR_LABEL = 'FY 2026-27 (AY 2027-28)';

interface Slab { upTo: number; rate: number }

const NEW_SLABS: Slab[] = [
  { upTo: 400_000, rate: 0 }, { upTo: 800_000, rate: 0.05 }, { upTo: 1_200_000, rate: 0.10 }, { upTo: 1_600_000, rate: 0.15 },
  { upTo: 2_000_000, rate: 0.20 }, { upTo: 2_400_000, rate: 0.25 }, { upTo: Infinity, rate: 0.30 },
];

function oldSlabs(age: AgeGroup): Slab[] {
  const exempt = age === 'superSenior' ? 500_000 : age === 'senior' ? 300_000 : 250_000;
  return [
    { upTo: exempt, rate: 0 },
    ...(exempt < 500_000 ? [{ upTo: 500_000, rate: 0.05 }] : []),
    { upTo: 1_000_000, rate: 0.20 }, { upTo: Infinity, rate: 0.30 },
  ];
}

export const STANDARD_DEDUCTION: Record<Regime, number> = { new: 75_000, old: 50_000 };

export interface SlabRow { from: number; to: number; rate: number; tax: number }

function slabTax(income: number, slabs: Slab[]): { tax: number; rows: SlabRow[] } {
  let prev = 0; let tax = 0; const rows: SlabRow[] = [];
  for (const s of slabs) {
    if (income <= prev) break;
    const part = Math.min(income, s.upTo) - prev;
    const t = part * s.rate;
    rows.push({ from: prev, to: Math.min(income, s.upTo), rate: s.rate, tax: t });
    tax += t; prev = s.upTo;
  }
  return { tax, rows };
}

/** Surcharge thresholds. The new regime caps the rate at 25%. */
function surchargeRate(income: number, regime: Regime): number {
  if (income > 50_000_000) return regime === 'new' ? 0.25 : 0.37;
  if (income > 20_000_000) return 0.25;
  if (income > 10_000_000) return 0.15;
  if (income > 5_000_000) return 0.10;
  return 0;
}
const SURCHARGE_STEPS = [5_000_000, 10_000_000, 20_000_000, 50_000_000];

export interface OldDeductions {
  /** Section 80C (PPF, EPF, ELSS, life insurance, tuition, home-loan principal). Capped at 1.5 lakh. */
  c80: number;
  /** Section 80D health insurance premium, as allowed for you (the tool does not cap it: limits depend on ages). */
  d80: number;
  /** Self-contribution to NPS under 80CCD(1B). Capped at 50,000. */
  nps: number;
  /** Interest on a home loan for a self-occupied house, section 24(b). Capped at 2 lakh. */
  homeLoan: number;
  /** HRA exemption already worked out (the exempt part only). */
  hra: number;
  /** Anything else allowed (80E, 80G, 80TTA ...). */
  other: number;
}

export const OLD_CAPS = { c80: 150_000, nps: 50_000, homeLoan: 200_000 };

export interface TaxInput {
  regime: Regime;
  age: AgeGroup;
  /** Gross salary or pension for the year (before standard deduction). */
  salary: number;
  /** Interest, rent received (after 30% deduction), freelance profit and other income taxed at slab rates. */
  otherIncome: number;
  /** Employer's NPS contribution, 80CCD(2): allowed in both regimes (up to 14% of basic in the new regime, 10% in the old). */
  employerNps: number;
  deductions: OldDeductions;
}

export interface TaxResult {
  regime: Regime;
  grossIncome: number;
  standardDeduction: number;
  deductionsUsed: number;
  taxableIncome: number;
  rows: SlabRow[];
  slabTax: number;
  rebate: number;
  surcharge: number;
  cess: number;
  totalTax: number;
  /** Tax as a share of gross income. */
  effectiveRate: number;
  notes: string[];
}

const clampPos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function computeTax(input: TaxInput): TaxResult {
  const notes: string[] = [];
  const salary = clampPos(input.salary);
  const other = clampPos(input.otherIncome);
  const gross = salary + other;
  const sd = salary > 0 ? Math.min(STANDARD_DEDUCTION[input.regime], salary) : 0;

  let used = clampPos(input.employerNps);
  if (input.regime === 'old') {
    const d = input.deductions;
    const c80 = Math.min(clampPos(d.c80), OLD_CAPS.c80);
    const nps = Math.min(clampPos(d.nps), OLD_CAPS.nps);
    const home = Math.min(clampPos(d.homeLoan), OLD_CAPS.homeLoan);
    if (clampPos(d.c80) > OLD_CAPS.c80) notes.push('80C is capped at ₹1,50,000.');
    if (clampPos(d.nps) > OLD_CAPS.nps) notes.push('80CCD(1B) NPS is capped at ₹50,000.');
    if (clampPos(d.homeLoan) > OLD_CAPS.homeLoan) notes.push('Home-loan interest on a self-occupied house is capped at ₹2,00,000.');
    used += c80 + nps + home + clampPos(d.d80) + clampPos(d.hra) + clampPos(d.other);
  }

  const taxable = Math.max(0, Math.round(gross - sd - used));
  const slabs = input.regime === 'new' ? NEW_SLABS : oldSlabs(input.age);
  const { tax: base, rows } = slabTax(taxable, slabs);

  // Section 87A rebate (residents). New regime: full rebate up to 12 lakh taxable, with marginal relief just above.
  let rebate = 0;
  if (input.regime === 'new') {
    if (taxable <= 1_200_000) rebate = Math.min(base, 60_000);
    else if (base > taxable - 1_200_000) { rebate = base - (taxable - 1_200_000); notes.push('Marginal relief applied: tax is limited to the income above ₹12 lakh.'); }
  } else if (taxable <= 500_000) {
    rebate = Math.min(base, 12_500);
  }
  const afterRebate = base - rebate;

  // Surcharge with marginal relief: tax + surcharge may not exceed the tax at the threshold plus the income above it.
  let surcharge = afterRebate * surchargeRate(taxable, input.regime);
  if (surcharge > 0) {
    const step = [...SURCHARGE_STEPS].reverse().find((s) => taxable > s) as number;
    const atStep = slabTax(step, slabs).tax;
    const capped = atStep * (1 + surchargeRate(step, input.regime)) + (taxable - step);
    if (afterRebate + surcharge > capped) { surcharge = Math.max(0, capped - afterRebate); notes.push('Marginal relief on surcharge applied.'); }
  }

  const cess = (afterRebate + surcharge) * 0.04;
  const total = Math.round(afterRebate + surcharge + cess);
  return {
    regime: input.regime, grossIncome: gross, standardDeduction: sd, deductionsUsed: used, taxableIncome: taxable,
    rows, slabTax: Math.round(base), rebate: Math.round(rebate), surcharge: Math.round(surcharge), cess: Math.round(cess),
    totalTax: total, effectiveRate: gross > 0 ? total / gross : 0, notes,
  };
}

/** Both regimes for the same person, and which one costs less. */
export function compareRegimes(input: Omit<TaxInput, 'regime'>): { new: TaxResult; old: TaxResult; better: Regime | 'same'; saving: number } {
  const n = computeTax({ ...input, regime: 'new' });
  const o = computeTax({ ...input, regime: 'old' });
  const better = n.totalTax === o.totalTax ? 'same' : n.totalTax < o.totalTax ? 'new' : 'old';
  return { new: n, old: o, better, saving: Math.abs(n.totalTax - o.totalTax) };
}
