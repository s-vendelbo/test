# SkinBuddy product roadmap

This document records the product direction for the next stage. These are planned capabilities, not features currently available in the app.

## Product principle

SkinBuddy should help players understand what they own, what it may be worth, how reliable that estimate is, and what evidence supports a decision. It should feel like an investment research workspace built for digital game items—not a trading hype feed.

## 1. Steam Community as a first-class workspace

- Keep the global game switcher as the clear boundary between CS2, Rust, TF2 and the broader Steam Community inventory.
- In Steam mode, make the Steam Community dashboard and inventory the primary destinations. Keep account linking, sync and privacy controls in account settings.
- Give Steam inventory its own useful search, filters, item categories, quantity and pricing coverage.
- Preserve the distinction between an item being present in an inventory and an item having a reliable market price.

## 2. Multi-market price intelligence

Build a provider-independent price collection layer before adding more marketplaces.

Each observation should retain:
- marketplace/provider and item mapping;
- observed price and currency;
- observation timestamp and collection timestamp;
- listing or sale context where available;
- fees, region and market type when known;
- data quality and availability flags.

Candidate marketplaces should be assessed for API access, terms of service, data licensing, coverage, regional limitations, update frequency and whether the value represents an asking price or completed sale. Do not scrape or redistribute data where provider terms do not allow it.

The user-facing result should show source coverage and timestamps. A blended reference value should only be calculated when there are enough comparable observations. Prefer robust methods such as a median or quality-weighted range over a naive average, and flag outliers rather than silently accepting them.

Steam wallet value, marketplace asking prices and estimated cash proceeds must remain separate concepts. Fees and selling friction should be shown when reliable data exists.

## 3. Real market history and candles

- Build OHLC candles only from timestamped observations or completed sales with a known aggregation method.
- Never fabricate open, high, low or close values from a single snapshot.
- Show volume only when the underlying source actually provides transaction volume.
- Mark gaps, stale intervals and changes in source coverage.
- Let users inspect time ranges and source selection; disclose when history is sparse or mixed across providers.

## 4. AI predictions and opportunity research

AI predictions should become a major feature only after the underlying price history and item identity data are dependable.

A prediction should include:
- forecast horizon and the time it was generated;
- expected value as a range, not a false-precision single number;
- confidence or uncertainty with a clear explanation;
- the observed data and factors that influenced the result;
- downside scenarios and reasons the forecast may fail;
- model version and historical evaluation results.

Opportunity research can surface items whose observed price, liquidity evidence, supply, volatility and historical behaviour meet a user's chosen criteria. It should explain why an item was surfaced and what evidence is missing. Predictions are estimates, not guaranteed returns or personal financial advice.

Do not ship static, hand-written “AI insights” as if they were live model output. If data or model confidence is insufficient, say so.

## 5. Pro research tier

A paid Pro tier could offer:
- more frequent refreshes where providers permit them;
- deeper and longer market history;
- richer candle intervals and source-level comparisons;
- multi-market pricing and coverage diagnostics;
- advanced portfolio exposure, alerts and watchlists;
- prediction research, scenario analysis and model evaluation;
- exportable research and configurable dashboards.

Paid access should improve the quality and depth of research, not hide basic transparency or make unsupported claims. Show refresh timestamps and provider limits clearly. Do not promise real-time prices unless the provider contract and infrastructure genuinely support real-time delivery.

## 6. Trust and manipulation resistance

- Keep source observations auditable.
- Detect suspicious outliers, abrupt source divergence and low-coverage periods.
- Avoid relying on one marketplace when multiple reliable sources are available.
- Distinguish listing supply from completed sales and liquidity.
- Show confidence/coverage beside estimated values.
- Never silently replace missing prices with zero.
- Explain whether a displayed number is a listing, last sale, market reference or estimated net proceeds.

## Suggested delivery order

1. Finish Steam mode navigation and inventory experience.
2. Establish item identity mapping and provider/source metadata.
3. Build a reliable multi-source price observation pipeline.
4. Add clean historical series and real OHLC candles.
5. Introduce explainable prediction research with offline evaluation.
6. Add Pro controls, refresh tiers and advanced research after operating costs and provider limits are understood.

The current frontend redesign does not implement these future data or AI capabilities. It keeps existing routes and backend contracts intact while documenting the direction for later work.
