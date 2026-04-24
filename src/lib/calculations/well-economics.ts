export interface WellEconomicsInputs {
  initialProduction: number; // bbl/day
  declineRate: number;       // %/month (nominal exponential)
  dncCost: number;           // $M (single upfront)
  loe: number;               // $/bbl
  oilPrice: number;          // $/bbl
  projectLife: number;       // years
  workingInterest: number;   // %
  nri: number;               // %
  discountRate: number;      // % annual
}

export interface MonthlyPoint {
  month: number;          // 1-indexed month
  year: number;           // fractional year
  production: number;     // bbl for this month
  cumulativeProduction: number;
  revenue: number;
  costs: number;
  cashFlow: number;
  cumulativeCashFlow: number;
  dailyRate: number;      // bbl/day at start of month
}

export interface WellEconomicsResult {
  points: MonthlyPoint[];
  eur: number;            // bbl
  npv: number;            // $ (at discountRate)
  irr: number | null;     // %/yr or null if not found
  paybackMonths: number | null;
  peakRevenue: number;
  totalRevenue: number;
  totalCosts: number;
  totalCashFlow: number;
}

// Arps exponential decline: q(t) = qi * exp(-D * t)
// where D is the monthly decline rate (as fraction), t in months.
function monthlyRate(qi: number, dMonthly: number, t: number): number {
  return qi * Math.exp(-dMonthly * t);
}

export function computeWellEconomics(
  inputs: WellEconomicsInputs
): WellEconomicsResult {
  const {
    initialProduction,
    declineRate,
    dncCost,
    loe,
    oilPrice,
    projectLife,
    workingInterest,
    nri,
    discountRate,
  } = inputs;

  const totalMonths = Math.max(1, Math.round(projectLife * 12));
  const dMonthly = declineRate / 100; // fractional monthly decline
  const wi = workingInterest / 100;
  const nriFrac = nri / 100;
  const dncDollars = dncCost * 1_000_000;

  // Monthly discount factor from annual
  const monthlyDiscount = Math.pow(1 + discountRate / 100, 1 / 12) - 1;

  const points: MonthlyPoint[] = [];
  let cumProd = 0;
  let cumCash = 0;
  let npv = 0;
  let peakRevenue = 0;
  let totalRevenue = 0;
  let totalCosts = 0;
  let paybackMonths: number | null = null;

  for (let m = 1; m <= totalMonths; m++) {
    // Production integrated over the month by sampling at midpoint
    const t = m - 0.5;
    const dailyRate = monthlyRate(initialProduction, dMonthly, t);
    const daysInMonth = 30.4375;
    const production = dailyRate * daysInMonth; // bbl this month
    cumProd += production;

    const grossRevenue = production * oilPrice;
    const revenue = grossRevenue * nriFrac * wi;
    const opCost = production * loe * wi;
    const capex = m === 1 ? dncDollars : 0;
    const costs = opCost + capex;
    const cashFlow = revenue - costs;
    cumCash += cashFlow;

    // NPV: discount monthly cash flows (capex at t=0 undiscounted)
    if (m === 1) {
      npv += -dncDollars; // upfront
      const opCf = revenue - opCost;
      npv += opCf / Math.pow(1 + monthlyDiscount, m);
    } else {
      npv += cashFlow / Math.pow(1 + monthlyDiscount, m);
    }

    if (revenue > peakRevenue) peakRevenue = revenue;
    totalRevenue += revenue;
    totalCosts += costs;

    if (paybackMonths === null && cumCash >= 0) {
      paybackMonths = m;
    }

    points.push({
      month: m,
      year: m / 12,
      production,
      cumulativeProduction: cumProd,
      revenue,
      costs,
      cashFlow,
      cumulativeCashFlow: cumCash,
      dailyRate,
    });
  }

  const irr = computeIRR(points, dncDollars);

  return {
    points,
    eur: cumProd,
    npv,
    irr,
    paybackMonths,
    peakRevenue,
    totalRevenue,
    totalCosts,
    totalCashFlow: cumCash,
  };
}

// Newton-Raphson IRR on monthly cash flows, returning annualized %
function computeIRR(points: MonthlyPoint[], dnc: number): number | null {
  // Build cash flow array: t=0 is -dnc, t=1..N is (revenue - opCost)
  // First month already includes capex in cashFlow; separate it out.
  const cashflows: number[] = [];
  cashflows.push(-dnc);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const cf = i === 0 ? p.cashFlow + dnc : p.cashFlow;
    cashflows.push(cf);
  }

  const npvAt = (r: number): number => {
    let sum = 0;
    for (let t = 0; t < cashflows.length; t++) {
      sum += cashflows[t] / Math.pow(1 + r, t);
    }
    return sum;
  };
  const dNpvAt = (r: number): number => {
    let sum = 0;
    for (let t = 1; t < cashflows.length; t++) {
      sum += (-t * cashflows[t]) / Math.pow(1 + r, t + 1);
    }
    return sum;
  };

  let r = 0.01; // 1% monthly initial guess
  for (let iter = 0; iter < 100; iter++) {
    const f = npvAt(r);
    const df = dNpvAt(r);
    if (Math.abs(df) < 1e-12) break;
    const rNext = r - f / df;
    if (!Number.isFinite(rNext)) break;
    if (Math.abs(rNext - r) < 1e-8) {
      r = rNext;
      const annualized = (Math.pow(1 + r, 12) - 1) * 100;
      if (!Number.isFinite(annualized)) return null;
      return annualized;
    }
    r = rNext;
    if (r <= -0.999) r = -0.9;
  }
  return null;
}

export interface RegionalDefaults {
  initialProduction: number;
  declineRate: number;
  dncCost: number;
  loe: number;
}

export const REGIONAL_DEFAULTS: Record<string, RegionalDefaults> = {
  Texas:          { initialProduction: 800, declineRate: 7,  dncCost: 9.0, loe: 10 },
  "North Dakota": { initialProduction: 600, declineRate: 9,  dncCost: 8.0, loe: 14 },
  "New Mexico":   { initialProduction: 700, declineRate: 8,  dncCost: 8.5, loe: 11 },
  Colorado:       { initialProduction: 500, declineRate: 10, dncCost: 7.0, loe: 13 },
  Alaska:         { initialProduction: 400, declineRate: 5,  dncCost: 12.0, loe: 18 },
};

export const DEFAULT_REGIONAL: RegionalDefaults = {
  initialProduction: 500,
  declineRate: 8,
  dncCost: 8.0,
  loe: 12,
};

export function getRegionalDefaults(region: string | null): RegionalDefaults {
  if (!region) return DEFAULT_REGIONAL;
  return REGIONAL_DEFAULTS[region] ?? DEFAULT_REGIONAL;
}
