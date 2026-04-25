import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

const KPI_REGIONS = [
  "Texas",
  "New Mexico",
  "North Dakota",
  "Alaska",
  "Colorado",
  "Oklahoma",
  "California",
  "Wyoming",
  "Louisiana",
  "Pennsylvania",
  "Utah",
  "Montana",
  "West Virginia",
  "Kansas",
  "Mississippi",
];

function olsForecast(values: number[], years: number[], targetYear: number): number {
  const n = values.length;
  if (n < 2) return values[0] ?? 0;
  const sumX = years.reduce((a, b) => a + b, 0);
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = years.reduce((a, x, i) => a + x * values[i], 0);
  const sumX2 = years.reduce((a, x) => a + x * x, 0);
  const denom = n * sumX2 - sumX * sumX;
  if (Math.abs(denom) < 1e-10) return values[values.length - 1];
  const m = (n * sumXY - sumX * sumY) / denom;
  const b = (sumY - m * sumX) / n;
  return m * targetYear + b;
}

export async function GET() {
  try {
    const marketRes = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/market?product=crude`);
    const marketJson = marketRes.ok ? await marketRes.json() : { data: [], meta: { wtiPrice: 75 } };
    const productionData = marketJson.data || [];
    const wtiPrice = marketJson.meta?.wtiPrice || 75;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Energy Intelligence System";
    workbook.created = new Date();

    // ─── Sheet 1: Production Data ───────────────────────────────────────────
    const prodSheet = workbook.addWorksheet("Production Data");
    prodSheet.properties.tabColor = { argb: "FFB45304" };

    const yearMap = new Map<number, Record<string, number>>();
    for (const d of productionData) {
      const year = parseInt(d.date.substring(0, 4), 10);
      if (isNaN(year)) continue;
      if (!yearMap.has(year)) yearMap.set(year, { year });
      const row = yearMap.get(year)!;
      row[d.region] = (row[d.region] ?? 0) + d.value;
    }
    const sortedYears = Array.from(yearMap.keys()).sort();
    const regions = KPI_REGIONS.filter((r) => yearMap.values().next().value && r in (yearMap.values().next().value || {}));

    prodSheet.addRow(["Energy Intelligence System — EIA Crude Oil Production (thousand barrels)"]);
    prodSheet.addRow([]);
    prodSheet.addRow(["Year", ...regions]);
    prodSheet.getCell(3, 1).font = { bold: true };
    regions.forEach((_, i) => prodSheet.getCell(3, i + 2).font = { bold: true });

    for (const year of sortedYears) {
      const row = yearMap.get(year)!;
      const dataRow = prodSheet.addRow([year, ...regions.map((r) => row[r] ?? null)]);
      regions.forEach((r, i) => {
        const cell = dataRow.getCell(i + 2);
        if (row[r] != null) {
          cell.numFmt = "#,##0";
        }
      });
    }

    prodSheet.getRow(1).getCell(1).font = { size: 14, bold: true };
    prodSheet.columns.forEach((col) => { col.width = 14; });

    // ─── Sheet 2: KPIs ──────────────────────────────────────────────────────
    const kpiSheet = workbook.addWorksheet("KPIs");
    kpiSheet.properties.tabColor = { argb: "FF16A34A" };

    kpiSheet.addRow(["Energy Intelligence System — Regional KPI Dashboard"]);
    kpiSheet.addRow(["WTI Price Assumption: $" + wtiPrice + "/bbl"]);
    kpiSheet.addRow([]);
    kpiSheet.addRow([
      "Region",
      "Projected Production (bbl)",
      "YoY Growth Rate (%)",
      "Revenue Potential ($)",
      "Decline Rate (%)",
      "Consistency Score",
    ]);
    kpiSheet.getRow(4).getCell(1).font = { bold: true };

    for (const region of KPI_REGIONS) {
      const regionData = productionData.filter((d: { region: string }) => d.region === region);
      const sortedData = regionData.sort((a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date));
      const years = sortedData.map((d: { date: string }) => parseInt(d.date.substring(0, 4), 10));
      const values = sortedData.map((d: { value: number }) => d.value);

      const currentYear = new Date().getFullYear();
      const projectedProd = olsForecast(values, years, currentYear);
      const prevProd = olsForecast(values, years, currentYear - 1);
      const growthRate = prevProd > 0 ? ((projectedProd - prevProd) / prevProd) * 100 : 0;
      const revenuePotential = projectedProd * wtiPrice;
      const declineYears = years.slice(-3);
      const declineVals = declineYears.map((y, i) => {
        const actual = values[years.indexOf(y)];
        const prev = i > 0 ? values[years.indexOf(declineYears[i - 1])] : null;
        return prev ? ((actual - prev) / prev) * 100 : 0;
      });
      const declineRate = declineVals.reduce((a, b) => a + b, 0) / (declineVals.length || 1);

      const means = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 1;
      const variance = values.reduce((a, b) => a + Math.pow(b - means, 2), 0) / (values.length || 1);
      const consistencyScore = Math.max(0, Math.min(100, 100 - (Math.sqrt(variance) / means) * 50));

      kpiSheet.addRow([
        region,
        projectedProd,
        growthRate,
        revenuePotential,
        declineRate,
        Math.round(consistencyScore),
      ]);
    }

    const lastDataRow = kpiSheet.rowCount;
    kpiSheet.addRow([]);
    kpiSheet.addRow(["Formulas Reference"]);
    kpiSheet.addRow(["Revenue Potential = Projected Production (col B) × WTI Price (cell B2)"]);
    kpiSheet.addRow(["Decline Rate = Mean(YoY%) over trailing 3 years"]);
    kpiSheet.addRow(["Consistency Score = 100 - (StdDev/Mean) × 50, capped 0-100"]);
    kpiSheet.addRow(["Projected Production = OLS forecast (y = mx + b)"]);
    kpiSheet.getRow(lastDataRow + 2).getCell(1).font = { bold: true };

    kpiSheet.columns.forEach((col) => { col.width = 22; });
    kpiSheet.getRow(1).getCell(1).font = { size: 14, bold: true };

    // ─── Sheet 3: Forecast ──────────────────────────────────────────────────
    const forecastSheet = workbook.addWorksheet("Forecast");
    forecastSheet.properties.tabColor = { argb: "FFEA580C" };

    forecastSheet.addRow(["Energy Intelligence System — OLS Forecast Model"]);
    forecastSheet.addRow(["Region: Texas | Decline Rate: -5% | WTI: $" + wtiPrice + "/bbl"]);
    forecastSheet.addRow([]);

    const txData = productionData.filter((d: { region: string }) => d.region === "Texas");
    const txSorted = txData.sort((a: { date: string }, b: { date: string }) => a.date.localeCompare(b.date));
    const txYears = txSorted.map((d: { date: string }) => parseInt(d.date.substring(0, 4), 10));
    const txVals = txSorted.map((d: { value: number }) => d.value);

    const n = txYears.length;
    const sumX = txYears.reduce((a, b) => a + b, 0);
    const sumY = txVals.reduce((a, b) => a + b, 0);
    const sumXY = txYears.reduce((a, x, i) => a + x * txVals[i], 0);
    const sumX2 = txYears.reduce((a, x) => a + x * x, 0);
    const denom = n * sumX2 - sumX * sumX;
    const slope = Math.abs(denom) > 1e-10 ? (n * sumXY - sumX * sumY) / denom : 0;
    const intercept = Math.abs(denom) > 1e-10 ? (sumY - slope * sumX) / n : txVals[txVals.length - 1];
    const meanY = sumY / (n || 1);
    const ssTot = txVals.reduce((a, b) => a + Math.pow(b - meanY, 2), 0);
    const ssRes = txYears.reduce((a, x, i) => a + Math.pow(txVals[i] - (slope * x + intercept), 2), 0);
    const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 0;
    const se = Math.sqrt(ssRes / Math.max(1, n - 2));

    forecastSheet.addRow([
      "Forecast Model Parameters",
      "",
      "Value",
    ]);
    forecastSheet.getRow(4).getCell(1).font = { bold: true };
    forecastSheet.addRow(["Slope (m)", "", slope]);
    forecastSheet.addRow(["Intercept (b)", "", intercept]);
    forecastSheet.addRow(["R²", "", rSquared]);
    forecastSheet.addRow(["Standard Error", "", se]);
    forecastSheet.addRow([]);

    forecastSheet.addRow(["Year", "Type", "Production (bbl)", "YoY Change (%)"]);
    forecastSheet.getRow(10).getCell(1).font = { bold: true };

    const forecastYears: number[] = [];
    for (let y = Math.min(...txYears); y <= Math.min(...txYears) + 15; y++) {
      forecastYears.push(y);
    }

    let prevVal = 0;
    for (let i = 0; i < forecastYears.length; i++) {
      const year = forecastYears[i];
      const projected = slope * year + intercept;
      const isForecast = year > txYears[txYears.length - 1];
      const yoy = i > 0 && prevVal > 0 ? ((projected - prevVal) / prevVal) * 100 : 0;
      const row = forecastSheet.addRow([year, isForecast ? "Forecast" : "Historical", projected, yoy]);
      row.getCell(2).font = { color: isForecast ? { argb: "FFEA580C" } : { argb: "FF16A34A" } };
      row.getCell(3).numFmt = "#,##0";
      row.getCell(4).numFmt = "0.00%";
      row.getCell(4).value = yoy / 100;
      prevVal = projected;
    }

    forecastSheet.addRow([]);
    forecastSheet.addRow(["Methodology: Ordinary Least Squares (OLS) Linear Regression"]);
    forecastSheet.addRow(["Formula: y = mx + b where m = slope, b = intercept, x = year"]);
    forecastSheet.addRow(["R² = Coefficient of Determination (closer to 1 = stronger fit)"]);
    forecastSheet.addRow(["Data Source: EIA Open Data API — petroleum/crd/crpdn"]);
    forecastSheet.getRow(forecastSheet.rowCount - 3).getCell(1).font = { bold: true };

    forecastSheet.columns.forEach((col) => { col.width = 18; });
    forecastSheet.getRow(1).getCell(1).font = { size: 14, bold: true };

    // Write buffer
    const buffer = await workbook.xlsx.writeBuffer();

    return new Response(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": "attachment; filename=energy-intelligence-kpis.xlsx",
      },
    });
  } catch (err) {
    console.error("Excel export error:", err);
    return NextResponse.json({ error: "Failed to generate workbook" }, { status: 500 });
  }
}