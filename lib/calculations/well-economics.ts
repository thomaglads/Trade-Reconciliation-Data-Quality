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

// Annual-basis IRR using mid-year cash-flow convention (standard O&G practice).
// Aggregates monthly cash flows into yearly bins, places capex at t=0, and
// operating cash flows at the year midpoint (t = y - 0.5). Returns % per year.
// Rationale: annualizing a monthly IRR via (1+r_m)^12-1 produces inflated
// "annual" IRRs (e.g. 470%) for front-loaded decline curves. Mid-year on
// annual bins is the convention used by petroleum economics software.
function computeIRR(points: MonthlyPoint[], dnc: number): number | null {
  const years = Math.ceil(points.length / 12);
  const annualOp: number[] = new Array(years).fill(0);
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const y = Math.floor(i / 12);
    // Month-1 cashFlow already nets the capex; add it back so annualOp is
    // operating cash flow only (capex is carried separately at t=0).
    const op = i === 0 ? p.cashFlow + dnc : p.cashFlow;
    annualOp[y] += op;
  }

  const npvAt = (r: number): number => {
    let s = -dnc;
    for (let y = 0; y < annualOp.length; y++) {
      s += annualOp[y] / Math.pow(1 + r, y + 0.5);
    }
    return s;
  };
  const dNpvAt = (r: number): number => {
    let s = 0;
    for (let y = 0; y < annualOp.length; y++) {
      s += (-(y + 0.5) * annualOp[y]) / Math.pow(1 + r, y + 1.5);
    }
    return s;
  };

  let r = 0.15; // 15% annual initial guess
  for (let iter = 0; iter < 200; iter++) {
    const f = npvAt(r);
    const df = dNpvAt(r);
    if (Math.abs(df) < 1e-12) break;
    // Damp the step to avoid overshooting into non-finite territory for
    // aggressive initial-year cash flows.
    let step = f / df;
    if (step > 0.5) step = 0.5;
    if (step < -0.5) step = -0.5;
    const rNext = r - step;
    if (!Number.isFinite(rNext)) break;
    if (Math.abs(rNext - r) < 1e-9) {
      if (!Number.isFinite(rNext)) return null;
      return rNext * 100;
    }
    r = rNext;
    if (r <= -0.99) r = -0.9;
  }
  return null;
}

export interface RegionalDefaults {
  initialProduction: number;
  declineRate: number;
  dncCost: number;
  loe: number;
}

// LOE here is "all-in variable cost per bbl": operating expense + severance
// tax + gathering & transportation. This is what analysts use for IRR, and
// it's required to land the Texas default (IP=800, D=7%, D&C=$9M) in a
// realistic 20-30% IRR band instead of the >100% you'd get with pure opex.
export const REGIONAL_DEFAULTS: Record<string, RegionalDefaults> = {
  Texas:           { initialProduction: 800, declineRate: 7,  dncCost: 9.0,  loe: 26 },
  "North Dakota":  { initialProduction: 600, declineRate: 9,  dncCost: 8.0,  loe: 24 },
  "New Mexico":    { initialProduction: 700, declineRate: 8,  dncCost: 8.5,  loe: 24 },
  Colorado:        { initialProduction: 500, declineRate: 10, dncCost: 7.0,  loe: 22 },
  Alaska:          { initialProduction: 400, declineRate: 5,  dncCost: 12.0, loe: 28 },
  Oklahoma:        { initialProduction: 450, declineRate: 9,  dncCost: 7.5,  loe: 22 },
  California:      { initialProduction: 200, declineRate: 4,  dncCost: 6.0,  loe: 32 },
  Wyoming:         { initialProduction: 350, declineRate: 8,  dncCost: 7.0,  loe: 24 },
  Louisiana:       { initialProduction: 300, declineRate: 10, dncCost: 8.5,  loe: 26 },
  Pennsylvania:    { initialProduction: 150, declineRate: 12, dncCost: 9.5,  loe: 20 },
  Utah:            { initialProduction: 300, declineRate: 8,  dncCost: 7.0,  loe: 25 },
  Montana:         { initialProduction: 250, declineRate: 7,  dncCost: 6.5,  loe: 26 },
  "West Virginia": { initialProduction: 120, declineRate: 11, dncCost: 8.0,  loe: 21 },
  Kansas:          { initialProduction: 150, declineRate: 6,  dncCost: 4.5,  loe: 28 },
  Mississippi:     { initialProduction: 200, declineRate: 7,  dncCost: 5.5,  loe: 27 },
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
