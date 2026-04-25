# Walkthrough Video

**Live URL:** https://energy-intelligence-system-thomaglads.this-thoma.workers.dev

**Video Link:** https://www.loom.com/share/PLACEHOLDER-REPLACE-BEFORE-SUBMISSION

> Replace the placeholder above with the final Loom (or YouTube) link before the deadline.

## What the video covers

- Live demo of the deployed dashboard at the URL above.
- Production Overview → Forecasting tab: dragging the global year selector and watching the OLS regression line + confidence band update in real time, with R² shown.
- KPI Dashboard: how Projected Production, YoY Growth, Revenue Potential, Consistency Score, and Decline Rate respond to year and region changes.
- Map View: clicking a state to filter the KPI and Forecasting tabs and to pre-fill the Well Economics calculator.
- Well Economics: Arps exponential decline curve, EUR, NPV at a 10% discount rate, and IRR via Newton-Raphson.
- AI Research Assistant: asking a grounded question (e.g., "Tell me about Texas") to show the data-backed indicator and the automatic region filtering action, plus the Groq → Gemini → Cohere fallback chain.
- Key technical decisions: why OLS over a black-box model, why a three-provider AI chain, and why EIA as the sole production data source.
- Tradeoffs and what would change with more time (see `docs/reflection.md`).
