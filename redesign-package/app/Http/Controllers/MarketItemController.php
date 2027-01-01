<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\WatchlistItem;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MarketItemController extends Controller
{
    public function show(Request $request, string $game, MarketItem $marketItem)
    {
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';
        abort_unless(($marketItem->game ?? 'cs2') === $game, 404);

        $history = $marketItem->priceHistory()
            ->where('provider', $marketItem->source ?? 'Skinport')
            ->where('currency', $marketItem->currency ?? 'DKK')
            ->where('quantity', '>=', 5)
            ->orderBy('recorded_at')
            ->get([
                'price',
                'currency',
                'quantity',
                'recorded_at',
            ])
            ->map(fn ($record) => [
                'price' => (float) $record->price,
                'currency' => $record->currency,
                'quantity' => $record->quantity,
                'date' => $record->recorded_at,
            ])
            ->values();

        $watchlistItem = WatchlistItem::query()
            ->where('user_id', $request->user()->id)
            ->where('market_item_id', $marketItem->id)
            ->first();

        return Inertia::render('Market/Show', [
            'item' => [
                'id' => $marketItem->id,
                'game' => $marketItem->game ?? 'cs2',
                'name' => $marketItem->market_hash_name,
                'market_name' => $marketItem->market_name,
                'weapon_name' => $marketItem->weapon_name,
                'skin_name' => $marketItem->skin_name,
                'exterior' => $marketItem->exterior,
                'rarity' => $marketItem->rarity,
                'category' => $marketItem->category,
                'image_url' => $marketItem->image_url,
                'price' => (int) ($marketItem->quantity ?? 0) >= 5 && $marketItem->min_price !== null
                    && $marketItem->last_updated !== null
                    && $marketItem->last_updated->greaterThanOrEqualTo(now()->subDay())
                    ? (float) $marketItem->min_price
                    : null,
                'currency' => $marketItem->currency,
                'quantity' => $marketItem->quantity,
                'source' => $marketItem->source,
                'last_updated' => $marketItem->last_updated,
            ],
            'history' => $history,
            'watchlist' => $watchlistItem ? [
                'saved' => true,
                'target_price' => $watchlistItem->target_price,
            ] : [
                'saved' => false,
                'target_price' => null,
            ],
        ]);
    }
}
