<?php

namespace App\Http\Controllers;

use App\Models\SteamCommunityMarketItem;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SteamCommunityDashboardController extends Controller
{
    public function index(Request $request)
    {
        $items = $request->user()
            ->steamInventoryItems()
            ->where('app_id', '753')
            ->where('context_id', '6')
            // Keep the dashboard query limited to fields used by its summaries
            // and ten-item highlight list.
            ->select([
                'id',
                'asset_id',
                'name',
                'market_hash_name',
                'icon_url',
                'quantity',
                'market_price_dkk',
                'market_price_updated_at',
                'market_hash_name',
                'type',
                'tags',
            ])
            ->get();

        $trustedMarketNames = SteamCommunityMarketItem::query()
            ->where('app_id', '753')
            ->whereIn('market_hash_name', $items->pluck('market_hash_name')->filter()->unique())
            ->where('sell_listings', '>=', 5)
            ->where('last_synced_at', '>=', now()->subDay())
            ->pluck('market_hash_name')
            ->flip();

        $hasTrustedPrice = fn ($item) =>
            $item->market_price_dkk !== null
            && $item->market_price_updated_at !== null
            && $item->market_price_updated_at->greaterThanOrEqualTo(now()->subDay())
            && $trustedMarketNames->has($item->market_hash_name);

        $pricedItems = $items->filter($hasTrustedPrice);

        $collectionValue = $items->sum(
            fn ($item) => ($hasTrustedPrice($item) ? (float) $item->market_price_dkk : 0)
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
                    fn ($item) => ($hasTrustedPrice($item) ? (float) $item->market_price_dkk : 0)
                        * (int) $item->quantity
                ), 2),
            ])
            ->sortByDesc('value_dkk')
            ->values();

        $gameBreakdown = $items
            ->map(function ($item) use ($hasTrustedPrice) {
                $gameTag = collect($item->tags ?? [])->first(
                    fn ($tag) => ($tag['category'] ?? null) === 'Game'
                );

                return [
                    'game' => $gameTag['localized_tag_name'] ?? 'Steam',
                    'quantity' => (int) $item->quantity,
                    'value_dkk' => ($hasTrustedPrice($item) ? (float) $item->market_price_dkk : 0)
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

        return Inertia::render('Dashboard', [
            'game' => 'steam',
            'marketOverview' => [
                'mostListed' => $topItems->map(fn ($item) => [
                    'id' => (string) $item->asset_id,
                    'market_name' => $item->name,
                    'market_hash_name' => $item->market_hash_name,
                    'image_url' => $item->icon_url
    ? (str_starts_with($item->icon_url, 'http')
        ? $item->icon_url
        : 'https://community.cloudflare.steamstatic.com/economy/image/' . $item->icon_url)
    : null,
                    'min_price' => (float) $item->market_price_dkk,
                    'quantity' => (int) $item->quantity,
                    'change_percent' => 0,
                ])->values(),
                'gainers' => [],
                'losers' => [],
                'aiMarket' => [],
                'collections' => [],
            ],
            'stats' => [
                'collection_value_dkk' => round($collectionValue, 2),
                'unique_items' => $items->count(),
                'total_quantity' => $items->sum(
                    fn ($item) => (int) $item->quantity
                ),
                'priced_items' => $pricedItems->count(),
                'unpriced_items' => $items->count() - $pricedItems->count(),
            ],
            'categoryBreakdown' => $categoryBreakdown,
            'gameBreakdown' => $gameBreakdown,
            'steamAccount' => [
                'connected' => (bool) $request->user()->steam_id,
                'name' => $request->user()->steam_name,
                'avatar' => $request->user()->steam_avatar,
            ],
        ]);
    }
}