<?php

namespace App\Http\Controllers;

use App\Models\Collection;
use Inertia\Inertia;

class CollectionController extends Controller
{
    public function index(string $game)
    {
        $categories = [
            'Cases',
            'Weapon Collections',
            'Stickers',
            'Charms',
            'Graffiti',
            'Agents',
            'Souvenir',
            'Misc',
        ];

        $collections = Collection::query()
            ->where(function ($query) use ($game) {
                $query->whereHas('marketItems', function ($items) use ($game) {
                    $items->where('game', $game);
                })->orWhereHas('specialDrops', function ($items) use ($game) {
                    $items->where('game', $game);
                });
            })
            ->orderBy('name')
            ->get([
                'id',
                'name',
                'slug',
                'image_url',
                'category',
            ]);

        $categoryCounts = collect($categories)->mapWithKeys(function ($category) use ($collections) {
            return [
                $category => $collections->where('category', $category)->count(),
            ];
        });

        return Inertia::render('Collections/Index', [
            'game' => $game,
            'categories' => $categories,
            'categoryCounts' => $categoryCounts,
            'collections' => $collections,
        ]);
    }

    public function show(string $game, Collection $collection)
    {
        $requestedGame = request()->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true)
            ? $requestedGame
            : 'cs2';

        $collection->load([
            'marketItems' => function ($query) use ($game) {
                $query
                    ->where('game', $game)
                    ->whereNotNull('min_price')
                    ->where('min_price', '>', 0)
                    ->orderBy('market_name')
                    ->orderBy('market_hash_name');
            },

            'specialDrops' => function ($query) use ($game) {
                $query
                    ->where('market_items.game', $game)
                    ->orderBy('market_items.market_hash_name');
            },
        ]);

        return Inertia::render('Collections/Show', [
            'game' => $game,

            'collection' => [
                'id' => $collection->id,
                'name' => $collection->name,
                'slug' => $collection->slug,
                'image_url' => $collection->image_url,
            ],

            'skins' => $collection->marketItems->map(fn ($item) => [
                'id' => $item->id,
                'name' => $item->market_name ?: $item->market_hash_name,
                'image_url' => $item->image_url,
                'price' => (float) $item->min_price,
                'currency' => $item->currency,
                'rarity' => $item->rarity,
            ])->values(),

            'specialDrops' => $game === 'cs2'
                ? $collection->specialDrops->map(fn ($item) => [
                    'id' => $item->id,
                    'name' => $item->market_name ?: $item->market_hash_name,
                    'image_url' => $item->image_url,
                    'price' => $item->min_price !== null
                        ? (float) $item->min_price
                        : null,
                    'currency' => $item->currency,
                    'rarity' => $item->rarity,
                ])->values()
                : [],
        ]);
    }
}