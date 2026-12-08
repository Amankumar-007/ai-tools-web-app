import { computeTax, type AgeGroup, type Regime, type TaxResult } from './tax';

/**
 * CTC to in-hand salary for an Indian employee. A CTC letter adds the employer's PF and gratuity on top of what you
 * are paid, and part of it may be a variable bonus, so the monthly credit is well below CTC / 12. All figures yearly
 * unless named monthly. Pure and deterministic.
 */

export type PfMode = 'full' | 'capped' | 'none';

export interface SalaryInput {
  ctc: number;
  /** Basic pay as a share of CTC (0.3 to 0.6 is common). */
  basicShare: number;
  /** full = 12% of basic; capped = 12% of basic up to the ₹15,000 a month wage ceiling (₹1,800 a month); none. */
  pf: PfMode;
  /** Gratuity provision (4.81% of basic) counted inside the CTC. */
  gratuityInCtc: boolean;
  /** Variable pay / performance bonus as a share of CTC. */
  variableShare: number;
  /** Professional tax for the year (state dependent: ₹2,400 to ₹2,500 in many states, nil in some). */
  professionalTax: number;
  regime: Regime;
  age: AgeGroup;
  /** Extra old-regime deductions beyond your own PF: other 80C, 80D, NPS, HRA exemption... (ignored in the new regime). */
  extraOldDeductions: { c80: number; d80: number; nps: number; hra: number; homeLoan: number; other: number };
}

export interface SalaryResult {
  basic: number;
  employerPf: number;
  gratuity: number;
  variable: number;
  /** Fixed gross pay you are actually paid in the year (CTC minus employer PF, gratuity and variable pay). */
  fixedGross: number;
  employeePf: number;
  professionalTax: number;
  tax: TaxResult;
  /** Everything that reaches your bank in the year, bonus included. */
  annualTakeHome: number;
  /** Monthly credit from fixed pay only (tax shared out in proportion), what most months look like. */
  monthlyInHand: number;
  /** Average month if the bonus is paid in full. */
  monthlyWithBonus: number;
}

const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);
const PF_WAGE_CEILING_YEAR = 15_000 * 12;

export function ctcToInHand(input: SalaryInput): SalaryResult {
  const ctc = pos(input.ctc);
  const basic = ctc * Math.min(Math.max(input.basicShare, 0), 1);
  const pfBase = input.pf === 'capped' ? Math.min(basic, PF_WAGE_CEILING_YEAR) : basic;
  const employerPf = input.pf === 'none' ? 0 : pfBase * 0.12;
  const gratuity = input.gratuityInCtc ? basic * 0.0481 : 0;
  const variable = ctc * Math.min(Math.max(input.variableShare, 0), 1);
  const fixedGross = Math.max(0, ctc - employerPf - gratuity - variable);
  const employeePf = employerPf;
  const pt = pos(input.professionalTax);

  // Professional tax is deductible from salary only in the old regime (the new regime allows just the standard deduction).
  const salaryForTax = Math.max(0, fixedGross + variable - (input.regime === 'old' ? pt : 0));
  const x = input.extraOldDeductions;
  const tax = computeTax({
    regime: input.regime, age: input.age, salary: salaryForTax, otherIncome: 0, employerNps: 0,
    deductions: { c80: employeePf + pos(x.c80), d80: pos(x.d80), nps: pos(x.nps), homeLoan: pos(x.homeLoan), hra: pos(x.hra), other: pos(x.other) },
  });

  const paid = fixedGross + variable;
  const annualTakeHome = Math.max(0, paid - employeePf - pt - tax.totalTax);
  const fixedShare = paid > 0 ? fixedGross / paid : 1;
  const monthlyInHand = Math.max(0, (fixedGross - employeePf - pt - tax.totalTax * fixedShare) / 12);

  return {
    basic, employerPf, gratuity, variable, fixedGross, employeePf, professionalTax: pt, tax,
    annualTakeHome, monthlyInHand, monthlyWithBonus: annualTakeHome / 12,
  };
}
