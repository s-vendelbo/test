<?php

namespace App\Http\Controllers;

use App\Models\Collection;
use App\Models\MarketItem;
use Inertia\Inertia;

class OpeningController extends Controller
{
    public function index()
    {
        abort_unless(request()->route('game') === 'cs2', 404);

        // Container and probability datasets are not present in this repository
        // snapshot. Do not infer drop pools or probabilities from unrelated data.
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
