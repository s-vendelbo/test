<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class SteamCommunityAnalyticsController extends Controller
{
    public function index(Request $request)
    {
        $items = $request->user()
            ->steamInventoryItems()
            ->where('app_id', '753')
            ->where('context_id', '6')
            ->get();

        $pricedItems = $items->filter(
            fn ($item) => $item->market_price_dkk !== null
        );

        $totalQuantity = $items->sum(
            fn ($item) => (int) $item->quantity
        );

        $collectionValue = $items->sum(
            fn ($item) => (float) ($item->market_price_dkk ?? 0)
                * (int) $item->quantity
        );

        $pricedValue = $pricedItems->sum(
            fn ($item) => (float) $item->market_price_dkk
                * (int) $item->quantity
        );

        $categoryFor = function ($type) {
            $value = strtolower($type ?? '');

            if (str_contains($value, 'trading card')) return 'Trading Cards';
            if (str_contains($value, 'sticker')) return 'Stickers';
            if (str_contains($value, 'emoticon')) return 'Emoticons';

            if (
                str_contains($value, 'profile') ||
                str_contains($value, 'avatar') ||
                str_contains($value, 'frame')
            ) return 'Profile Items';

            return 'Other';
        };

        $categoryBreakdown = $items
            ->groupBy(fn ($item) => $categoryFor($item->type))
            ->map(fn ($group, $category) => [
                'category' => $category,
                'unique_items' => $group->count(),
                'quantity' => $group->sum(fn ($item) => (int) $item->quantity),
                'value_dkk' => round($group->sum(
                    fn ($item) => (float) ($item->market_price_dkk ?? 0)
                        * (int) $item->quantity
                ), 2),
            ])
            ->sortByDesc('value_dkk')
            ->values();

        $gameBreakdown = $items
            ->map(function ($item) {
                $gameTag = collect($item->tags ?? [])->first(
                    fn ($tag) => ($tag['category'] ?? null) === 'Game'
                );

                return [
                    'game' => $gameTag['localized_tag_name'] ?? 'Steam',
                    'quantity' => (int) $item->quantity,
                    'value_dkk' => (float) ($item->market_price_dkk ?? 0)
                        * (int) $item->quantity,
                ];
            })
            ->groupBy('game')
            ->map(fn ($group, $game) => [
                'game' => $game,
                'unique_items' => $group->count(),
                'quantity' => $group->sum('quantity'),
                'value_dkk' => round($group->sum('value_dkk'), 2),
            ])
            ->sortByDesc('value_dkk')
            ->values();

        $topItems = $pricedItems
            ->sortByDesc(
                fn ($item) => (float) $item->market_price_dkk
                    * (int) $item->quantity
            )
            ->take(10)
            ->values();

        $history = $request->user()
            ->steamCommunityPortfolioSnapshots()
            ->latest('snapshot_at')
            ->take(30)
            ->get()
            ->reverse()
            ->values()
            ->map(fn ($snapshot) => [
                'date' => $snapshot->snapshot_at->format('Y-m-d H:i'),
                'collection_value_dkk' => (float) $snapshot->collection_value_dkk,
                'priced_value_dkk' => (float) $snapshot->priced_value_dkk,
                'pricing_coverage' => (float) $snapshot->pricing_coverage,
            ]);
        $latestSnapshot = $history->last();
        $previousDaySnapshot = $history->filter(
            fn ($snapshot) => \Carbon\Carbon::parse($snapshot['date'])->lte(now()->subDay())
        )->last();
        $previousWeekSnapshot = $history->filter(
            fn ($snapshot) => \Carbon\Carbon::parse($snapshot['date'])->lte(now()->subWeek())
        )->last();

        $performance = [
            'current_value_dkk' => $latestSnapshot['collection_value_dkk'] ?? round($collectionValue, 2),
            'daily_change_dkk' => $previousDaySnapshot
                ? round(($latestSnapshot['collection_value_dkk'] ?? 0) - $previousDaySnapshot['collection_value_dkk'], 2)
                : null,
            'daily_change_percent' => $previousDaySnapshot && $previousDaySnapshot['collection_value_dkk'] > 0
                ? round(((($latestSnapshot['collection_value_dkk'] ?? 0) / $previousDaySnapshot['collection_value_dkk']) - 1) * 100, 2)
                : null,
            'weekly_change_dkk' => $previousWeekSnapshot
                ? round(($latestSnapshot['collection_value_dkk'] ?? 0) - $previousWeekSnapshot['collection_value_dkk'], 2)
                : null,
            'weekly_change_percent' => $previousWeekSnapshot && $previousWeekSnapshot['collection_value_dkk'] > 0
                ? round(((($latestSnapshot['collection_value_dkk'] ?? 0) / $previousWeekSnapshot['collection_value_dkk']) - 1) * 100, 2)
                : null,
        ];
        return Inertia::render('SteamCommunity/Analytics/Index', [
            'stats' => [
                'collection_value_dkk' => round($collectionValue, 2),
                'priced_value_dkk' => round($pricedValue, 2),
                'unique_items' => $items->count(),
                'total_quantity' => $totalQuantity,
                'priced_items' => $pricedItems->count(),
                'unpriced_items' => $items->count() - $pricedItems->count(),
                'pricing_coverage' => $items->count() > 0
                    ? round(($pricedItems->count() / $items->count()) * 100, 1)
                    : 0,
                'average_item_value_dkk' => $pricedItems->count() > 0
                    ? round($pricedValue / $pricedItems->sum(
                        fn ($item) => (int) $item->quantity
                    ), 2)
                    : 0,
            ],
            'categoryBreakdown' => $categoryBreakdown,
            'gameBreakdown' => $gameBreakdown,
            'topItems' => $topItems,
            'history' => $history,
            'performance' => $performance,
            'steamAccount' => [
                'connected' => (bool) $request->user()->steam_id,
                'name' => $request->user()->steam_name,
                'avatar' => $request->user()->steam_avatar,
            ],
        ]);
    }
}