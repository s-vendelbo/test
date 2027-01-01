<?php

namespace App\Http\Controllers;

use App\Models\Collection;
use App\Models\MarketItem;
use App\Models\MarketPrediction;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardMarketController extends Controller
{
    public function index()
    {
        $game = request()->route('game');

        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

        $marketOverview = Cache::remember(
            "dashboard:market-overview:" . $game . ":v5",
            now()->addMinutes(5),
            function () use ($game) {
                $items = MarketItem::query()
                    ->where('game', $game)
                    ->whereNotNull('min_price')
                    ->where('min_price', '>', 0)
                    ->where('currency', 'DKK')
                    ->whereNotNull('last_updated')
                    ->where('last_updated', '>=', now()->subDay());

                $mostListed = (clone $items)
                    ->whereNotNull('quantity')
                    ->where('quantity', '>=', 5)
                    ->orderByDesc('quantity')
                    ->limit(10)
                    ->get([
                        'id',
                        'market_hash_name',
                        'market_name',
                        'image_url',
                        'min_price',
                        'currency',
                        'quantity',
                    ]);

                $movements = $this->getMovements($game);

                $predictions = MarketPrediction::query()
                    ->with('marketItem:id,market_hash_name,market_name,image_url,min_price,currency,quantity')
                    ->where('provider', 'Skinport')
                    ->where('status', 'pending')
                    ->where('target_at', '>', now())
                    ->where('expected_net_profit', '>', 0)
                    ->whereHas('marketItem', function ($query) use ($game) {
                        $query->where('game', $game)
                            ->where('quantity', '>=', 5)
                            ->whereNotNull('last_updated')
                            ->where('last_updated', '>=', now()->subDay())
                            ->where('currency', 'DKK')
                            ->whereNotNull('min_price')
                            ->where('min_price', '>', 0);
                    })
                    ->orderByDesc('opportunity_score')
                    ->orderByDesc('confidence_score')
                    ->limit(10)
                    ->get()
                    ->map(function ($prediction) {
                        $item = $prediction->marketItem;

                        if (!$item) {
                            return null;
                        }

                        return [
                            'id' => $item->id,
                            'market_hash_name' => $item->market_hash_name,
                            'market_name' => $item->market_name,
                            'image_url' => $item->image_url,
                            'current_price' => (float) $item->min_price,
                            'predicted_price' => (float) $prediction->expected_sell_price,
                            'net_profit' => $prediction->expected_net_profit !== null
                                ? (float) $prediction->expected_net_profit
                                : null,
                            'expected_roi' => $prediction->expected_roi !== null
                                ? (float) $prediction->expected_roi
                                : null,
                            'confidence_score' => $prediction->confidence_score,
                            'horizon_days' => $prediction->horizon_days,
                            'target_at' => $prediction->target_at?->toIso8601String(),
                        ];
                    })
                    ->filter()
                    ->values();

                $collections = Collection::query()
                    ->whereHas('marketItems', function ($query) use ($game) {
                        $query->where('game', $game);
                    })
                    ->withCount([
                        'marketItems as items_count' => function ($query) use ($game) {
                            $query->where('game', $game);
                        },
                    ])
                    ->orderBy('name')
                    ->get();

                return [
                    'mostListed' => $mostListed,
                    'gainers' => $movements['gainers'],
                    'losers' => $movements['losers'],
                    'aiMarket' => $predictions,
                    'collections' => $collections,
                ];
            }
        );

        return Inertia::render('Dashboard', [
            'marketOverview' => $marketOverview,
        ]);
    }

    private function getMovements(string $game): array
    {
        $cutoffStart = now()->subHours(28);
        $cutoffEnd = now()->subHours(20);

        $latestHistory = DB::table('market_price_histories as history')
            ->select([
                'history.market_item_id',
                'history.price',
                'history.recorded_at',
            ])
            ->joinSub(
                DB::table('market_price_histories')
                    ->selectRaw('market_item_id, MAX(recorded_at) as latest_recorded_at')
                    ->where('provider', 'Skinport')
                    ->whereIn('market_item_id', DB::table('market_items')->select('id')->where('game', $game))
                    ->where('currency', 'DKK')
                    ->whereBetween('recorded_at', [$cutoffStart, $cutoffEnd])
                    ->groupBy('market_item_id'),
                'latest',
                function ($join) {
                    $join->on('history.market_item_id', '=', 'latest.market_item_id')
                        ->on('history.recorded_at', '=', 'latest.latest_recorded_at');
                }
            )
            ->where('history.provider', 'Skinport')
            ->where('history.currency', 'DKK');

        $rows = DB::table('market_items as items')
            ->joinSub($latestHistory, 'history', function ($join) {
                $join->on('history.market_item_id', '=', 'items.id');
            })
            ->where('items.game', $game)
            ->where('items.currency', 'DKK')
            ->where('items.source', 'Skinport')
            ->where('items.quantity', '>=', 5)
            ->whereNotNull('items.last_updated')
            ->where('items.last_updated', '>=', now()->subDay())
            ->whereNotNull('items.min_price')
            ->where('items.min_price', '>', 0)
            ->where('history.price', '>', 0)
            ->select([
                'items.id',
                'items.market_hash_name',
                'items.market_name',
                'items.image_url',
                'items.min_price',
                'items.currency',
                'items.quantity',
                'history.price as previous_price',
            ])
            ->get()
            ->map(function ($item) {
                $previous = (float) $item->previous_price;
                $current = (float) $item->min_price;

                $item->change_percent = round(
                    (($current - $previous) / $previous) * 100,
                    2
                );

                return $item;
            });

        return [
            'gainers' => $rows
                ->filter(fn ($item) => $item->change_percent > 0)
                ->sortByDesc('change_percent')
                ->take(10)
                ->values(),

            'losers' => $rows
                ->filter(fn ($item) => $item->change_percent < 0)
                ->sortBy('change_percent')
                ->take(10)
                ->values(),
        ];
    }
}
