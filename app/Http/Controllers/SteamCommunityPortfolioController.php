<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;

class SteamCommunityPortfolioController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $items = $user->steamInventoryItems()
            ->where('app_id', '753')
            ->where('context_id', '6')
            // These are the only inventory fields used by the portfolio view.
            // Steam descriptions and full tag metadata can be large on inventories
            // with many entries, so keep them out of this page's database result.
            ->select([
                'id',
                'asset_id',
                'name',
                'market_hash_name',
                'icon_url',
                'quantity',
                'market_price_dkk',
                'market_price_updated_at',
                'is_tradable',
                'is_marketable',
                'type',
            ])
            ->orderBy('name')
            ->get();

        $totalQuantity = (int) $items->sum(
            fn ($item) => max(0, (int) $item->quantity)
        );

        $pricedQuantity = (int) $items
            ->filter(fn ($item) => $item->market_price_dkk !== null)
            ->sum(fn ($item) => max(0, (int) $item->quantity));

        $collectionValue = $items->sum(
            fn ($item) => (float) ($item->market_price_dkk ?? 0)
                * max(0, (int) $item->quantity)
        );

        $now = now();

        $skins = $items->map(function ($item) use ($now) {
            $updatedAt = $item->market_price_updated_at;
            $hasPrice = $item->market_price_dkk !== null;

            $freshness = !$hasPrice || !$updatedAt
                ? 'missing'
                : ($updatedAt->greaterThanOrEqualTo($now->copy()->subDay())
                    ? 'fresh'
                    : ($updatedAt->greaterThanOrEqualTo($now->copy()->subHours(72))
                        ? 'aging'
                        : 'stale'));

            return [
                'id' => $item->id,
                'game' => 'steam',
                'asset_id' => (string) $item->asset_id,
                'name' => $item->name,
                'market_hash_name' => $item->market_hash_name ?: $item->name,
                'image_url' => $item->icon_url
                    ? (str_starts_with($item->icon_url, 'http')
                        ? $item->icon_url
                        : 'https://community.cloudflare.steamstatic.com/economy/image/'.$item->icon_url)
                    : null,
                'quantity' => max(0, (int) $item->quantity),
                'current_price' => $hasPrice
                    ? (float) $item->market_price_dkk
                    : null,
                'current_price_currency' => 'DKK',
                'price_updated_at' => $updatedAt?->toIso8601String(),
                'price_freshness' => $freshness,
                'price_change_24h_percent' => null,
                'price_change_7d_percent' => null,
                'purchase_price' => null,
                'portfolio_cost_basis' => null,
                'portfolio_profit' => null,
                'portfolio_return_percent' => null,
                'received_as_drop' => false,
                'has_paid_purchase' => false,
                'tradable' => (bool) $item->is_tradable,
                'marketable' => (bool) $item->is_marketable,
                'weapon' => $item->type ?: 'Steam item',
                'weapon_name' => $item->type ?: 'Steam item',
                'category' => $item->type ?: 'Steam item',
                'rarity' => 'Steam Community',
                'is_stattrak' => false,
                'is_souvenir' => false,
                'float_value' => null,
                'paint_seed' => null,
                'exterior' => null,
            ];
        })->values();

        $snapshots = $user->steamCommunityPortfolioSnapshots()
            ->where('snapshot_at', '>=', now()->subYear())
            ->select([
                'snapshot_at',
                'collection_value_dkk',
                'total_quantity',
                'priced_items',
            ])
            ->orderBy('snapshot_at')
            ->get()
            ->map(fn ($snapshot) => [
                'date' => $snapshot->snapshot_at->format('Y-m-d'),
                'portfolio_value' => (float) $snapshot->collection_value_dkk,
                'invested_capital' => null,
                'unrealized_profit' => null,
                'realized_profit' => null,
                'owned_items' => (int) $snapshot->total_quantity,
                'priced_items' => (int) $snapshot->priced_items,
            ])
            ->values();

        return Inertia::render('Portfolio/Index', [
            'game' => 'steam',
            'skins' => $skins,
            'metrics' => [
                'total_items' => $totalQuantity,
                'priced_items' => $pricedQuantity,
                'unpriced_items' => max(0, $totalQuantity - $pricedQuantity),
                'current_value' => round((float) $collectionValue, 2),
                'total_invested' => null,
                'owned_invested' => null,
                'sold_invested' => null,
                'unrealized_profit' => null,
                'realized_profit' => null,
                'total_profit' => null,
                'roi' => null,
                'unrealized_roi' => null,
                'realized_roi' => null,
                'cost_basis_items' => 0,
                'unrealized_items' => 0,
                'realized_sales' => 0,
                'incomplete_realized_sales' => 0,
                'incomplete_cost_basis_items' => $totalQuantity,
                'accounting_complete' => false,
                'profit_tracking_available' => false,
            ],
            'allocation' => [
                'weapons' => [],
                'rarities' => [],
                'skins' => [],
            ],
            'performers' => [
                'best' => [],
                'worst' => [],
            ],
            'history' => $snapshots,
            'activities' => [],
        ]);
    }
}