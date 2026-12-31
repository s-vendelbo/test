# SkinBuddy performance plan

## Changes in this build

- Long dashboard, market research and portfolio sections below the first viewport use browser-native `content-visibility: auto` with an estimated intrinsic size. The content remains in the document; the browser can skip expensive off-screen layout and paint until it approaches the viewport.
- Item artwork continues to use the existing marketplace/community image URLs with lazy loading and asynchronous decoding. The app does not download the full catalogue of skins into the deployment.
- Route-level Inertia page resolution already uses Vite's dynamic page imports, so pages are split into separate chunks instead of being bundled into one giant initial page module.
- Steam Community portfolio and dashboard controllers now select only the database columns their views use. The portfolio response omits unused Steam descriptions and tag arrays, while the dashboard sends a compact top-item projection instead of full Eloquent records. Steam icon hashes are normalized to their CDN image URL in the portfolio payload.
- The Steam dashboard no longer sends a second copy of the same top-item list in a separate Inertia prop; the dashboard already reads the compact list from `marketOverview.mostListed`. Portfolio snapshot queries now select only the four columns used by the chart.
- The shared Portfolio page now presents Steam-specific item-type filters and marketability/pricing columns. The Steam buy-price action links to the transaction ledger rather than implying purchase-cost data is already reflected in portfolio P/L.
- Steam transaction summaries now match sale quantities to recorded purchase lots using FIFO by item and date. Purchase fees are included in unit cost and sale fees reduce net proceeds. Per-sale realised profit is shown only when the full sale quantity has known purchase cost and both currency conversions are available; unmatched sales are excluded and surfaced in cost-basis coverage.
- The Steam transaction history query now selects only the fields used by the ledger, and no longer eager-loads the inventory-item relation that the page does not display. Full history is still loaded for client-side filtering, so server pagination remains a future improvement for very large ledgers.

## Should item images be stored locally?

Usually not for the skin catalogue itself. SkinBuddy has a long tail of individual items, and artwork changes or appears as the catalogue grows. Copying all of it into the Laravel public directory would inflate the app and deployment, create stale copies, and still not remove the need for cache invalidation.

A hybrid approach is better:

1. Host stable brand assets, logos, generic fallbacks and frequently reused UI artwork locally.
2. Keep per-item artwork on its existing source/CDN until there is evidence that local proxying or an image CDN is faster and allowed by the source's terms.
3. If an image proxy/CDN is introduced, resize and convert to WebP/AVIF, set long cache lifetimes for versioned assets, and retain a safe fallback when a provider image is unavailable.
4. Keep images below the fold lazy-loaded; only prioritize the small number of images actually visible in the first viewport.
5. Avoid preloading a large image catalogue. That makes the initial page slower, not faster.

The current repository snapshot has no checked-in public image/font asset library, so there is nothing substantial to migrate locally in this pass.

## Next measurement-led pass

Use the real local Laravel/Vite app and browser DevTools to capture:

- first load vs repeat navigation;
- JavaScript chunk sizes and long tasks;
- image count, transfer size, dimensions and cache headers;
- Inertia response sizes and duplicated props;
- slow controller/database requests and N+1 queries;
- chart rendering cost with realistic inventory sizes.

Then optimize the actual bottleneck. Candidate work includes server-side pagination for very large inventories, caching shared market snapshots, avoiding repeated market queries, measuring whether client-side chart calculations need worker/off-main-thread support, and a dedicated image CDN/proxy where source terms permit it. The current Steam controller changes reduce unnecessary selected columns and payload fields, but do not yet paginate the full inventory.

## Guardrails

- Do not silently drop inventory or market data to improve speed.
- Do not show fake skeleton completion or stale prices as current.
- Do not make market data less frequent without clearly communicating freshness.
- Keep pagination and filters functional.
- Verify performance changes with real measurements and compare first-load and repeat-navigation behaviour.
