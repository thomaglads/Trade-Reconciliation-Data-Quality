# Energy Intelligence System

A decision-support tool for U.S. oil and gas business development. Built for the CDF Energy AI Hackathon.

**Live Demo:** https://energy-intelligence-system-thomaglads.this-thoma.workers.dev

---

## What It Does

Analyze U.S. crude oil production across 15 states with:

- **Production Overview** — EIA crude oil production by state, YoY summary cards
- **Forecasting Engine** — OLS linear regression (2010–2035), R² confidence indicator
- **KPI Dashboard** — Projected Production, Growth Rate, Revenue Potential, Decline Rate, Consistency Score
- **Geographic Map** — Click-to-select state choropleth, cross-tab state filtering
- **AI Research Assistant** — Chat with live KPIs and forecasts (Groq → Gemini → Cohere fallback)
- **Well Economics Calculator** — Arps decline curve, EUR, NPV at 10%, IRR via Newton-Raphson
- **Sensitivity Analysis** — Heatmap of revenue vs. decline rate × WTI price scenarios
- **Excel Export** — Formula-driven workbook (Production, KPIs, Forecast sheets)

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 |
| Language | TypeScript |
| State | Zustand |
| Charts | Recharts |
| Map | React-Leaflet |
| Stats | simple-statistics (OLS regression) |
| AI | Groq → Gemini → Cohere fallback chain |
| Deployment | Cloudflare Pages (Workers) |

---

## Data Sources

| Source | Use |
|--------|-----|
| EIA Open Data API (`petroleum/crd/crpdn`) | Annual crude oil production by state |
| FRED API (`DCOILWTICO`) | Live WTI spot price |

---

## API Keys Required

Set these in Cloudflare Pages → Workers → Settings → Variables:

- `EIA_API_KEY` — EIA Open Data (free at eia.gov/opendata)
- `FRED_API_KEY` — FRED (free at fred.stlouisfed.org)
- `GROQ_API_KEY` — Groq (free tier)
- `GEMINI_API_KEY` — Google AI Studio (free tier)
- `COHERE_API_KEY` — Cohere (free tier)

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Walkthrough Video

*5-minute walkthrough coming soon.*

---

## Submission Notes

- **Forked** from classroom repo to connect GitHub → Cloudflare Pages (no direct access)
- **Deployed** on Cloudflare Pages Workers
- **Features added:**
  - Live data refresh button
  - Excel export (3 formula-driven sheets)
  - Sensitivity analysis heatmap