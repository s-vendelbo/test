<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MarketIntelligenceController extends Controller
{
    public function index()
    {
        $requestedGame = request()->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true) ? $requestedGame : 'cs2';

        $oneDayAgo = now()->subDay();
        $sevenDaysAgo = now()->subDays(7);
        $todayStart = now()->startOfDay();

        /*
         * Ignore historical prices matching unresolved suspicious flags.
         */
        $excludeSuspicious = function ($query, string $historyTable) {
            $query->whereNotExists(function ($flags) use ($historyTable) {
                $flags->selectRaw('1')
                    ->from('market_price_flags as flags')
                    ->whereColumn(
                        'flags.market_item_id',
                        "{$historyTable}.market_item_id"
                    )
                    ->whereColumn(
                        'flags.currency',
                        "{$historyTable}.currency"
                    )
                    ->where('flags.provider', 'Skinport')
                    ->where('flags.status', 'suspicious')
                    ->whereNull('flags.reviewed_at')
                    ->whereRaw(
                        "ABS({$historyTable}.price - flags.observed_price)
                        <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)"
                    );
            });
        };

        /*
         * Gainers and losers:
         * Find the latest valid historical price between 1 and 7 days old.
         */
        $rankedHistory = DB::table('market_price_histories')
            ->where('provider', 'Skinport')
            ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
            ->whereBetween('recorded_at', [$sevenDaysAgo, $oneDayAgo])
            ->where('price', '>', 0);

        $excludeSuspicious($rankedHistory, 'market_price_histories');

        $rankedHistory
            ->select([
                'market_item_id',
                'currency',
                'price',
                'recorded_at',
                'id',
            ])
            ->selectRaw(
                '
                    ROW_NUMBER() OVER (
                        PARTITION BY market_item_id, currency
                        ORDER BY recorded_at DESC, id DESC
                    ) AS row_num
                '
            );

        $latestHistory = DB::query()
            ->fromSub($rankedHistory, 'ranked_history')
            ->where('row_num', 1);

        $movementBase = MarketItem::query()
            ->where('market_items.game', $game)
            ->where('market_items.quantity', '>=', 5)
            ->whereNotNull('market_items.last_updated')
            ->where('market_items.last_updated', '>=', now()->subDay())
            ->joinSub($latestHistory, 'history', function ($join) {
                $join->on(
                    'history.market_item_id',
                    '=',
                    'market_items.id'
                )->on(
                    'history.currency',
                    '=',
                    'market_items.currency'
                );
            })
            ->whereNotNull('market_items.min_price')
            ->where('market_items.min_price', '>', 0)
            ->where('history.price', '>', 0)
            ->select([
                'market_items.id',
                'market_items.market_hash_name',
                'market_items.weapon_name',
                'market_items.rarity',
                'market_items.exterior',
                'market_items.image_url',
                'market_items.currency',
                'history.price as previous_price',
                'history.recorded_at as previous_recorded_at',
            ])
            ->selectRaw('market_items.min_price as current_price');

        $movementQuery = DB::query()
            ->fromSub($movementBase, 'items')
            ->select('*')
            ->selectRaw('
                ROUND(
                    ((current_price - previous_price) / previous_price) * 100,
                    2
                ) AS change_percent
            ')
            ->whereRaw(
                'current_price BETWEEN previous_price * 0.25
                AND previous_price * 4'
            );

        $gainers = Cache::remember(
            "market-intelligence:" . $game . ":v8:gainers",
            now()->addMinutes(5),
            fn () => (clone $movementQuery)
                ->whereColumn('current_price', '>', 'previous_price')
                ->orderByDesc('change_percent')
                ->limit(8)
                ->get()
        );

        $losers = Cache::remember(
            "market-intelligence:" . $game . ":v8:losers",
            now()->addMinutes(5),
            fn () => (clone $movementQuery)
                ->whereColumn('current_price', '<', 'previous_price')
                ->orderBy('change_percent')
                ->limit(8)
                ->get()
        );

        /*
         * Trending skins:
         * Valid historical price updates in the last 24 hours.
         */
        $trending = Cache::remember(
            "market-intelligence:" . $game . ":v6:trending",
            now()->addMinutes(5),
            function () use ($oneDayAgo, $excludeSuspicious, $game) {
                $query = MarketItem::query()
                    ->where('market_items.game', $game)
                    ->where('market_items.quantity', '>=', 5)
                    ->whereNotNull('market_items.last_updated')
                    ->where('market_items.last_updated', '>=', now()->subDay())
                    ->join('market_price_histories', function ($join) {
                        $join->on(
                            'market_price_histories.market_item_id',
                            '=',
                            'market_items.id'
                        )->on(
                            'market_price_histories.currency',
                            '=',
                            'market_items.currency'
                        );
                    })
                    ->where('market_price_histories.provider', 'Skinport')
                    ->where(
                        'market_price_histories.recorded_at',
                        '>=',
                        $oneDayAgo
                    )
                    ->where('market_price_histories.price', '>', 0)
                    ->whereNotNull('market_items.min_price')
                    ->where('market_items.min_price', '>', 0);

                $excludeSuspicious(
                    $query,
                    'market_price_histories'
                );

                return $query
                    ->select([
                        'market_items.id',
                        'market_items.market_hash_name',
                        'market_items.weapon_name',
                        'market_items.rarity',
                        'market_items.image_url',
                        'market_items.currency',
                    ])
                    ->selectRaw(
                        'market_items.min_price as current_price'
                    )
                    ->selectRaw(
                        'COUNT(market_price_histories.id) as activity_count'
                    )
                    ->groupBy([
                        'market_items.id',
                        'market_items.market_hash_name',
                        'market_items.weapon_name',
                        'market_items.rarity',
                        'market_items.image_url',
                        'market_items.currency',
                        'market_items.min_price',
                    ])
                    ->orderByDesc('activity_count')
                    ->limit(8)
                    ->get();
            }
        );

        /*
         * Undervalued skins:
         * Current price at least 10% below the seven-day historical median.
         */
        $undervalued = Cache::remember(
            "market-intelligence:" . $game . ":v8:undervalued",
            now()->addMinutes(5),
            function () use ($sevenDaysAgo, $excludeSuspicious, $game) {
                $rankedPrices = MarketPriceHistory::query()
                    ->where('provider', 'Skinport')
                    ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                    ->where('recorded_at', '>=', $sevenDaysAgo)
                    ->where('price', '>', 0);

                $excludeSuspicious(
                    $rankedPrices,
                    'market_price_histories'
                );

                $rankedPrices
                    ->select([
                        'market_item_id',
                        'currency',
                        'price',
                    ])
                    ->selectRaw('
                        ROW_NUMBER() OVER (
                            PARTITION BY market_item_id, currency
                            ORDER BY price ASC
                        ) AS price_rank
                    ')
                    ->selectRaw('
                        COUNT(*) OVER (
                            PARTITION BY market_item_id, currency
                        ) AS snapshot_count
                    ');

                $medianPrices = DB::query()
                    ->fromSub($rankedPrices, 'ranked_prices')
                    ->whereRaw('
                        price_rank IN (
                            FLOOR((snapshot_count + 1) / 2),
                            FLOOR((snapshot_count + 2) / 2)
                        )
                    ')
                    ->select([
                        'market_item_id',
                        'currency',
                    ])
                    ->selectRaw('AVG(price) as median_price')
                    ->selectRaw('MAX(snapshot_count) as snapshot_count')
                    ->groupBy([
                        'market_item_id',
                        'currency',
                    ]);

                return MarketItem::query()
                    ->where('market_items.game', $game)
                    ->where('market_items.quantity', '>=', 5)
                    ->whereNotNull('market_items.last_updated')
                    ->where('market_items.last_updated', '>=', now()->subDay())
                    ->joinSub(
                        $medianPrices,
                        'history_stats',
                        function ($join) {
                            $join->on(
                                'history_stats.market_item_id',
                                '=',
                                'market_items.id'
                            )->on(
                                'history_stats.currency',
                                '=',
                                'market_items.currency'
                            );
                        }
                    )
                    ->whereNotNull('market_items.min_price')
                    ->where('market_items.min_price', '>', 0)
                    ->where('history_stats.snapshot_count', '>=', 10)
                    ->whereRaw(
                        'market_items.min_price <= history_stats.median_price * 0.90'
                    )
                    ->whereRaw(
                        'market_items.min_price >= history_stats.median_price * 0.50'
                    )
                    ->select([
                        'market_items.id',
                        'market_items.market_hash_name',
                        'market_items.weapon_name',
                        'market_items.rarity',
                        'market_items.image_url',
                        'market_items.currency',
                    ])
                    ->selectRaw(
                        'market_items.min_price as current_price'
                    )
                    ->selectRaw(
                        'history_stats.median_price as median_price'
                    )
                    ->selectRaw('
                        ROUND(
                            (
                                (history_stats.median_price - market_items.min_price)
                                / history_stats.median_price
                            ) * 100,
                            2
                        ) AS discount_percent
                    ')
                    ->orderByDesc('discount_percent')
                    ->limit(8)
                    ->get();
            }
        );

        /*
         * Market overview.
         */
        $overview = Cache::remember(
            "market-intelligence:" . $game . ":v6:overview",
            now()->addMinutes(5),
            function () use ($todayStart, $game) {
                return [
                    'total_skins' => MarketItem::where('game', $game)->count(),

                    'priced_skins' => MarketItem::query()
                        ->where('game', $game)
                        ->whereNotNull('min_price')
                        ->where('min_price', '>', 0)
                        ->count(),

                    'price_updates_today' => MarketPriceHistory::query()
                        ->where('provider', 'Skinport')
                        ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                        ->where('recorded_at', '>=', $todayStart)
                        ->count(),

                    'skins_tracked_today' => MarketPriceHistory::query()
                        ->where('provider', 'Skinport')
                        ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                        ->where('recorded_at', '>=', $todayStart)
                        ->distinct('market_item_id')
                        ->count('market_item_id'),
                ];
            }
        );

        return Inertia::render('Market/Intelligence', [
            'game' => $game,
            'overview' => $overview,
            'gainers' => $gainers,
            'losers' => $losers,
            'trending' => $trending,
            'undervalued' => $undervalued,
        ]);
    }
}
