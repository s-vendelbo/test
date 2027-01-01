<?php

namespace App\Services;

use App\Models\User;
use App\Models\SteamCommunityMarketItem;
use App\Models\SteamCommunityPortfolioSnapshot;
use Illuminate\Support\Facades\DB;

class SteamCommunityPortfolioSnapshotService
{
    public function record(User $user): SteamCommunityPortfolioSnapshot
    {
        $items = $user->steamInventoryItems()
            ->where('app_id', '753')
            ->where('context_id', '6')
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

        $totalQuantity = $items->sum(
            fn ($item) => (int) $item->quantity
        );

        $collectionValue = $items->sum(
            fn ($item) => ($hasTrustedPrice($item) ? (float) $item->market_price_dkk : 0)
                * (int) $item->quantity
        );

        $pricedValue = $pricedItems->sum(
            fn ($item) => (float) $item->market_price_dkk
                * (int) $item->quantity
        );

        return DB::transaction(function () use (
            $user,
            $items,
            $pricedItems,
            $totalQuantity,
            $collectionValue,
            $pricedValue
        ) {
            $snapshot = SteamCommunityPortfolioSnapshot::create([
                'user_id' => $user->id,
                'collection_value_dkk' => round($collectionValue, 2),
                'priced_value_dkk' => round($pricedValue, 2),
                'unique_items' => $items->count(),
                'total_quantity' => $totalQuantity,
                'priced_items' => $pricedItems->count(),
                'unpriced_items' => $items->count() - $pricedItems->count(),
                'pricing_coverage' => $items->count() > 0
                    ? round(($pricedItems->count() / $items->count()) * 100, 1)
                    : 0,
                'snapshot_at' => now(),
                'pricing_version' => 2,
            ]);

            $snapshotItems = $items->map(fn ($item) => [
                'snapshot_id' => $snapshot->id,
                'market_hash_name' => $item->market_hash_name,
                'name' => $item->name,
                'app_id' => $item->app_id,
                'price_dkk' => $hasTrustedPrice($item) ? $item->market_price_dkk : null,
                'quantity' => (int) $item->quantity,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            foreach ($snapshotItems->chunk(500) as $chunk) {
                DB::table('steam_community_portfolio_snapshot_items')->insert(
                    $chunk->all()
                );
            }

            return $snapshot;
        });
    }
}