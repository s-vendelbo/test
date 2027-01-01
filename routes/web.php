<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AdminMaintenanceController;
use App\Http\Controllers\MarketItemController;
use App\Http\Controllers\AnalyticsController;
use App\Http\Controllers\GlobalMarketController;
use App\Http\Controllers\SkinController;
use App\Http\Controllers\SteamController;
use App\Http\Controllers\SteamCommunityMarketController;
use App\Http\Controllers\SteamCommunityPortfolioController;
use App\Http\Controllers\SteamCommunityDashboardController;
use App\Http\Controllers\SteamCommunityLeaderboardController;
use App\Http\Controllers\SteamCommunityAnalyticsController;
use App\Http\Controllers\SteamCommunitySnapshotController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\WatchlistController;
use App\Http\Controllers\PriceAlertController;
use App\Http\Controllers\SteamAuthController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\DashboardMarketController;
use App\Http\Controllers\CollectionController;
use App\Http\Controllers\MarketIntelligenceController;
use App\Http\Controllers\ItemLibraryController;
use App\Http\Controllers\OpeningController;
use App\Http\Controllers\AdvancedController;
use App\Http\Controllers\InvestmentIntelligenceController;
use App\Http\Controllers\MarketDiscoveryController;
use App\Http\Controllers\PortfolioStrategyController;
use Illuminate\Support\Facades\Route;


// Public SkinBuddy landing page
Route::get('/', function () {
    return Inertia\Inertia::render('Landing/Index');
})->name('home');
// Public privacy policy
Route::get('/privacy', function () {
    return Inertia\Inertia::render('Legal/Privacy');
})->name('privacy');

// Public terms of service
Route::get('/terms', function () {
    return Inertia\Inertia::render('Legal/Terms');
})->name('terms');
// Steam authentication callbacks
Route::get('/auth/steam/redirect', [SteamAuthController::class, 'redirect'])
    ->name('steam.auth.redirect');

Route::get('/auth/steam/callback', [SteamAuthController::class, 'callback'])
    ->name('steam.auth.callback');

Route::middleware(['auth'])->group(function () {

    // Backwards-compatible default Watchlist URL; game-specific routes remain canonical.
    Route::redirect('/watchlist', '/cs2/watchlist');

    Route::get('/admin', [AdminController::class, 'index'])->name('admin.index');
    Route::post('/admin/maintenance', [AdminMaintenanceController::class, 'start'])->name('admin.maintenance.start');
    Route::get('/admin/maintenance/status', [AdminMaintenanceController::class, 'status'])->name('admin.maintenance.status');

    // Account settings
    Route::get('/settings', fn () => Inertia\Inertia::render('Settings/Index'))
        ->name('settings.index');

    Route::patch('/settings/preferences', function (\Illuminate\Http\Request $request) {
        $validated = $request->validate([
            'hide_untradables' => ['required', 'boolean'],
        ]);

        $request->user()->update($validated);

        return back();
    })->name('settings.preferences');

    // Steam account-level connection
    Route::get('/steam', [SteamController::class, 'index'])
        ->name('steam.index');

    Route::get('/steam/redirect', [SteamAuthController::class, 'redirect'])
        ->name('steam.redirect');

    Route::get('/steam/callback', [SteamController::class, 'callback'])
        ->name('steam.callback');

    Route::post('/steam/sync', [SteamController::class, 'sync'])
        ->name('steam.sync');
Route::post('/steam/protected-inventory', [SteamController::class, 'importProtectedInventory'])
    ->name('steam.protected-inventory');

Route::post('/steam/community-sync', [SteamController::class, 'syncCommunity'])->name('steam.community-sync');

Route::post('/steam/community-prices', [SteamController::class, 'syncCommunityPrices'])
    ->name('steam.community-prices');

    Route::delete('/steam/disconnect', [SteamController::class, 'disconnect'])
        ->name('steam.disconnect');

    Route::get('/steam-community/dashboard', [SteamCommunityDashboardController::class, 'index'])
        ->name('steam-community.dashboard');
    Route::get('/steam-community/portfolio', [SteamCommunityPortfolioController::class, 'index'])
        ->name('steam-community.portfolio.index');
    // Steam Community Market
    Route::get('/steam-community/analytics', [SteamCommunityAnalyticsController::class, 'index'])
    ->name('steam-community.analytics');

Route::post('/steam-community/snapshots', [SteamCommunitySnapshotController::class, 'store'])->name('steam-community.snapshots.store');

    Route::get('/steam-community/leaderboard', [SteamCommunityLeaderboardController::class, 'index'])
        ->name('steam-community.leaderboard');

    Route::patch('/steam-community/leaderboard/privacy', [SteamCommunityLeaderboardController::class, 'updatePrivacy'])
        ->name('steam-community.leaderboard.privacy');
    Route::get('/steam-community/market', [SteamCommunityMarketController::class, 'index'])
        ->name('steam-community.market.index');
    Route::get('/steam-community/transactions', [\App\Http\Controllers\SteamCommunityTransactionController::class, 'index'])
        ->name('steam-community.transactions.index');
    Route::post('/steam-community/items/{item}/purchase', [\App\Http\Controllers\SteamCommunityTransactionController::class, 'purchase'])
        ->name('steam-community.items.purchase');
    Route::post('/steam-community/items/{item}/sell', [\App\Http\Controllers\SteamCommunityTransactionController::class, 'sell'])
        ->name('steam-community.items.sell');
    Route::patch('/steam-community/transactions/{transaction}', [\App\Http\Controllers\SteamCommunityTransactionController::class, 'update'])
        ->name('steam-community.transactions.update');
    Route::delete('/steam-community/transactions/{transaction}', [\App\Http\Controllers\SteamCommunityTransactionController::class, 'destroy'])
        ->name('steam-community.transactions.destroy');
    // Game-specific routes
    Route::pattern('game', 'cs2|rust|tf2');

    Route::prefix('{game}')->name('game.')->group(function () {

        Route::get('/dashboard', [DashboardMarketController::class, 'index'])
            ->name('dashboard');

        // Community
        Route::get('/community', [CommunityController::class, 'index'])
            ->name('community.index');

        Route::get('/community/{user}', [CommunityController::class, 'show'])
            ->name('community.show');

        // Price alerts
        Route::get('/price-alerts', [PriceAlertController::class, 'index'])
            ->name('price-alerts.index');

        Route::patch('/price-alerts/read-all', [PriceAlertController::class, 'markAllAsRead'])
            ->name('price-alerts.read-all');

        Route::patch('/price-alerts/{priceAlert}/read', [PriceAlertController::class, 'markAsRead'])
            ->name('price-alerts.read');

        // Watchlist
        Route::get('/watchlist', [WatchlistController::class, 'index'])
            ->name('watchlist.index');

        Route::post('/market/{marketItem}/watchlist', [WatchlistController::class, 'store'])
            ->name('watchlist.store');

        Route::put('/watchlist/{marketItem}', [WatchlistController::class, 'update'])
            ->name('watchlist.update');

        Route::delete('/watchlist/{marketItem}', [WatchlistController::class, 'destroy'])
            ->name('watchlist.destroy');

        // Stored-data market discovery and cross-market signals
        Route::get('/market-discovery', [MarketDiscoveryController::class, 'index'])
            ->name('market-discovery.index');

        // Weekly AI investment intelligence and report archive
        Route::get('/investment-intelligence', [InvestmentIntelligenceController::class, 'index'])
            ->name('investment-intelligence.index');

        // Portfolio risk, scenario simulation and saved strategy plans
        Route::get('/strategy-lab', [PortfolioStrategyController::class, 'index'])
            ->name('strategy-lab.index');
        Route::post('/strategy-lab/plans', [PortfolioStrategyController::class, 'store'])
            ->name('strategy-lab.plans.store');
        Route::patch('/strategy-lab/plans/{plan}', [PortfolioStrategyController::class, 'update'])
            ->name('strategy-lab.plans.update');
        Route::delete('/strategy-lab/plans/{plan}', [PortfolioStrategyController::class, 'destroy'])
            ->name('strategy-lab.plans.destroy');

        // Advanced market terminal
        Route::get('/advanced', [AdvancedController::class, 'index'])
            ->name('advanced.index');

        // Analytics and market intelligence
        Route::get('/analytics', [AnalyticsController::class, 'index'])
            ->name('analytics.index');

        Route::get('/market-intelligence', [MarketIntelligenceController::class, 'index'])
            ->name('market-intelligence.index');

        // Skins and portfolio
        Route::get('/skins', [SkinController::class, 'portfolio'])
            ->name('skins.index');

        Route::post('/skins', [SkinController::class, 'store'])
            ->name('skins.store');

        Route::post('/skins/bulk-purchase', [TransactionController::class, 'bulkPurchase'])
            ->name('skins.bulk-purchase');

        Route::get('/skins/{skin}', [SkinController::class, 'show'])
            ->name('skins.show');

        Route::patch('/skins/{skin}', [SkinController::class, 'update'])
            ->name('skins.update');

        Route::delete('/skins/{skin}', [SkinController::class, 'destroy'])
            ->name('skins.destroy');

        Route::post('/skins/{skin}/purchase', [TransactionController::class, 'purchase'])
            ->name('skins.purchase');

        Route::post('/skins/{skin}/sell', [TransactionController::class, 'sell'])
            ->name('skins.sell');

Route::get('/collections', [CollectionController::class, 'index'])
    ->name('collections.index');
        // Collections
        Route::get('/collections/{collection:slug}', [CollectionController::class, 'show'])
            ->name('collections.show');

        // Opening and ROI research
        Route::get('/opening', [OpeningController::class, 'index'])->name('opening.index');

        // Market and library
        Route::get('/market', [GlobalMarketController::class, 'index'])
            ->name('market.index');

        Route::get('/market/{marketItem}', [MarketItemController::class, 'show'])
            ->name('market.show');

        Route::get('/library', [ItemLibraryController::class, 'index'])
            ->name('library.index');

        Route::get('/library/{category}', [ItemLibraryController::class, 'show'])
            ->name('library.category');

        // Transactions
        Route::get('/transactions', [TransactionController::class, 'index'])
            ->name('transactions.index');

        Route::patch('/transactions/{transaction}', [TransactionController::class, 'update'])
            ->name('transactions.update');

        Route::delete('/transactions/{transaction}', [TransactionController::class, 'destroy'])
            ->name('transactions.destroy');
    });

  });