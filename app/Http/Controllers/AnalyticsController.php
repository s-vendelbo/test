<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use App\Services\CurrencyConverter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Throwable;

class AnalyticsController extends Controller
{
    public function index(
        Request $request,
        CurrencyConverter $currencyConverter
    ) {
        $requestedGame = $request->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true) ? $requestedGame : 'cs2';

        $period = (int) $request->query('period', 7);

        if (!in_array($period, [1, 7, 30], true)) {
            $period = 7;
        }

        $now = now();
        $today = $now->toDateString();
        $cutoff = $now->copy()->subDays($period);

        // Keep exchange rates in memory during this request as well
        // as using the persistent cache inside CurrencyConverter.
        $rateCache = [];

        // Global catalogue overview.
        $totalItems = MarketItem::where('game', $game)->count();

        $pricedItems = MarketItem::query()->where('game', $game)
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->count();

        // A price is fresh only when the market source updated it in the last 24 hours.
        $freshPricedItems = MarketItem::query()->where('game', $game)
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->whereNotNull('last_updated')
            ->where('last_updated', '>=', $now->copy()->subDay())
            ->count();

        $stalePricedItems = max(0, $pricedItems - $freshPricedItems);
        $freshPriceCoverage = $pricedItems > 0
            ? round(($freshPricedItems / $pricedItems) * 100, 1)
            : 0;

        // Calculate a weighted average after converting each
        // currency group's average into DKK.
        $priceGroups = MarketItem::query()->where('game', $game)
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->selectRaw('
                currency,
                COUNT(*) as item_count,
                AVG(min_price) as average_price
            ')
            ->groupBy('currency')
            ->get();

        $averagePriceTotal = 0;
        $convertedPricedItems = 0;

        foreach ($priceGroups as $group) {
            $currency = strtoupper(trim((string) ($group->currency ?: 'DKK')));
            $count = (int) $group->item_count;

            $rate = $this->getRate(
                $currency,
                $today,
                $currencyConverter,
                $rateCache
            );

            if ($rate === null) {
                continue;
            }

            $averagePriceTotal +=
                (float) $group->average_price * $count * $rate;

            $convertedPricedItems += $count;
        }

        $unconvertedPricedItems = max(
            0,
            $pricedItems - $convertedPricedItems
        );

        $averagePrice = $convertedPricedItems > 0
            ? $averagePriceTotal / $convertedPricedItems
            : null;

        $totalSupply = MarketItem::query()->where('game', $game)
            ->whereNotNull('quantity')
            ->sum('quantity');

        $latestUpdate = MarketItem::query()->where('game', $game)
            ->max('last_updated');

        // Historical market trend.
        // Group by both date and currency first, then convert each
        // daily currency average using that day's exchange rate.
        $historyGroups = MarketPriceHistory::query()
        ->where('provider', 'Skinport')
            ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
            ->where('recorded_at', '>=', $now->copy()->subDays(30)->startOfDay())
            ->whereNotNull('recorded_at')
            ->where('price', '>', 0)
            ->selectRaw('
                DATE(recorded_at) as date,
                currency,
                AVG(price) as average_price,
                SUM(COALESCE(quantity, 0)) as listed_quantity,
                COUNT(*) as tracked_items
            ')
            ->groupByRaw('DATE(recorded_at), currency')
            ->orderBy('date')
            ->get();

        $dailyHistory = [];

        foreach ($historyGroups as $group) {
            $date = (string) $group->date;
            $currency = strtoupper(trim((string) ($group->currency ?: 'DKK')));

            if (!isset($dailyHistory[$date])) {
                $dailyHistory[$date] = [
                    'date' => $date,
                    'weighted_price_total' => 0,
                    'converted_items' => 0,
                    'listed_quantity' => 0,
                    'tracked_items' => 0,
                ];
            }

            $count = (int) $group->tracked_items;

            $dailyHistory[$date]['listed_quantity'] +=
                (int) $group->listed_quantity;

            $dailyHistory[$date]['tracked_items'] += $count;

            $rate = $this->getRate(
                $currency,
                $date,
                $currencyConverter,
                $rateCache
            );

            if ($rate === null) {
                continue;
            }

            $dailyHistory[$date]['weighted_price_total'] +=
                (float) $group->average_price * $count * $rate;

            $dailyHistory[$date]['converted_items'] += $count;
        }

        $history = collect($dailyHistory)
            ->map(function ($day) {
                $convertedItems = $day['converted_items'];

                return [
                    'date' => $day['date'],
                    'average_price' => $convertedItems > 0
                        ? round(
                            $day['weighted_price_total'] / $convertedItems,
                            2
                        )
                        : null,
                    'listed_quantity' => $day['listed_quantity'],
                    'tracked_items' => $day['tracked_items'],
                    'converted_items' => $convertedItems,
                ];
            })
            ->values();


        // Find the latest Skinport historical timestamp per item and currency.
        $latestTimestamps = DB::table('market_price_histories')
            ->where('provider', 'Skinport')
            ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
            ->whereNotNull('recorded_at')
            ->where('recorded_at', '<=', $cutoff)
            // Avoid comparing today's quote with an old or unrelated snapshot.
            ->where('recorded_at', '>=', $cutoff->copy()->subHours(36))
            ->select('market_item_id', 'currency')
            ->selectRaw('MAX(recorded_at) AS latest_recorded_at')
            ->groupBy('market_item_id', 'currency');

        // Resolve any timestamp ties using the highest history ID.
        $latestIds = DB::table('market_price_histories as mph')
            ->joinSub($latestTimestamps, 'latest_timestamps', function ($join) {
                $join->on('latest_timestamps.market_item_id', '=', 'mph.market_item_id')
                    ->on('latest_timestamps.currency', '=', 'mph.currency')
                    ->on('latest_timestamps.latest_recorded_at', '=', 'mph.recorded_at');
            })
            ->where('mph.provider', 'Skinport')
            ->selectRaw('MAX(mph.id) AS latest_id')
            ->groupBy('mph.market_item_id', 'mph.currency');

        // Retrieve the selected historical prices.
        $previousPrices = DB::table('market_price_histories as mph')
            ->joinSub($latestIds, 'latest_ids', function ($join) {
                $join->on('latest_ids.latest_id', '=', 'mph.id');
            })
            ->select([
                'mph.market_item_id',
                'mph.currency',
                'mph.price AS previous_price',
                'mph.recorded_at AS previous_recorded_at',
            ]);
        // Join the latest historical price to each catalogue item.
        $movementBaseQuery = MarketItem::query()->where('game', $game)
            ->leftJoinSub($previousPrices, 'previous_prices', function ($join) {
                $join->on('previous_prices.market_item_id', '=', 'market_items.id')
                    ->on('previous_prices.currency', '=', 'market_items.currency');
            })
            ->whereNotNull('market_items.min_price')
            ->where('market_items.min_price', '>', 0)
            ->whereNotNull('market_items.last_updated')
            ->where('market_items.last_updated', '>=', $now->copy()->subDay())
            ->where('market_items.quantity', '>=', 3)
            ->select([
                'market_items.id',
                'market_items.market_hash_name',
                'market_items.image_url',
                'market_items.exterior',
                'market_items.min_price',
                'market_items.currency',
                'market_items.quantity',
                'market_items.last_updated',
                'previous_prices.previous_price',
                'previous_prices.previous_recorded_at',
            ]);


        $movementQuery = DB::query()
            ->fromSub($movementBaseQuery, 'items')
            ->select('items.*')
            ->selectRaw('
                CASE
                    WHEN previous_price > 0
                    THEN (
                        (min_price - previous_price) / previous_price
                    ) * 100
                    ELSE NULL
                END as change_percent
            ');

        $gainers = DB::query()
    ->fromSub(clone $movementQuery, 'movements')
    ->whereNotNull('previous_price')
    ->where('previous_price', '>=', 10)
    ->where('min_price', '>=', 10)
    ->whereColumn('min_price', '>', 'previous_price')
    ->where('change_percent', '<=', 100)
            ->orderByDesc('change_percent')
            ->limit(10)
            ->get()
            ->map(fn ($item) => $this->formatMovement(
                $item,
                $currencyConverter,
                $today,
                $rateCache
            ))
            ->values();

        $losers = DB::query()
    ->fromSub(clone $movementQuery, 'movements')
    ->whereNotNull('previous_price')
    ->where('previous_price', '>=', 10)
    ->where('min_price', '>=', 10)
    ->whereColumn('min_price', '<', 'previous_price')
    ->where('change_percent', '>=', -50)
            ->orderBy('change_percent')
            ->limit(10)
            ->get()
            ->map(fn ($item) => $this->formatMovement(
                $item,
                $currencyConverter,
                $today,
                $rateCache
            ))
            ->values();

        // Highest available listing supply.
        $mostAvailable = MarketItem::query()->where('game', $game)
            ->whereNotNull('quantity')
            ->where('quantity', '>', 0)
            ->orderByDesc('quantity')
            ->limit(10)
            ->get([
                'id',
                'market_hash_name',
                'image_url',
                'exterior',
                'min_price',
                'currency',
                'quantity',
            ])
            ->map(function ($item) use (
                $currencyConverter,
                $today,
                &$rateCache
            ) {
                $currency = strtoupper(
                    trim((string) ($item->currency ?: 'DKK'))
                );

                $rate = $this->getRate(
                    $currency,
                    $today,
                    $currencyConverter,
                    $rateCache
                );

                return [
                    'id' => $item->id,
                    'name' => $item->market_hash_name,
                    'image_url' => $item->image_url,
                    'exterior' => $item->exterior,
                    'price' => $item->min_price !== null
                        ? (float) $item->min_price
                        : null,
                    'price_dkk' => $item->min_price !== null && $rate !== null
                        ? round((float) $item->min_price * $rate, 2)
                        : null,
                    'currency' => $currency,
                    'quantity' => (int) $item->quantity,
                ];
            })
            ->values();

        return Inertia::render('Analytics', [
            'period' => $period,
            'game' => $game,

            'overview' => [
                'total_items' => $totalItems,
                'priced_items' => $pricedItems,
                'fresh_priced_items' => $freshPricedItems,
                'stale_priced_items' => $stalePricedItems,
                'fresh_price_coverage_percent' => $freshPriceCoverage,
                'converted_priced_items' => $convertedPricedItems,
                'unconverted_priced_items' => $unconvertedPricedItems,
                'average_price' => $averagePrice !== null
                    ? round($averagePrice, 2)
                    : null,
                'total_supply' => (int) $totalSupply,
                'latest_update' => $latestUpdate,
            ],

            'history' => $history,
            'gainers' => $gainers,
            'losers' => $losers,
            'most_available' => $mostAvailable,
        ]);
    }

private function formatMovement(
    $item,
    CurrencyConverter $currencyConverter,
    string $date,
    array &$rateCache
): array {
    $currency = strtoupper(
        trim((string) ($item->currency ?: 'DKK'))
    );

    $currentDate = !empty($item->last_updated)
        ? substr((string) $item->last_updated, 0, 10)
        : $date;

    $previousDate = !empty($item->previous_recorded_at)
        ? substr((string) $item->previous_recorded_at, 0, 10)
        : $date;

    $currentRate = $this->getRate(
        $currency,
        $currentDate,
        $currencyConverter,
        $rateCache
    );

    $previousRate = $this->getRate(
        $currency,
        $previousDate,
        $currencyConverter,
        $rateCache
    );

    $currentPrice = (float) $item->min_price;
    $previousPrice = (float) $item->previous_price;

    return [
        'id' => $item->id,
        'name' => $item->market_hash_name,
        'image_url' => $item->image_url,
        'exterior' => $item->exterior,

        'current_price' => $currentPrice,
        'previous_price' => $previousPrice,
        'currency' => $currency,

        'current_price_dkk' => $currentRate !== null
            ? round($currentPrice * $currentRate, 2)
            : null,

        'previous_price_dkk' => $previousRate !== null
            ? round($previousPrice * $previousRate, 2)
            : null,

        'change_percent' => round(
            (float) $item->change_percent,
            2
        ),

        'quantity' => $item->quantity,
    ];
}

    private function getRate(
        string $currency,
        string $date,
        CurrencyConverter $currencyConverter,
        array &$rateCache
    ): ?float {
        $currency = strtoupper(trim($currency));
        $key = $currency . ':' . $date;

        if (array_key_exists($key, $rateCache)) {
            return $rateCache[$key];
        }

        try {
            $exchange = $currencyConverter->rateToDkk(
                $currency,
                $date
            );

            $rateCache[$key] = (float) $exchange['rate'];

            return $rateCache[$key];
        } catch (Throwable $exception) {
            Log::warning('Market analytics currency conversion unavailable', [
                'currency' => $currency,
                'date' => $date,
                'message' => $exception->getMessage(),
            ]);

            $rateCache[$key] = null;

            return null;
        }
    }
}