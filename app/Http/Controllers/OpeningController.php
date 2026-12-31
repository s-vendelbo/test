<?php

namespace App\\Http\\Controllers;

use App\\Models\\Collection;
use App\\Models\\MarketItem;
use Inertia\\Inertia;

class OpeningController extends Controller
{
    public function index()
    {
        // Keep this first pass honest: the repository currently has no checked-in
        // container/drop-table dataset, so probabilities and EV are not fabricated.
        $armoryCollections = Collection::query()
            ->where(function ($query) {
                $query->where('name', 'like', '%Armory%')
                    ->orWhere('name', 'like', '%Gallery%');
            })
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'image_url'])
            ->values();

        $stickerItems = MarketItem::query()
            ->where('game', 'cs2')
            ->where('category', 'Sticker')
            ->whereNotNull('min_price')
            ->orderBy('market_name')
            ->limit(500)
            ->get(['id', 'market_hash_name', 'market_name', 'image_url', 'rarity', 'min_price', 'currency'])
            ->map(fn ($item) => [
                'id' => $item->id,
                'name' => $item->market_name ?: $item->market_hash_name,
                'image_url' => $item->image_url,
                'rarity' => $item->rarity,
                'price' => $item->min_price,
                'currency' => $item->currency,
            ])
            ->values();

        return Inertia::render('Opening/Index', [
            'armoryCollections' => $armoryCollections,
            'stickerItems' => $stickerItems,
            'costAssumptions' => [
                'armory_star_usd' => 0.40,
                'case_key_usd' => 2.49,
                'souvenir_opening_usd' => 0,
                'sticker_capsule_opening_usd' => 0,
            ],
            'dataStatus' => [
                'drop_tables' => 'not_connected',
                'container_catalogue' => 'not_connected',
                'market_prices' => $stickerItems->isNotEmpty() ? 'partial' : 'not_available',
            ],
        ]);
    }
}
