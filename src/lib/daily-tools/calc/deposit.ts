/**
 * Fixed deposit (FD) and recurring deposit (RD) maturity, the way Indian banks calculate them.
 * FD: compound interest at the chosen frequency (banks use quarterly for cumulative FDs).
 * RD: each monthly instalment earns quarterly-compounded interest for the months it stays deposited, which is the
 * fractional-quarter form of the formula banks publish. Pure functions; rates in percent per year.
 */

export type Compounding = 'monthly' | 'quarterly' | 'halfYearly' | 'yearly';
const PER_YEAR: Record<Compounding, number> = { monthly: 12, quarterly: 4, halfYearly: 2, yearly: 1 };

export interface FdResult { maturity: number; interest: number; effectiveYield: number; schedule: Array<{ year: number; balance: number }> }

/** Cumulative FD: interest is added back and earns interest. `months` may be fractional-free whole months. */
export function fdMaturity(principal: number, ratePct: number, months: number, compounding: Compounding = 'quarterly'): FdResult | null {
  if (!(principal > 0) || !(ratePct >= 0) || !(months > 0)) return null;
  const n = PER_YEAR[compounding];
  const r = ratePct / 100;
  const years = months / 12;
  const value = (t: number) => principal * Math.pow(1 + r / n, n * t);
  const maturity = value(years);
  const schedule: FdResult['schedule'] = [];
  for (let y = 1; y <= Math.floor(years); y++) schedule.push({ year: y, balance: value(y) });
  return { maturity, interest: maturity - principal, effectiveYield: Math.pow(1 + r / n, n) - 1, schedule };
}

/** Interest paid out each period on a non-cumulative FD (the deposit itself stays the same). */
export function fdPayout(principal: number, ratePct: number, period: 'monthly' | 'quarterly'): number {
  if (!(principal > 0) || !(ratePct >= 0)) return 0;
  return principal * (ratePct / 100) / (period === 'monthly' ? 12 : 4);
}

export interface RdResult { deposited: number; maturity: number; interest: number }

/** RD with a fixed monthly instalment, paid at the start of each month, compounded quarterly. */
export function rdMaturity(monthly: number, ratePct: number, months: number): RdResult | null {
  if (!(monthly > 0) || !(ratePct >= 0) || !(months >= 1) || !Number.isInteger(months)) return null;
  const q = 1 + ratePct / 400;
  let maturity = 0;
  for (let k = 0; k < months; k++) {
    const monthsInvested = months - k;
    maturity += monthly * Math.pow(q, monthsInvested / 3);
  }
  const deposited = monthly * months;
  return { deposited, maturity, interest: maturity - deposited };
}
