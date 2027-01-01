# SkinBuddy experience redesign package

This folder contains complete frontend replacement files for the SkinBuddy redesign. The files outside this package are the working branch changes; applying the package is a separate step on your local project.

## Apply the update

1. Back up or commit your current project.
2. Download and extract the branch archive.
3. Copy the contents of `redesign-package/resources/` into the matching `resources/` folder, keeping the directory structure.
4. Copy the contents of `redesign-package/app/` into the matching `app/` folder, keeping the directory structure. Review the included `HandleInertiaRequests.php` before replacing your local copy.
5. Copy the included files from `redesign-package/config/` into the matching `config/` folder. This includes `admin.php`, `investment.php` and `market.php`.
6. Copy the included files from `redesign-package/database/migrations/` into your matching `database/migrations/` folder.
7. Review and merge `redesign-package/routes/web.php` and `redesign-package/routes/console.php` into your existing route files. They contain the complete branch files; do not overwrite locally customised files without reviewing them.
8. Admin access is temporarily hardcoded to database user IDs **2, 3 and 4** in `config/admin.php`. Only authenticated users with one of those IDs can open `/admin`.
9. If configuration is cached, run `php artisan config:clear`.
10. Run `php artisan migrate` to create the weekly investment report, opportunity archive and external intelligence event tables.
11. Run `php artisan intelligence:sync-steam-news` once to collect the official CS2 Steam News feed. It is also scheduled every six hours and included in Admin Centre's Update Everything action.
12. To publish the first report immediately, run `php artisan investment:publish-weekly --game=cs2`. Use `--game=all` for CS2, Rust and TF2. The Laravel scheduler must be running for weekly publication and daily evaluation to continue automatically.
13. Let Vite reload, then run `npm run build` and review the changed files before deploying.

The weekly investment archive and user-email cleanup add database migrations. The email cleanup makes `users.email` nullable and sets `s-vendelbo@outlook.com` and `s@s.dk` to `NULL`; it does not delete either account. Existing Steam authentication and login routes are retained.

## What changed in this pass

- Replaced the single accent picker with six coordinated color themes: Emerald, Violet, Blue, Amber, Rose and Cyan. Each theme changes the full surface palette as well as navigation, charts and controls, and works independently in dark and light mode.
- Refined light mode with clearer page/surface separation, more deliberate card depth, stronger border contrast and a theme-aware game switcher.
- Corrected the global game context so visiting `/steam` also selects Steam in the game switcher. Steam mode labels its main destinations as Steam Overview and Steam Inventory, keeping account connection separate from inventory browsing.
- Moved Steam Community inventory browsing out of the connection screen and into the dedicated Steam Inventory destination. The connection screen now focuses on account status and sync controls, with a direct inventory shortcut; community sync and price-refresh actions remain available.
- Tailored the shared Portfolio workspace for Steam: Steam-specific copy, item-type filtering, inventory-oriented table columns and marketability/tradability status replace irrelevant skin exterior and profit filters.
- Removed the misleading Steam "Set buy price" action from the inventory card. It now links to the Steam transaction ledger, and the screen clearly explains that Steam purchase costs are not yet included in portfolio profit calculations.
- Added FIFO realised-profit matching to the Steam transaction ledger. Sales are matched to recorded purchase lots by item and transaction date; purchase fees are added to cost basis and selling fees are deducted from proceeds. Unknown purchase costs or unconverted amounts remain excluded, with visible coverage and per-sale profit where the match is complete.
- Reduced the Steam transaction history query to only the ledger fields displayed by the page and removed an unused eager-loaded item relation.
- Added `PRODUCT_ROADMAP.md` documenting the intended Steam Community, multi-market pricing, trustworthy market history/candles, AI prediction research and optional Pro tier. These are future product plans, not active features in this frontend update.

- Added cached catalogue-wide ROI calculation to the Opening hub. It reuses the same probability model, exact Skinport market names, USD/DKK conversion, 24-hour freshness requirement and configured public seller fee as the selected-container analysis. It calculates expected gross/net value, gross/net ROI and break-even chance only when every possible outcome is priced and fresh, the opening cost is known and the probability mass covers a full opening. Unsupported probability models, missing wear models, incomplete quotes and stale container prices remain unranked. Results are cached for 10 minutes and the catalogue sync command invalidates that cache.
- Possible-drop cards now use rarity-coloured borders and subtle rarity-tinted gradients, with the rarity label and chance highlighted. The rarity probability bar has more height and labels larger tiers directly inside their coloured segments; smaller tiers remain readable in the legend.
- The opportunity hub defaults to highest verified ROI sorting, puts containers with verified ROI ahead of unranked entries, shows the ROI data state on each card, and labels a container `Discontinued` only when its imported description explicitly says it is discontinued, no longer available/obtainable, or retired. The upstream catalogue schema does not expose a general active/discontinued flag, so no status is inferred from age alone.
- Made the three-container comparison an expandable panel that is collapsed by default, keeping the selected container analysis focused while retaining shortlist selections when toggled.
- Split Opening into a dedicated CS2 opportunity hub at `/cs2/opening` and a focused container-analysis state at `/cs2/opening?container={id}`. The hub presents all 462 catalogue entries in premium theme-aware cards, with category filters, search, opening-cost sorting, drop counts, quote freshness and probability-model labels. It deliberately does not rank or display unverified ROI; full expected-value and net-return calculations remain on the selected container analysis page.
- Reworked the Opening container picker into a responsive searchable grid with category counts, cost sorting, progressive loading and a persistent current selection. Changing filters no longer hides the analysis panel for the selected container.
- Updated the Opening probability charts and empty states to use the shared theme surfaces so the Odds and Value views remain readable in both light and dark mode. ROI explanations now distinguish cases, capsules, Armory offers and souvenir packages.
- Restricted Opening container and drop price lookups to Skinport so the purchase cost and possible-drop values are compared on one consistent market source rather than mixing provider quotes.

- Rebuilt the landing page around a stronger first impression, a clearer product explanation, supported-game artwork and one primary **Sign in with Steam** action.
- Removed the redundant login link from the landing page without deleting the existing login route or changing Steam authentication.
- Replaced the landing page's mixed hard-coded accent colours with the shared theme tokens.
- Tightened the landing page content so game support, core product benefits, market-data context and common questions each have a clear place.
- Added responsive layouts and contained image hover effects. Whole-card hover lifts are disabled to prevent cards escaping clipped containers and losing their rounded corners.
- Brought Market item details and the Steam integration screen onto the shared workspace surfaces, typography and theme tokens.
- Memoized Steam Community inventory filtering and pagination, plus Market item history calculations, to avoid repeating derived work on unrelated renders.
- Prioritized the landing hero artwork and deferred the supporting artwork with lazy loading and asynchronous image decoding.
- Kept the existing Inertia page resolver's route-level dynamic imports, so page components remain split into separate chunks instead of being loaded as one large page bundle.
- Reworked Portfolio around an investment-first hierarchy: estimated collection value, invested capital, total P/L and ROI first; realised and unrealised results remain distinct.
- Added quick section links, an allocation concentration indicator, and a compact holdings table as the default view. Existing detailed item cards remain available for purchase-cost edits, sale recording, drops, trade protection and per-asset management.
- Moved secondary P/L history and collection composition into expandable sections, and tucked advanced inventory filters behind a disclosure control so the main holdings search stays focused.
- Memoized inventory filter options, allocation summaries and Rust marketability coverage to reduce repeated derived calculations.
- Added lazy loading and asynchronous image decoding for portfolio holdings and activity artwork so offscreen inventory images do not compete with the first viewport.
- Rebuilt the Dashboard as a focused command centre: the Steam view leads with estimated inventory value, pricing coverage and actual inventory breakdowns; game dashboards focus on listing supply, recorded price movers and model forecasts.
- Removed misleading fixed progress bars and avoided treating the top-ten listing sample as the full market listing count. Snapshot counts are labelled as sample counts, while inventory value and pricing coverage use the Steam dashboard's existing backend statistics.
- Replaced the old generic AI pick cards with clearly labelled model forecasts, including explicit handling for missing profit, ROI and confidence values. Added market-data caveats so estimated values and forecasts are not presented as guaranteed selling outcomes.
- Applied the global theme tokens to the Dashboard and added responsive item, allocation and market-signal layouts without changing controller queries or routes.

- Reworked Market Explorer into a discovery workspace with a clearer catalogue snapshot, a dedicated search/filter/sort bar for game markets, theme-aware result rows and responsive layouts. The existing Steam Community search flow, watchlist actions, market movement panels, forecasts and prediction tracking remain in place.
- Corrected the catalogue row layout so price movement is shown once rather than duplicated, keeping the columns aligned with their headings.

- Refined Market item details with theme-aware artwork and price panels, clearer lowest-listing context, cleaner history-period controls and chart colours that follow the selected workspace accent. Historical direction is described as a historical signal rather than a future prediction. Watchlist and target-price actions are unchanged.

- Reworked Watchlist around four useful signals instead of five repetitive cards, with clearer item rows, target-price actions and responsive layouts that use the shared theme. Fixed the target-price editor's missing conversion-rate variable and made the displayed currency fall back to DKK when exchange rates are unavailable; saved targets remain stored in DKK.

- Refined Price Alerts with a clear unread state, quieter history rows, responsive price details and global theme colours. Corrected the read-state label so a read notification is shown as **Read**, not as another target-reached event; existing mark-one/read-all actions and pagination remain unchanged.

- Brought Transactions into the shared workspace theme across purchase/sale forms, summary metrics, filters, ledger rows and the edit dialog while retaining the existing purchase, sale, edit, delete and filtering handlers. Replaced a corrupted date-placeholder character and clarified the unavailable realised-profit display.

- Added an optional invested-capital line to portfolio history, so users can compare deployed capital with estimated collection value where snapshots contain both series. Added a concentration view for the top three groups in the selected allocation and a price-freshness breakdown across fresh, aging, stale and missing prices. Concentration is explicitly described as exposure rather than a loss prediction, and missing prices are never treated as zero.

- Added an optional side-by-side comparison tray to Market Explorer for up to three selected game-market items. It compares current listing price, recorded 24-hour and 7-day movement, rarity, listing quantity and item details using the existing catalogue records; no new API or fabricated comparison metrics are introduced. Steam Community items keep their separate browse flow.

- Aligned the market analytics chart grid, axes, gradient, empty state and tooltip styling with the same theme-driven chart tokens used by Portfolio and market item details, so the selected accent and light/dark theme carry through the analytics view.

- Hardened the shared market price-change display so missing, zero, non-numeric or incomplete price pairs render as unavailable instead of producing `NaN` or misleading zero-price movements. Gain/loss colours now use the shared semantic theme tokens.

- Extended the exposure and allocation view to Steam Community inventories by grouping priced items into their existing item types and weighting each type by owned quantity. The Steam view now shows meaningful composition instead of an empty allocation panel; values remain limited to items with a DKK market price.

## Existing workspace features retained

The earlier redesign work remains included: shared theme and accent preferences, currency and decimal formatting, compact layout, reduced motion, portfolio sorting, confirmation preferences, account-backed untradable filtering, the refreshed dashboard and portfolio, market intelligence, leaderboard, community, Steam Community pages, watchlist, transactions, alerts and library.

Currency and decimal precision affect display formatting only. They do not alter stored market prices, transaction values or accounting calculations. Currency conversion still depends on the existing exchange-rate feed; if a rate is unavailable, the source currency is retained. Browser display preferences remain local to the browser. Hide-untradable remains saved to the signed-in account using the existing endpoint and backend filter.

## Performance and image-loading work

- Added browser-native deferred rendering for long dashboard, market research and portfolio sections below the first viewport. This reduces initial layout and paint work without removing content or changing the data requests.
- Kept per-item artwork on its existing image providers rather than copying the full skin catalogue into the app. Item artwork is a large, changing long tail; bundling it locally would increase deployment size and create stale copies. Existing lazy loading and asynchronous decoding remain in place.
- The repository snapshot contains no checked-in public image/font asset library to optimize. Local hosting is best reserved for stable, frequently reused brand assets, icons, and placeholders after their source files and formats are available.
- Narrowed the Steam Community portfolio and dashboard database selections to fields those screens actually use. The portfolio no longer retrieves or serializes large Steam description/tag blobs that its UI never reads, and the dashboard returns a compact top-item payload rather than full Eloquent records.
- Normalized Steam Community item artwork URLs in the Steam portfolio response so Steam icon hashes resolve through the Steam image CDN.
- Next performance work should measure actual browser network and Laravel/Inertia payloads before changing data fetching: identify slow endpoints, oversized props, duplicate requests, and image transfer sizes; then add pagination, caching or narrower payloads where evidence supports it.

## Performance

See [PERFORMANCE.md](./PERFORMANCE.md) for the image-hosting decision, current browser-rendering improvements and the next measurement-led optimization pass.
\n## Product direction

See [PRODUCT_ROADMAP.md](./PRODUCT_ROADMAP.md) for the planned multi-market pricing, AI research and Pro direction. These capabilities are intentionally documented rather than represented as working features before their data pipelines and model evaluation exist.

## Included replacement files

Backend replacements:
- `app/Http/Controllers/SteamCommunityPortfolioController.php`
- `app/Http/Controllers/SteamCommunityDashboardController.php`
- `app/Http/Controllers/SteamCommunityTransactionController.php`

Frontend replacements:
- `resources/css/app.css`
- `resources/js/app.jsx`
- `resources/js/lib/appSettings.js`
- `resources/js/lib/theme.js`
- `resources/js/hooks/useCurrency.js`
- `resources/js/Layouts/AppLayout.jsx`
- `resources/js/Pages/Analytics.jsx`
- `resources/js/Pages/Auth/Login.jsx`
- `resources/js/Pages/Collections/Index.jsx`
- `resources/js/Pages/Collections/Show.jsx`
- `resources/js/Pages/Community/Index.jsx`
- `resources/js/Pages/Community/Profile.jsx`
- `resources/js/Pages/Dashboard.jsx`
- `resources/js/Pages/Landing/Index.jsx`
- `resources/js/Pages/Legal/Privacy.jsx`
- `resources/js/Pages/Legal/Terms.jsx`
- `resources/js/Pages/Library/Category.jsx`
- `resources/js/Pages/Library/Index.jsx`
- `resources/js/Pages/Market/Index.jsx`
- `resources/js/Pages/Market/Intelligence.jsx`
- `resources/js/Pages/Market/Show.jsx`
- `resources/js/Pages/Portfolio/Index.jsx` — investment-first overview and holdings table
- `resources/js/Pages/PriceAlerts/Index.jsx`
- `resources/js/Pages/Settings/Index.jsx`
- `resources/js/Pages/Skins/Show.jsx`
- `resources/js/Pages/Steam.jsx`
- `resources/js/Pages/SteamCommunity/Analytics/Index.jsx`
- `resources/js/Pages/SteamCommunity/Dashboard/Index.jsx`
- `resources/js/Pages/SteamCommunity/Leaderboard/Index.jsx`
- `resources/js/Pages/SteamCommunity/Market/Index.jsx`
- `resources/js/Pages/SteamCommunity/Portfolio/Index.jsx`
- `resources/js/Pages/Transactions.jsx`
- `resources/js/Pages/Watchlist/Index.jsx`

## Validation notes

The package copies are synced from the matching source files on this branch. The repository snapshot available for this pass does not include the local Laravel/Vite project manifests needed to run a build, and no browser interaction test has been run. Please run the build locally and test Steam sign-in, market item details, portfolio table and detailed-card actions, allocation, watchlist, alerts, transactions and Steam Community flows before deploying.


## Admin centre

The new `/admin` area is protected by authentication and a server-side hardcoded user ID allowlist (`[2, 3, 4]`) in `config/admin.php`. This is a temporary development shortcut; replace it with managed roles/permissions before public launch. It currently reports database-backed account, catalogue, Steam inventory, transaction and prediction counts; recent registrations; market data update timestamps; and non-secret runtime configuration. Counts are cached for 60 seconds. Missing tables are reported as unavailable rather than zero. This is an initial operations overview—not yet a full log viewer, user-management console, queue monitor or AI model evaluation suite.


## Opening workspace

- Rebuilt the CS2 Opening page around selecting an individual Armory offer, case, sticker capsule or souvenir package. The selected container shows its calculated opening cost, possible contents, source and pricing coverage; there are no user-editable cost fields.
- Sticker categories contain sticker and autograph capsules only. Individual stickers are possible drops, never opening opportunities themselves.
- Added a local catalogue importer for ByMykel/CSGO-API. It imports weapon cases, sticker/autograph capsules and souvenir packages, plus a curated list of Armory skin, sticker and charm collections with their listed contents.
- Container listings are matched against SkinBuddy's existing CS2 `market_items` catalogue. Case cost includes the configured $2.49 weapon-case key; souvenir packages have no separate key. The three legacy key capsules (Sticker Capsule, Sticker Capsule 2 and Community Sticker Capsule 1) include a separate $0.99 capsule key; other sticker and autograph capsules do not require a key.
- The ByMykel catalogue supplies possible contents. The importer downloads `crates.json`, `collections.json` and `skins_not_grouped.json`; the latter enriches each skin drop with its float range and whether normal, StatTrak and Souvenir variants exist.
- Weapon-case rarity odds use the published Perfect World China disclosure. Valve has not published regional odds for other markets. Each item within a rarity tier is treated as equally likely; eligible case skins receive the published 1-in-10 StatTrak roll. Wear chances use the community-measured CSFloat float distribution fitted to each skin's min/max float, so wear is explicitly an estimate rather than an official probability.
- Souvenir packages use the exact package-specific rarity table matching the rarities present in that package. Packages whose rarity set has no published table, plus DreamHack 2013 and EMS One 2014 packages whose item selection spans multiple collections, show no odds or ROI. Souvenir rewards are matched to exact `Souvenir [skin] (Wear)` Skinport market names; normal skin prices are never substituted. Souvenir wear chances use the community float model as an estimate, and any sticker premium is not separately modelled.
- Sticker capsule and Armory rarity odds are marked estimated. They use a community 1:5 rarity progression and assume equal chance for each item within a tier; they are not labelled as official Valve odds.
- Both container costs and possible-drop prices use Skinport only, so one ROI calculation never mixes market providers. Case and supported souvenir listing-value estimates require a fresh exact quote for every possible wear/StatTrak outcome and a fresh container price. Sticker capsule and Armory sticker/charm estimates require every possible drop to have a fresh exact quote. Armory skin valuation remains withheld until its wear and StatTrak variants are fully priced.
- Added a three-slot comparison shortlist. It sorts selected containers by known opening cost and compares category, drop count, probability-model quality, container quote freshness, and exact drop-price coverage for the currently analysed container. Detailed expected net return is intentionally shown only for the selected/analysed container; other entries prompt the user to analyse them rather than displaying guessed ROI.
- The page separates probability-weighted lowest-listing value from estimated net proceeds. Net estimates apply the standard 8% Skinport public seller fee to each outcome, rounded up to one USD cent. Skinport also publishes a reduced 6% high-value fee, but it is not applied because eligibility depends on the seller's account currency. The private-sale 2% rate is not used. Net proceeds assume a sale at the current lowest ask; they are not guaranteed cash-out values and do not model liquidity, undercutting, price movement or time-to-sale.

- Armory offers use an explicit allowlist in `config/opening.php` with their Star costs (4-star skin collections, 1-star sticker collections and 3-star charm collections). Opening cost is Stars × $0.40. The importer does not mislabel ordinary collections as Armory rewards.



## Opening catalogue setup

The Opening workspace imports container and collection data from [ByMykel/CSGO-API](https://github.com/ByMykel/CSGO-API) (MIT licence), plus wear/variant metadata from `skins_not_grouped.json`. Weapon-case odds use the [Perfect World China disclosure](https://www.csgo.com.cn/news/gamebroad/20170911/206155.shtml); Valve has not published regional odds for other markets. Souvenir odds use only the exact rarity-set tables in that disclosure, while unsupported multi-collection packages are withheld. Sticker capsule and Armory odds use a clearly labelled estimated community 1:5 rarity progression. Case and souvenir wear chances use CSFloat's measured raw-float distribution fitted to each skin's min/max float; this is an estimate, not an official Valve probability. Case and supported souvenir expected listing value is shown only when every exact wear/StatTrak or Souvenir wear quote and the container price are fresh. Sticker/charm pools require complete exact current prices; Armory skin valuation remains withheld until its wear and StatTrak outcomes are fully priced. A separate net estimate applies the standard 8% Skinport public seller fee to each outcome; the reduced 6% tier is not assumed because its threshold depends on seller currency.

For a local installation:

1. Copy the included `database/migrations/` folder into your project's `database/migrations/` folder.
2. Copy the included `app/Models/OpeningContainer.php`, `app/Console/Commands/SyncOpeningCatalogue.php` and `app/Http/Controllers/OpeningController.php` into their matching paths.
3. Copy `config/opening.php` into your project's `config/` folder.
4. Run `php artisan migrate`.
5. Run `php artisan opening:sync-catalogue`.
6. Run `php artisan optimize:clear` and refresh the Opening page.

Sealed Genesis and Dead Hand terminals are intentionally not treated as ordinary one-drop cases: their in-game flow is a sequence of offers that the user may buy or pass, so they need a separate model.

The importer stores the catalogue and its drop-pool contents in the local database. The page matches container listings and the selected container's possible drops against the existing CS2 `market_items` catalogue. For case skins, SkinBuddy looks up each wear and eligible StatTrak variant by its exact Steam market hash name. Missing or stale outcomes are not filled from another variant, and case EV stays hidden until all outcomes have fresh quotes. Case opening cost includes the configured $2.49 key; souvenir packages have no separate key. The three legacy key capsules (Sticker Capsule, Sticker Capsule 2 and Community Sticker Capsule 1) include the configured $0.99 key; other sticker and autograph capsules do not require a separate key, based on the [CSGO Database capsule guide](https://www.csgodatabase.com/sticker-capsules/). Armory offers are not part of this crate feed and remain separate.

The sync command can be run again at any time; it updates known source records without deleting existing rows. The market catalogue must already be populated for container prices to appear.


Skinport fee reference for Opening net proceeds:
- Standard public seller fee assumption: 8%.
- Skinport also publishes a reduced 6% high-value tier, but Opening does not apply it because the threshold depends on the seller's account currency.
- Fee schedule: https://skinport.com/blog/lower-fees-for-everybody
- FAQ fee details and fee rounding: https://skinport.com/faq
The private-sale 2% fee is not used. Fees are estimated per outcome using the standard 8% fee and rounded up to one USD cent. Because input prices are lowest asking prices, net proceeds remain indicative rather than guaranteed.


Probability-model scope:
- Weapon-case rarity odds use the published Perfect World China disclosure. Valve has not published odds for other regions.
- Souvenir packages use only the five exact rarity-set tables in that disclosure. Unsupported or non-matching rarity sets deliberately show no odds.
- Sticker capsule and Armory rarity progression is labelled estimated (community 1:5 tier progression); it is not presented as an official Valve probability.
- Source: https://cs2cases.io/odds and https://cs2cases.io/methodology


Souvenir valuation:
- The importer now downloads ByMykel's `skins_not_grouped.json` in addition to the container catalogue. It enriches each container drop with its float range and whether StatTrak/Souvenir variants exist.
- Souvenir prices are looked up under the exact `Souvenir [skin] (Wear)` market hash name. They are never substituted with normal skin prices.
- Souvenir tier odds use only the five exact rarity-set tables published in the Perfect World disclosure. A package whose rarity set does not match a published table remains without odds and ROI.
- Souvenir wear probabilities reuse the CSFloat community-measured float model as an estimate. Valve has not published souvenir wear odds; the Souvenir sticker premium is not separately modelled.

- DreamHack 2013 and EMS One 2014 souvenir packages remain visible but have no probability model because their drop pools span multiple collections and the selection rule is not verified.

- Capsule key pricing is separate from weapon-case key pricing: $0.99 for the three legacy key capsules; $2.49 for weapon cases. All other sticker/autograph capsules open without a key.


## Latest workspace polish

- Updated primary and admin navigation states to use the selected palette tokens instead of fixed violet/emerald colours. Active links, icons, hover states, sidebar chrome and the sticky header now follow the chosen accent and light/dark surface system.
- Expanded the colour-theme previews in Settings to show the selected palette's page/surface tint, base surface, accent and chart colour. Preview swatches adapt to the current light or dark mode.
- Extended compact mode to common medium-density cards and layouts without hiding information or reducing text readability.
- Kept reduced-motion behaviour global and accessibility-oriented; it disables nonessential animation and transition timing without changing application behaviour.


## Latest market research update

- Restored the Market Explorer's below-seven-day-average research shortlist as a visible, filterable section. It supports minimum-discount, weapon, rarity and ranking filters, and shows up to 12 of the highest-ranked matches at a time.
- The shortlist reuses the existing backend opportunity scores, discount calculations, confidence adjustments and listing-supply signals. It does not create new forecasts or treat a discount as a buy recommendation.
- Hardened Market Explorer filter initialization so malformed or non-string sort values cannot be passed to React as lazy state initializer functions.
- Aligned legacy Market Explorer cards, filters, comparison panels, forecast panels and Analytics surfaces with the global light/dark palette tokens. Semantic gain/loss colours remain separate.
- Made Market Insights headings and descriptions follow the active game rather than referring to CS2 on every route.


## Latest portfolio and inventory update

- Added holdings filters for fully fresh prices, aging prices, stale prices and holdings containing unpriced units. These filters use the existing per-item price-freshness metadata and do not infer freshness from the displayed price alone.
- Added a price-freshness sort option, ranking holdings by their share of units with fresh pricing.
- The holdings toolbar now reports fresh and unpriced unit counts alongside the current filtered result count and page.
- Unified legacy portfolio panels, cards, text, borders, inputs and selects with the active global light/dark theme tokens. Positive and negative performance colours retain their semantic meaning.
- Existing portfolio accounting, FIFO transaction logic, holdings grouping, pagination and market-value calculations are unchanged.


## Opening calculation integrity update

- The selected-container calculator now independently verifies that all priced normal, StatTrak, wear and souvenir outcomes cover a complete 100% probability distribution (within 0.25 percentage points) before publishing expected value or ROI.
- Exact-price Armory and capsule pools receive the same complete-probability check. Net estimates also require a numeric fee-adjusted outcome value; missing net values cannot silently contribute zero.
- The selected analysis reports probability coverage and explains whether ROI is withheld because odds, wear assumptions, container pricing or exact drop quotes are incomplete.
- Corrected the legacy capsule-key setup note to match the configured $0.99 capsule key assumption. Weapon-case keys remain $2.49.


- Added search and sorting to the selected container's possible-drop list. Users can find a reward by name or rarity and rank results by probability, observed price or name without changing the underlying odds or valuation.


## Latest opening comparison update

- Opening opportunity cards now show net ROI only when the catalogue-wide model marks the result complete and provides a finite net ROI. Armory cards identify their fixed Star-based cost rather than incorrectly reporting a missing container market quote.
- The comparison panel now uses catalogue-wide verified net ROI and expected net value for every selected container that has a complete model, instead of only displaying return data for the currently analysed container.
- Comparison cards show the exact-outcome quote coverage and probability coverage where available, and explain why an opportunity remains unverified.
- These changes preserve the existing opening-cost ranking; they do not imply that containers without a verified ROI are profitable or comparable by expected return.


## Latest opening comparison controls

- Added comparison ranking modes for lowest opening cost, highest verified net ROI and highest verified chance of beating opening cost after estimated seller fees.
- ROI-based rankings place opportunities without a complete verified net ROI after verified opportunities; missing break-even probabilities are not treated as zero.
- Each comparison card labels the ranking basis so the displayed position is not mistaken for a universal investment recommendation.
- The default remains lowest opening cost. Existing comparison selections and the underlying ROI calculations are unchanged.

## Admin centre, settings and account navigation

- Repaired the PHP namespace declaration in `AdminController` and kept the administrator-ID access gate in `config/admin.php`.
- Expanded the Admin centre with catalogue checks for missing/zero prices, stale or undated prices, future-dated updates, missing images, failed queued jobs, market data source counts and runtime configuration.
- Added an operating-cost calculator for domain/DNS, hosting, database/storage, market-data APIs, AI/GPT, email/monitoring and other recurring costs. It calculates monthly, annual and daily estimates.
- Operating-cost estimates are stored in the current admin browser's local storage only. They are not shared or treated as accounting records.
- Settings now uses the same wider page container as the rest of the workspace. Toggle thumbs are vertically centred and move between consistent left/right positions.
- Watchlist has moved from the main sidebar to the account dropdown. The sidebar's Market pricing explainer has been removed.
- Admin pricing checks are diagnostics, not automatic proof of a correct market quote. Stale price threshold is 24 hours; future timestamps are flagged when more than five minutes ahead of server time.


## Admin maintenance controls

The Admin Centre includes an **Update everything** action. It requests a scheduled maintenance run; it does not execute long-running market imports inside the browser request.

The runner refreshes, in order:

1. CS2 Skinport market catalogue and prices.
2. Rust market catalogue and prices.
3. TF2 market catalogue and prices.
4. Steam market catalogue prices (up to 20 items per run).
5. Prices for tracked CS2 items.
6. Prices for tracked Steam items (up to 20 items per run).
7. Five pages of the Steam Community catalogue.
8. CS2 cases, sticker capsules, Armory offers and souvenir packages.
9. Market intelligence cache.
10. Watchlist price alerts.

Existing price-validation protections remain active. Failed steps are recorded in the Admin Centre and do not silently stop later steps. Admin diagnostics and opening ROI caches are cleared after the run. AI predictions are deliberately excluded to avoid unexpected GPT/API usage.

**One-time server requirement:** Laravel's scheduler must be running (the same scheduler that runs the existing hourly market syncs). The maintenance request is picked up on its next minute tick. Configure the normal Laravel scheduler once in the hosting control panel/cron service; you do not need to run an Artisan command for each refresh. If the status remains queued, the scheduler is not running or is not reaching this application.

The Watchlist menu now links to the current game's route. The legacy `/watchlist` URL redirects to the CS2 Watchlist.


### Maintenance recovery safeguard

- The Admin Centre now detects a refresh request that remains queued for more than 15 minutes or running for more than 3 hours 15 minutes. It marks the run as failed, records a watchdog result, clears the stale request/runner locks and allows a new attempt. This prevents a crashed scheduler or interrupted command from leaving the button permanently disabled.


## Latest market-data integrity update

- Market Insights now reports how many priced catalogue entries were updated within the last 24 hours, the percentage of priced entries with fresh quotes, and the number of aging/stale quotes.
- Biggest price movements now require a current catalogue quote updated within 24 hours and a historical comparison snapshot within a bounded 36-hour window around the selected comparison date. Old historical rows and stale current listings are excluded instead of being presented as current market movements.
- Dashboard portfolio pricing-health counts now use the last trusted price and verified timestamp. An unverified current-price field is no longer counted as a valid priced holding.
- These are data-quality safeguards, not guarantees that a listing can be sold at its displayed price. The 24-hour and 36-hour windows are explicit filters; missing coverage remains unavailable rather than being inferred.


## Advanced market terminal

- Added an **Advanced terminal** section to the CS2, Rust and TF2 navigation. It is intentionally not shown in the separate Steam Community workspace.
- The terminal lets users select a priced Skinport instrument and inspect 1D, 7D, 30D, 90D or 1Y historical price action.
- Candlesticks are built from the actual recorded Skinport price snapshots in each time bucket: first observation (open), highest (high), lowest (low) and last (close). Suspicious observations with unresolved price flags are excluded.
- Includes 7- and 20-candle simple moving averages, a 14-period RSI readout, period change and historical data coverage.
- This is a read-only analysis page and does not add a database migration or change portfolio accounting. It uses existing `market_items`, `market_price_histories` and price-flag data.
- Important distinction: these are aggregated listing-price observations, not exchange-traded OHLC bars. Listing quantity is not presented as traded volume. Indicators describe historical behaviour and are not forecasts or buy/sell recommendations.


## AI Investment Intelligence

- Added a weekly investment research workspace under **Advanced → AI Investment Intelligence** for CS2, Rust and TF2.
- The quantitative research engine screens up to 200 fresh Skinport listings per game and requires fresh current quotes plus a minimum usable history. It evaluates daily median prices from up to 365 days, retained-history high/low, 7/30/90-day momentum, RSI, volatility, drawdown and listing-supply changes.
- Each weekly report is immutable and keyed by ISO week. The report stores its own market snapshot, model version, entry prices, bear/base/bull scenarios and 7/30/90-day forecast prices. Later weekly reports never replace earlier ones.
- The opportunity archive tracks actual target-date prices for each horizon and records actual gross/net return, directional correctness and absolute forecast error. Daily evaluation runs automatically through Laravel's scheduler.
- Opportunity scores combine expected net return with transparent risk and data-quality adjustments. The data-quality score is not a probability of success. Forecast ranges are not calibrated confidence intervals.
- Listing quantity is only a supply-side proxy; it is not verified demand, sales volume or traded volume. The current report uses Skinport only, avoiding false multi-market consensus. Historical prices are listing snapshots, not completed sales.
- Expected net ROI deducts the configured market.skinport.sell_fee_percent only. It excludes personal purchase fees, tax, conversion costs and slippage. If the fee is not configured, net ROI is withheld and opportunities are not ranked.
- Optional AI commentary is available as a separate explanation layer. It receives only selected structured evidence and is instructed not to change numeric forecasts or invent market events. It is disabled by default and makes no API calls until explicitly enabled.
- To enable optional AI commentary, add OPENAI_API_KEY=..., INVESTMENT_AI_ENABLED=true, and optionally INVESTMENT_AI_MODEL=gpt-4.1-mini to the server environment. A single bounded request is made per weekly report/game, covering at most 20 shortlisted items. This can incur API usage charges; leave it disabled to use the quantitative model without external AI costs.
- New files include config/investment.php, the weekly-report migration, report models, research service, AI commentary service, controller, publish command, evaluation command and Inertia page.
- Apply the new database migration with php artisan migrate. Publish the first report with php artisan investment:publish-weekly --game=cs2 (or --game=all). Laravel's scheduler must be running for weekly publication and daily evaluation to continue automatically.
- The workspace is research support, not financial advice or a guarantee of future performance. The initial model is a transparent quantitative baseline; it must accumulate evaluated history before its predictive accuracy can be meaningfully assessed.


### Forecast Accuracy Lab
- The AI Investment Intelligence page now calculates 7-, 30- and 90-day forecast accuracy across the full archived report history for the selected game, rather than only the currently selected weekly report.
- Displays evaluated sample counts, unavailable outcomes, average absolute forecast error, directional accuracy, average realised net ROI and the share of evaluated outcomes with positive net returns.
- Metrics are historical sample statistics, not calibrated probabilities or guarantees. They mature as target dates pass and valid price observations become available.


### Market Discovery
- Adds a game-aware Market Discovery page with a signal queue for recent price momentum, listing-supply shifts, 90-day drawdowns and cross-market quote divergence.
- Uses only fresh stored market quotes and retained price history, excludes unresolved suspicious observations, and compares cross-market prices only for matching item names and currencies.
- Signals are research leads, not forecasts or arbitrage claims. The current view does not yet ingest news, social media or external event feeds; those require separately sourced, timestamped integrations.


### External Intelligence — Steam News
- Adds a scheduled collector for the official Steamworks ISteamNews GetNewsForApp endpoint (CS2 app ID 730). It stores relevant announcement metadata, source URL, publication/capture timestamps, a short plain-text excerpt, matched terms and a transparent keyword relevance score.
- The collector is idempotent by Steam news ID and runs every six hours. It is also included in the Admin Centre's Update Everything sequence.
- Market Discovery displays relevant Steam posts separately from quantitative price/supply signals. Keyword relevance is not AI fact-checking and an announcement is not treated as proof of a price catalyst.
- This integration does not yet ingest social media, Reddit, third-party esports feeds or external marketplace APIs.

- The next CS2 weekly investment report can include a frozen snapshot of up to 12 recent official Steam News posts (published within the previous 30 days). If optional AI commentary is enabled, those posts are supplied as broad context only; the model is instructed not to treat an announcement as an item-specific catalyst without direct evidence. Existing published reports are not rewritten.


### Event Impact Lab
- Market Discovery now includes a historical event study for recent official CS2 Steam announcements.
- For each event, SkinBuddy compares the average of each matched item's daily median Skinport listing price during the three days before publication with the days 1–3 after publication, then separately measures days 4–7.
- The study uses up to 300 currently fresh, higher-supply CS2 Skinport items, requires matching item currency, excludes unresolved suspicious price observations and reports the matched-item sample size.
- Median market reaction and share of items rising are withheld unless at least five items have observations in both windows. Newer events can have incomplete follow-through data.
- This is observational event research, not causal attribution, completed-sale return, or a trading signal. Steam announcements can coincide with unrelated market movements; the tool does not claim that they caused the observed changes.
- No new migration or external API key is required. The panel becomes more informative as daily Skinport price snapshots accumulate after announcements.


## Portfolio Strategy Lab

The game-specific Portfolio Strategy Lab adds portfolio concentration diagnostics, fresh-price coverage checks, a hypothetical market-wide stress simulator, saved entry/exit plans and a small research shortlist from the latest weekly investment report.

### Setup

Run `php artisan migrate` to create the personal `portfolio_strategy_plans` table. No external API key is required. Saved plans are scoped to the signed-in user and selected game. The scenario simulator is client-side and does not change holdings or execute trades.

### Risk and scenario methodology

- Allocation and concentration use only holdings with a verified price updated within the last 24 hours.
- Stale and unpriced holdings are counted separately and excluded from priced-value concentration.
- Market-wide scenarios apply a single percentage shock to the currently priced portfolio. Additional capital is displayed as cash at face value; no return is assumed.
- The portfolio analyst panel uses deterministic checks for concentration, valuation coverage and incomplete cost basis. It is not presented as an AI-generated recommendation.
- Saved plans are notes and tracking states only; they do not place orders or automatically execute trades.

### Weekly forecast outcome tracking

The weekly report archive now records, for each 7/30/90-day horizon, observed price change from entry, actual net return after the configured Skinport seller fee, target hit/miss, gap versus the forecast target, absolute forecast error and comparison with a no-change entry-price baseline. The accuracy lab reports target-hit rate and how often the model beat that baseline alongside directional accuracy and actual net return.

Only matured horizons with valid price observations count as evaluated. If the evaluation window has no valid quote, it is marked unavailable rather than treated as a loss or success. These statistics describe historical performance and do not establish that the model will keep working.


### Market Discovery data-quality upgrade
- Adds a 30-day median comparison for current provider quotes. Quotes at least 35% above or below the median are marked as anomalies for review; this is a heuristic, not proof of a bad quote.
- Adds data-quality tiers based on history coverage and quote age: strong (20+ daily history points and quote no older than 6 hours), limited (8+ daily points and quote no older than 24 hours), otherwise weak.
- Adds anomaly and strong-coverage summary metrics, a quote-anomaly filter, best-quality sorting, quote age and baseline deviation details on each signal.
- Signal scoring remains a ranking of observed movement patterns, not a forecast or investment recommendation. Price anomaly tags do not establish manipulation or executable arbitrage.
- No new tables or migrations are required.


### Admin market coverage diagnostics
- Adds per-game catalogue totals, priced-row counts, fresh rows (updated within 24 hours) and stale/undated rows.
- Adds per-source freshness summaries with each provider's latest recorded update and stale-row count.
- These are read-only diagnostics based on stored `market_items` rows; missing schema fields remain unknown. No migration or external API calls are introduced.


### Trusted market pricing and dashboard layout
- Market quotes for CS2, Rust and TF2 are only surfaced in the dashboard, Market Explorer, market intelligence, item detail and watchlist value calculations when the exact item has at least **five active Skinport listings** and the quote was refreshed within 24 hours. Steam Community values require at least five active Steam Market sell listings and a market quote refreshed within 24 hours.
- A game-skin portfolio valuation additionally requires a verified quote from the last 24 hours and a matching market catalogue item with five or more listings. Older or thinly listed quotes are withheld from current portfolio value and unrealised P/L; purchase cost and transaction accounting remain intact. Legacy game and Steam portfolio snapshots are withheld until fresh snapshots have been recorded under the same listing-depth rule.
- Price validation will not promote a quote to verified when listing depth is below five. Historical observations are only considered when they also recorded five or more listings. This is separate from the minimum of five historical observations used by the price-history validator.
- Dashboard sections can be hidden in Customize mode and restored from the plus menu. The layout is stored locally per game workspace. A Settings switch to enable/disable dashboard editing is intentionally left for the next settings pass.
- Fresh-install and reset defaults are dark Violet and EUR. Existing saved theme and currency preferences are preserved.
- Landing-page finishing pass adds a sticky blurred navigation bar, more deliberate preview framing, restrained hover feedback and reduced-motion handling.

- Dashboard block visibility is stored in browser local storage. The future Settings switch to enable/disable dashboard editing is not included in this pass.


## Collection artwork and inventory visibility fixes

- Collection importers now accept artwork from `image_url`, `image`, or the first crate's `image` / `image_url` / `icon_url` fields, and preserve an existing image when a later source record omits it.
- Collection pages fall back to artwork from a linked market item when collection-level artwork is unavailable.
- Portfolio holdings no longer discard inventory records solely because they are both non-tradable and non-marketable. These flags are shown as item status; untrusted prices remain excluded from portfolio valuation.
- Empty Rust, TF2, and Steam Community portfolios now explain which inventory is expected and provide the relevant sync action when Steam is connected.

After copying the files, run `php artisan app:import-cs2-collections` to refresh collection artwork and links. Then use the portfolio's sync action for Rust, TF2, or Steam Community as needed. No database migration is required for these changes.


## Laravel Cloud scheduler memory tuning

- Heavy catalogue and price synchronisations are staggered through the hour rather than scheduled together.
- Admin Centre's Update Everything sequence now runs exactly one Artisan step per scheduler tick. It persists progress between ticks and exits between imports, allowing PHP memory to be reclaimed instead of retaining memory across a dozen large commands.
- The admin sequence advances every ten minutes (12 steps, roughly two hours). A failed step is recorded and the next step can still run.
- Market cache warming runs separately twice an hour. Forecast evaluation, report generation and portfolio snapshots are moved to quieter daily time slots.
- Portfolio snapshots are now captured daily rather than hourly to reduce repeated full-accounting work. Historical charts will therefore add one point per day.
- No migration is required. The Laravel Cloud scheduler must still invoke Laravel's scheduler every minute; the schedule itself decides which jobs are due.
- This reduces peak memory pressure caused by long chained maintenance runs and simultaneous scheduled imports. It does not fix a single command that independently exceeds the instance memory limit; if that persists, inspect the failed job/command and reduce its batch size or process its records in chunks.
