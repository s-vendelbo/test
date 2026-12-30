# SkinBuddy redesign package

This folder contains complete replacement files for the SkinBuddy frontend redesign. The original project files outside this folder are not changed by this package.

## Apply the update

1. Make a backup or commit your current project before copying anything.
2. Extract this package.
3. Copy the contents of the package's `resources/` folder into the matching `resources/` folder in your Laravel project, keeping the directory structure.
4. Review the changed files in Git before deploying.
5. Refresh the app through your existing Vite development server. No database migration or backend route change is included in this package.

## What changed

- Reworked Settings into a practical preference centre and removed the language selector because the app does not currently have a translation system.
- Connected currency and decimal precision to shared formatting, including portfolio, market, analytics, transactions, watchlist, collections and item details.
- Added shared app preferences for compact layout, reduced motion, portfolio default sorting and destructive-action confirmations.
- Kept the existing account-backed hide-untradable preference and clarified its supported scope.
- Refined the dashboard, portfolio, market explorer, watchlist, collections, alerts, library and Steam Community page presentation.
- Finished the shared theme pass across Steam Community analytics and market, public community listings and profiles, and the Steam sign-in screen. Community profiles now use the same navigation shell as the rest of the app.
- Applied the selected appearance to the public landing and legal pages too, while keeping game-specific identity colours distinct from the workspace accent.
- Rebuilt Market Intelligence and the Steam Community Leaderboard using the shared workspace components.
- Refined portfolio history and profit/loss charts with theme-aware axes, lighter grid lines, clearer hover focus and correct positive/negative bar colours.
- Simplified the portfolio overview by removing a repeated snapshot panel; allocation now has room to breathe while the performance and inventory tools remain available.
- Brought Market Insights onto the shared theme, including its metric cards, market trend chart, controls, tables and surfaces. Positive and negative market movement colours remain meaningful.
- Normalised legacy portfolio surfaces and accent colours so the selected global theme carries through the full page.
- Added reusable theme-aware page surfaces, typography, actions and data-state colours.
- Replaced generic sidebar security copy with a useful note about estimated market prices and actual sale-price differences.
- Unified the shared theme tokens, legacy page accents and app shell so the selected appearance and accent carry through navigation, panels, controls and charts.

## Preferences

- Currency and decimal precision affect display formatting only; they do not alter stored market prices, transaction values or accounting calculations.
- Currency conversion still depends on the existing exchange-rate feed. If a rate is unavailable, the original currency is shown.
- Compact layout and reduced motion are presentation preferences stored in this browser.
- Portfolio sorting sets the initial inventory sort when the portfolio page is opened.
- Confirmation prompts can be disabled for supported destructive actions.
- Hide untradable items remains saved to the signed-in account using the existing endpoint and backend filter.

## Included replacement files

- `resources/css/app.css`
- `resources/js/app.jsx`
- `resources/js/lib/appSettings.js`
- `resources/js/hooks/useCurrency.js`
- `resources/js/Layouts/AppLayout.jsx`
- `resources/js/Pages/Analytics.jsx`
- `resources/js/Pages/Auth/Login.jsx`
- `resources/js/Pages/Collections/Index.jsx`
- `resources/js/Pages/Collections/Show.jsx`
- `resources/js/Pages/Community/Index.jsx`
- `resources/js/Pages/Community/Profile.jsx`
- `resources/js/Pages/Dashboard.jsx`
- `resources/js/Pages/Library/Category.jsx`
- `resources/js/Pages/Library/Index.jsx`
- `resources/js/Pages/Landing/Index.jsx`
- `resources/js/Pages/Legal/Privacy.jsx`
- `resources/js/Pages/Legal/Terms.jsx`
- `resources/js/Pages/Market/Index.jsx`
- `resources/js/Pages/Market/Intelligence.jsx`
- `resources/js/Pages/Portfolio/Index.jsx`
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

## Validation

The files have been reviewed against the current repository structure and existing route/prop contracts. A local Laravel/Vite build and browser interaction test have not been run as part of this GitHub-only pass. Test the main portfolio, market, Steam Community, watchlist, alerts and transaction flows in your local environment before deploying.
