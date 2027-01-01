<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use App\Models\WatchlistItem;
use App\Models\MarketPrediction;
use App\Services\CurrencyConverter;
use App\Services\MarketOpportunityScoringService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Throwable;

class GlobalMarketController extends Controller
{
    public function index(
        Request $request,
        CurrencyConverter $converter,
        MarketOpportunityScoringService $scoringService
    ) {
        $game = $request->route('game');

        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

        $oneDayAgo = now()->subDay();
        $sevenDaysAgo = now()->subDays(7);
        $threeDaysAgo = now()->subDays(3);
        $marketStage = microtime(true);

        /*
         * Currency rates.
         */
        $rates = $this->getCurrencyRates($converter, $game);

        Log::info('Market timing: currency rates', [
            'ms' => round((microtime(true) - $marketStage) * 1000, 1),
        ]);
        $marketStage = microtime(true);

        /*
         * Historical prices.
         */
        $price24h = MarketPriceHistory::query()
            ->where('provider', 'Skinport')
            ->select('price')
            ->whereColumn('market_item_id', 'market_items.id')
            ->whereColumn('currency', 'market_items.currency')
                                ->where('recorded_at', '<=', $oneDayAgo)
                    ->where('recorded_at', '>=', $oneDayAgo->copy()->subHours(12))
            ->orderByDesc('recorded_at')
            ->orderByDesc('id')
            ->limit(1);

        $price7d = MarketPriceHistory::query()
            ->where('provider', 'Skinport')
            ->select('price')
            ->whereColumn('market_item_id', 'market_items.id')
            ->whereColumn('currency', 'market_items.currency')
            ->where('recorded_at', '<=', $sevenDaysAgo)
            ->orderByDesc('recorded_at')
            ->orderByDesc('id')
            ->limit(1);

        /*
         * Main market catalogue.
         */
        $query = MarketItem::query()
            ->where('game', $game)
            ->where('quantity', '>=', 5)
            ->whereNotNull('last_updated')
            ->where('last_updated', '>=', now()->subDay())
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0);

        if ($request->filled('search')) {
            $query->where(
                'market_hash_name',
                'like',
                '%' . $request->input('search') . '%'
            );
        }

        if ($request->filled('weapon')) {
            $query->where('weapon_name', $request->input('weapon'));
        }

        if ($request->filled('exterior')) {
            $query->where('exterior', $request->input('exterior'));
        }

        if ($request->filled('rarity')) {
            $query->where('rarity', $request->input('rarity'));
        }

        $sort = $request->input('sort', 'name');

        if (in_array($sort, ['price_low', 'price_high'], true)) {
            $direction = $sort === 'price_low' ? 'ASC' : 'DESC';
            $this->applyDkkPriceSorting($query, $rates, $direction);
        } elseif ($sort === 'newest') {
            $query->orderByDesc('last_updated');
        } else {
            $query->orderBy('market_hash_name');
        }

        $items = $query
            ->select([
                'id',
                'market_hash_name',
                'weapon_name',
                'skin_name',
                'exterior',
                'rarity',
                'image_url',
            ])
            ->selectRaw('min_price as current_price')
            ->selectRaw('currency as current_price_currency')
            ->addSelect([
                'quantity',
                'source',
                'last_updated',
                'price_24h_ago' => $price24h,
                'price_7d_ago' => $price7d,
            ])
            ->paginate(40)
            ->withQueryString();

        $items->getCollection()->transform(function ($item) use ($rates) {
            $currency = strtoupper($item->current_price_currency ?? '');

            $item->current_price_dkk = isset($rates[$currency])
                ? round((float) $item->current_price * $rates[$currency], 2)
                : null;

            return $item;
        });

        Log::info('Market timing: catalogue query', [
            'ms' => round((microtime(true) - $marketStage) * 1000, 1),
        ]);
        $marketStage = microtime(true);

        /*
         * 24-hour market movements.
         */
        $marketMovements = Cache::remember(
            "market:movements:24h:" . $game . ":v4",
            now()->addMinutes(5),
            function () use ($oneDayAgo, $rates, $game) {
                $rankedHistory = DB::table('market_price_histories')
                    ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                    ->where('provider', 'Skinport')
                    ->where('recorded_at', '<=', $oneDayAgo)

->where('recorded_at', '>=', $oneDayAgo->copy()->subHours(12))
                    ->select([
                        'market_item_id',
                        'currency',
                        'price',
                        'recorded_at',
                        'id',
                    ])
                    ->selectRaw('
                        ROW_NUMBER() OVER (
                            PARTITION BY market_item_id, currency
                            ORDER BY recorded_at DESC, id DESC
                        ) AS row_num
                    ');

                $latestHistory = DB::query()
                    ->fromSub($rankedHistory, 'ranked_history')
                    ->where('row_num', 1);

                $movementBase = MarketItem::query()
                    ->joinSub($latestHistory, 'movement_history', function ($join) {
                        $join->on(
                            'movement_history.market_item_id',
                            '=',
                            'market_items.id'
                        )->on(
                            'movement_history.currency',
                            '=',
                            'market_items.currency'
                        );
                    })
                    ->where('market_items.game', $game)
                    ->where('market_items.quantity', '>=', 5)
                    ->whereNotNull('market_items.last_updated')
                    ->where('market_items.last_updated', '>=', now()->subDay())
                    ->whereNotNull('market_items.min_price')
                    ->where('market_items.min_price', '>', 0)
                    ->where('movement_history.price', '>', 0)
                    ->select([
                        'market_items.id',
                        'market_items.market_hash_name',
                        'market_items.image_url',
                        'market_items.currency',
                        'movement_history.price as price_24h_ago',
                    ])
                    ->selectRaw('market_items.min_price as current_price');

                $movementQuery = DB::query()
                    ->fromSub($movementBase, 'movement_items')
                    ->select([
                        'id',
                        'market_hash_name',
                        'image_url',
                        'currency',
                        'current_price',
                        'price_24h_ago',
                    ])
                    ->selectRaw('
                        ROUND(
                            ((current_price - price_24h_ago) / price_24h_ago) * 100,
                            2
                        ) as change_percent
                    ');

                $gainers = (clone $movementQuery)
                    ->whereColumn('current_price', '>', 'price_24h_ago')
                    ->orderByDesc('change_percent')
                    ->limit(5)
                    ->get();

                $losers = (clone $movementQuery)
                    ->whereColumn('current_price', '<', 'price_24h_ago')
                    ->orderBy('change_percent')
                    ->limit(5)
                    ->get();

                return [
                    'gainers' => $this->attachDkkPrices($gainers, $rates),
                    'losers' => $this->attachDkkPrices($losers, $rates),
                ];
            }
        );

        $gainers = $marketMovements['gainers'];
        $losers = $marketMovements['losers'];

        Log::info('Market timing: movements', [
            'ms' => round((microtime(true) - $marketStage) * 1000, 1),
        ]);
        $marketStage = microtime(true);

        /*
         * Seven-day opportunity statistics.
         */
        $opportunities = Cache::remember(
            "market:opportunities:" . $game . ":v5",
            now()->addMinutes(5),
            function () use (
                $sevenDaysAgo,
                $threeDaysAgo,
                $rates,
                $scoringService,
                $game
            ) {
                $historyStats = MarketPriceHistory::query()
                    ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                    ->where('provider', 'Skinport')
                    ->where('recorded_at', '>=', $sevenDaysAgo)
                    ->where('price', '>', 0)
                    ->select([
                        'market_item_id',
                        'currency',
                    ])
                    ->selectRaw('AVG(price) as average_price_7d')
                    ->selectRaw('COUNT(*) as snapshots_7d')
                    ->selectRaw(
                        'AVG(CASE WHEN recorded_at >= ? THEN price END) as recent_average',
                        [$threeDaysAgo]
                    )
                    ->selectRaw(
                        'AVG(CASE WHEN recorded_at < ? THEN price END) as previous_average',
                        [$threeDaysAgo]
                    )
                    ->selectRaw(
                        'COUNT(CASE WHEN recorded_at >= ? THEN 1 END) as recent_snapshots',
                        [$threeDaysAgo]
                    )
                    ->selectRaw(
                        'COUNT(CASE WHEN recorded_at < ? THEN 1 END) as previous_snapshots',
                        [$threeDaysAgo]
                    )
                    ->selectRaw('AVG(quantity) as average_quantity_7d')
                    ->groupBy('market_item_id', 'currency');

                $opportunityItems = MarketItem::query()
                    ->joinSub($historyStats, 'history_stats', function ($join) {
                        $join->on(
                            'history_stats.market_item_id',
                            '=',
                            'market_items.id'
                        )->on(
                            'history_stats.currency',
                            '=',
                            'market_items.currency'
                        );
                    })
                    ->where('market_items.game', $game)
                    ->whereNotNull('market_items.min_price')
                    ->where('market_items.min_price', '>', 0)
                    ->where('history_stats.snapshots_7d', '>=', 2)
                    ->whereRaw(
                        'history_stats.average_price_7d > 0
                        AND market_items.min_price <= history_stats.average_price_7d * 0.90'
                    )
                    ->select([
                        'market_items.id',
                        'market_items.market_hash_name',
                        'market_items.weapon_name',
                        'market_items.rarity',
                        'market_items.image_url',
                        'market_items.quantity',
                        'market_items.currency',
                    ])
                    ->selectRaw('market_items.min_price as current_price')
                    ->selectRaw('history_stats.average_price_7d')
                    ->selectRaw('history_stats.average_quantity_7d')
                    ->selectRaw('history_stats.recent_average')
                    ->selectRaw('history_stats.previous_average')
                    ->selectRaw('history_stats.snapshots_7d')
                    ->selectRaw('history_stats.recent_snapshots')
                    ->selectRaw('history_stats.previous_snapshots')
                    ->selectRaw('
                        ROUND(
                            (
                                (history_stats.average_price_7d - market_items.min_price)
                                / history_stats.average_price_7d
                            ) * 100,
                            2
                        ) as discount_percent
                    ')
                    ->get();

                return $opportunityItems
                    ->map(function ($item) use ($rates, $scoringService) {
                        $currency = strtoupper($item->currency ?? '');
                        $rate = $rates[$currency] ?? null;

                        $item->current_price_dkk = $rate !== null
                            ? round((float) $item->current_price * $rate, 2)
                            : null;

                        $item->average_price_7d_dkk = $rate !== null
                            ? round((float) $item->average_price_7d * $rate, 2)
                            : null;

                        return $scoringService->score($item);
                    })
                    ->sortByDesc('adjusted_opportunity_score')
                    ->values();
            }
        );

        Log::info('Market timing: opportunities', [
            'ms' => round((microtime(true) - $marketStage) * 1000, 1),
        ]);
        $marketStage = microtime(true);

        /*
         * Filter options and catalogue statistics.
         */
        $catalogueMetadata = Cache::remember(
            "market:catalogue-metadata:" . $game . ":v3",
            now()->addMinutes(5),
            function () use ($game) {
                $weapons = MarketItem::query()
                    ->where('game', $game)
                    ->whereNotNull('weapon_name')
                    ->distinct()
                    ->orderBy('weapon_name')
                    ->pluck('weapon_name');

                $exteriors = MarketItem::query()
                    ->where('game', $game)
                    ->whereNotNull('exterior')
                    ->distinct()
                    ->orderBy('exterior')
                    ->pluck('exterior');

                $rarities = MarketItem::query()
                    ->where('game', $game)
                    ->whereNotNull('rarity')
                    ->distinct()
                    ->orderBy('rarity')
                    ->pluck('rarity');

$totalItems = MarketItem::where('game', $game)->count();

                $pricedItems = MarketItem::query()
                    ->where('game', $game)
                    ->whereNotNull('min_price')
                    ->where('min_price', '>', 0)
                    ->count();

                $todayStart = now()->startOfDay();
                $tomorrowStart = $todayStart->copy()->addDay();

                $historyItems = MarketPriceHistory::query()
                    ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                    ->where('provider', 'Skinport')
                    ->where('recorded_at', '>=', $todayStart)
                    ->where('recorded_at', '<', $tomorrowStart)
                    ->distinct()
                    ->count('market_item_id');

                return [
                    'weapons' => $weapons,
                    'exteriors' => $exteriors,
                    'rarities' => $rarities,
                    'totalItems' => $totalItems,
                    'pricedItems' => $pricedItems,
                    'historyItems' => $historyItems,
                ];
            }
        );

        $weapons = $catalogueMetadata['weapons'];
        $exteriors = $catalogueMetadata['exteriors'];
        $rarities = $catalogueMetadata['rarities'];
        $totalItems = $catalogueMetadata['totalItems'];
        $pricedItems = $catalogueMetadata['pricedItems'];
        $historyItems = $catalogueMetadata['historyItems'];

        Log::info('Market timing: metadata', [
            'ms' => round((microtime(true) - $marketStage) * 1000, 1),
        ]);
        $marketStage = microtime(true);

        /*
         * User watchlist.
         */
        $userId = $request->user()?->id;

        $watchlistItems = $userId
            ? WatchlistItem::query()
                ->where('user_id', $userId)
                ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                ->get([
                    'market_item_id',
                    'target_price',
                ])
            : collect();

        $watchlistIds = $watchlistItems->pluck('market_item_id');

        $watchlistTargets = $watchlistItems
            ->filter(fn ($item) => $item->target_price !== null)
            ->mapWithKeys(fn ($item) => [
                $item->market_item_id => $item->target_price,
            ]);

        Log::info('Market timing: watchlist', [
            'ms' => round((microtime(true) - $marketStage) * 1000, 1),
        ]);

        /*
         * Current market-wide AI/statistical forecasts.
         * Only quant-v2 pending forecasts with an unexpired target date.
         */
        $predictionQuery = MarketPrediction::query()
            ->with(['marketItem:id,game,market_hash_name,market_name,weapon_name,skin_name,exterior,rarity,image_url,min_price,currency,quantity'])
            ->where('provider', 'Skinport')
            ->where('model_version', 'quant-v2')
            ->where('status', 'pending')
            ->where('target_at', '>', now())
            ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
    ->where('buy_price', '>', 0)
    ->whereNotNull('expected_sell_price')
    ->whereRaw('expected_sell_price >= buy_price * ?', [1.05]);

        $shortTermPredictions = (clone $predictionQuery)
            ->where('strategy', 'short_term')
            ->orderByRaw('(expected_sell_price - buy_price) / buy_price DESC')
->orderByDesc('confidence_score')
->orderByDesc('opportunity_score')
            ->limit(100)
            ->get();

        $longTermPredictions = (clone $predictionQuery)
            ->where('strategy', 'long_term')
            ->orderByDesc('opportunity_score')
            ->orderByDesc('confidence_score')
            ->limit(8)
            ->get();
        /*
         * Prediction tracking and accuracy.
         * Only completed quant-v2 forecasts with actual prices count.
         */
        

$evaluatedPredictions = MarketPrediction::query()
    ->whereHas('marketItem', fn ($query) => $query->where('game', $game))
    ->with([
        'marketItem:id,market_hash_name,image_url',
    ])
    ->where('provider', 'Skinport')
    ->where('model_version', 'quant-v2')
    ->where('status', 'evaluated')
    ->whereNotNull('actual_price')
    ->where('expected_sell_price', '>', 0)
    ->get([
        'id',
        'market_item_id',
        'strategy',
        'buy_price',
        'expected_sell_price',
        'actual_price',
        'evaluated_at',
    'currency',
    ]);



        $buildAccuracyStats = function ($predictions) {
            $count = $predictions->count();

            if ($count === 0) {
                return [
                    'evaluated' => 0,
                    'averageError' => null,
                    'directionalAccuracy' => null,
                ];
            }

            $errors = $predictions->map(function ($prediction) {
                return abs(
                    ((float) $prediction->actual_price
                    - (float) $prediction->expected_sell_price)
                    / (float) $prediction->expected_sell_price
                ) * 100;
            });

            $directionCorrect = $predictions->filter(function ($prediction) {
                return (
                    (float) $prediction->expected_sell_price
                    <=> (float) $prediction->buy_price
                ) === (
                    (float) $prediction->actual_price
                    <=> (float) $prediction->buy_price
                );
            })->count();

            return [
                'evaluated' => $count,
                'averageError' => round($errors->avg(), 2),
                'directionalAccuracy' => round(
                    ($directionCorrect / $count) * 100,
                    2
                ),
            ];
        };

        $predictionAccuracy = [
            'overall' => $buildAccuracyStats($evaluatedPredictions),
            'shortTerm' => $buildAccuracyStats(
                $evaluatedPredictions->where('strategy', 'short_term')
            ),
            'longTerm' => $buildAccuracyStats(
                $evaluatedPredictions->where('strategy', 'long_term')
            ),
        ];


        $predictionHistory = $evaluatedPredictions
            ->sortByDesc('evaluated_at')
            ->take(50)
            ->map(function ($prediction) {
                $buyPrice = (float) $prediction->buy_price;
                $expectedPrice = (float) $prediction->expected_sell_price;
                $actualPrice = (float) $prediction->actual_price;

                $expectedChange = $buyPrice > 0
                    ? (($expectedPrice - $buyPrice) / $buyPrice) * 100
                    : null;

                $actualChange = $buyPrice > 0
                    ? (($actualPrice - $buyPrice) / $buyPrice) * 100
                    : null;

                return [
                    'id' => $prediction->id,
                    'name' => $prediction->marketItem?->market_hash_name
                        ?? 'Unknown item',
                    'image' => $prediction->marketItem?->image_url,
                    'strategy' => $prediction->strategy,
'currency' => $prediction->currency,
                    'buyPrice' => $buyPrice,
                    'expectedPrice' => $expectedPrice,
                    'actualPrice' => $actualPrice,
                    'expectedChange' => $expectedChange !== null
                        ? round($expectedChange, 2)
                        : null,
                    'actualChange' => $actualChange !== null
                        ? round($actualChange, 2)
                        : null,
                    'directionCorrect' => $expectedChange !== null
                        && $actualChange !== null
                        && (($expectedChange <=> 0) === ($actualChange <=> 0)),
                    'evaluatedAt' => $prediction->evaluated_at?->toDateString(),
                ];
            })
            ->values();


       


        return Inertia::render('Market/Index', [
            'game' => $game,
            'skins' => $items,
            'filters' => $request->only([
                'search',
                'weapon',
                'exterior',
                'rarity',
                'sort',
            ]),
            'weapons' => $weapons,
            'exteriors' => $exteriors,
            'rarities' => $rarities,
            'gainers' => $gainers,
            'losers' => $losers,
            'opportunities' => $opportunities,
            'watchlistIds' => $watchlistIds,
            'watchlistTargets' => $watchlistTargets,
'shortTermPredictions' => $shortTermPredictions,
            'longTermPredictions' => $longTermPredictions,
'predictionAccuracy' => $predictionAccuracy,
'predictionHistory' => $predictionHistory,
            'catalogueStats' => [
                'total' => $totalItems,
                'priced' => $pricedItems,
                'history' => $historyItems,


            ],
        ]);
    }

    /**
     * Retrieve exchange rates for currencies currently used.
     */
    private function getCurrencyRates(CurrencyConverter $converter, string $game): array
    {
        $rates = ['DKK' => 1.0];

        $currencies = Cache::remember(
            "market:currencies:" . $game . ":v3",
            now()->addMinutes(5),
            fn () => MarketItem::query()
                ->where('game', $game)
                ->whereNotNull('currency')
                ->distinct()
                ->pluck('currency')
                ->map(fn ($currency) => strtoupper($currency))
                ->unique()
                ->values()
        );

        foreach ($currencies as $currency) {
            if (isset($rates[$currency])) {
                continue;
            }

            try {
                $exchange = $converter->rateToDkk($currency);
                $rates[$currency] = (float) $exchange['rate'];
            } catch (Throwable $exception) {
                Log::warning('Market currency conversion unavailable.', [
                    'currency' => $currency,
                    'message' => $exception->getMessage(),
                ]);
            }
        }

        return $rates;
    }

    /**
     * Apply a DKK-normalised price sort in SQL.
     */
    private function applyDkkPriceSorting($query, array $rates, string $direction): void
    {
        $parts = [];
        $bindings = [];

        foreach ($rates as $currency => $rate) {
            $parts[] = 'WHEN ? THEN market_items.min_price * ?';
            $bindings[] = $currency;
            $bindings[] = $rate;
        }

        $expression = '(CASE UPPER(market_items.currency) '
            . implode(' ', $parts)
            . ' ELSE NULL END)';

        $query->orderByRaw(
            "{$expression} IS NULL ASC",
            $bindings
        );

        $query->orderByRaw(
            "{$expression} {$direction}",
            $bindings
        );

        $query->orderBy('market_items.market_hash_name');
    }

    /**
     * Attach a DKK equivalent to movement collections.
     */
    private function attachDkkPrices($items, array $rates)
    {
        return $items->map(function ($item) use ($rates) {
            $currency = strtoupper($item->currency ?? '');

            $item->current_price_dkk = isset($rates[$currency])
                ? round((float) $item->current_price * $rates[$currency], 2)
                : null;

            return $item;
        });
    }
}
