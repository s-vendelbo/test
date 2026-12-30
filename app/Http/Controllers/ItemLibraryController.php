<?php

namespace App\Http\Controllers;

use App\Models\Collection;
use App\Models\MarketItem;
use Inertia\Inertia;

class ItemLibraryController extends Controller
{
    private function specialCollectionGroups(): array
    {
        return [
            'agents' => [
                'Shattered Web Agents',
                'Broken Fang Agents',
                'Operation Riptide Agents',
            ],
            'charms' => [
                'Dr Boom Charm Collection',
                'Missing Link Charm Collection',
                'Missing Link Community Charm Collection',
                'Small Arms Charm Collection',
            ],
            'stickers' => [
                'Auto Racing Sticker Collection',
                '2025 Community Sticker Collection',
                'Fruits And Veggies Sticker Collection',
                'Elemental Craft Sticker Pack',
                'Character Craft Sticker Pack',
                'Sugarface 2 Sticker Collection',
            ],
            'graffiti' => [
                'CS:GO Graffiti #2 Collection',
                'CS:GO Graffiti #3 Collection',
                'Trolling Graffiti Collection',
            ],
        ];
    }

    private function weaponCollectionNames(array $collectionData): array
    {
        $excludedNames = collect($this->specialCollectionGroups())
            ->flatten()
            ->all();

        return collect($collectionData)
            ->filter(function ($collection) use ($excludedNames) {
                $name = $collection['name'] ?? '';
                $contents = $collection['contains'] ?? [];

                return !in_array($name, $excludedNames, true)
                    && count($contents) > 0
                    && collect($contents)->every(function ($item) {
                        return str_contains($item['name'] ?? '', ' | ');
                    });
            })
            ->pluck('name')
            ->all();
    }

    public function index()
    {
        $collectionData = json_decode(
            file_get_contents(database_path('data/cs2-collections.json')),
            true
        ) ?? [];

        $weaponCollectionNames = $this->weaponCollectionNames($collectionData);

        $collections = Collection::query()
            ->whereIn('name', $weaponCollectionNames)
            ->orderBy('name')
            ->get()
            ->map(fn ($collection) => [
                'id' => $collection->id,
                'slug' => $collection->slug,
                'name' => $collection->name,
                'image_url' => $collection->image_url,
            ])
            ->values();

        $specialCollections = [];

        foreach ($this->specialCollectionGroups() as $category => $names) {
            $specialCollections[$category] = Collection::query()
                ->whereIn('name', $names)
                ->orderBy('name')
                ->get()
                ->map(fn ($collection) => [
                    'id' => $collection->id,
                    'slug' => $collection->slug,
                    'name' => $collection->name,
                    'image_url' => $collection->image_url,
                ])
                ->values();
        }

        $crateData = json_decode(
            file_get_contents(database_path('data/cs2-crates.json')),
            true
        ) ?? [];

        $formatCrate = fn ($crate) => [
            'id' => $crate['id'] ?? null,
            'name' => $crate['name'] ?? 'Unknown',
            'image_url' => $crate['image'] ?? null,
            'description' => $crate['description'] ?? null,
            'market_hash_name' => $crate['market_hash_name'] ?? null,
            'type' => $crate['type'] ?? null,
        ];

        $getCrates = fn ($type) => collect($crateData)
            ->filter(fn ($crate) => ($crate['type'] ?? null) === $type)
            ->map($formatCrate)
            ->values();

        $stickers = MarketItem::query()
            ->where('category', 'Sticker')
            ->orderBy('market_name')
            ->get([
                'id',
                'market_hash_name',
                'market_name',
                'image_url',
                'rarity',
                'category',
            ]);

        return Inertia::render('Library/Index', [
            'collections' => $collections,
            'specialCollections' => $specialCollections,

            'crateCategories' => [
                'cases' => $getCrates('Case'),
                'souvenir' => $getCrates('Souvenir'),
                'sticker_capsules' => $getCrates('Sticker Capsule'),
                'autograph_capsules' => $getCrates('Autograph Capsule'),
                'graffiti' => $getCrates('Graffiti'),
                'pins' => $getCrates('Pins'),
                'music_kit_boxes' => $getCrates('Music Kit Box'),
                'patch_capsules' => $getCrates('Patch Capsule'),
                'souvenir_highlights' => $getCrates('Souvenir Highlight'),
            ],

            'stickers' => $stickers,
        ]);
    }

    public function show(string $category)
    {
        $categoryNames = [
            'cases' => 'Cases',
            'charms' => 'Charms',
            'collections' => 'Drop Collections',
            'stickers' => 'Stickers',
            'agents' => 'Agents',
            'souvenir' => 'Souvenir Packages',
            'sticker_capsules' => 'Sticker Capsules',
            'autograph_capsules' => 'Autograph Capsules',
            'graffiti' => 'Graffiti',
            'pins' => 'Pins',
            'music_kit_boxes' => 'Music Kits',
            'patch_capsules' => 'Patches',
            'souvenir_highlights' => 'Souvenir Highlights',
        ];

        abort_unless(isset($categoryNames[$category]), 404);

        $items = collect();

        // Load individual charms, agents, stickers and graffiti.
        $collectionGroups = $this->specialCollectionGroups();

        if (isset($collectionGroups[$category])) {
            $collectionData = json_decode(
                file_get_contents(database_path('data/cs2-collections.json')),
                true
            ) ?? [];

            $items = collect($collectionData)
                ->whereIn('name', $collectionGroups[$category])
                ->flatMap(fn ($collection) => $collection['contains'] ?? [])
                ->map(fn ($item) => [
                    'id' => $item['id'] ?? null,
                    'name' => $item['name'] ?? 'Unknown item',
                    'image_url' => $item['image'] ?? null,
                    'rarity' => $item['rarity']['name'] ?? null,
                    'market_price' => null,
                    'currency' => null,
                ])
                ->filter(fn ($item) => !empty($item['name']))
                ->unique('name')
                ->values();
        }

        // Add market database stickers without duplicating collection items.
        if ($category === 'stickers') {
            $marketStickers = MarketItem::query()
                ->where('category', 'Sticker')
                ->orderBy('market_name')
                ->get([
                    'id',
                    'market_hash_name',
                    'market_name',
                    'image_url',
                    'rarity',
                    'min_price',
                    'currency',
                ])
                ->map(fn ($item) => [
                    'id' => $item->id,
                    'name' => $item->market_name ?: $item->market_hash_name,
                    'image_url' => $item->image_url,
                    'rarity' => $item->rarity,
                    'market_price' => $item->min_price,
                    'currency' => $item->currency,
                ]);

            $items = $items->concat($marketStickers)
                ->unique(fn ($item) => mb_strtolower($item['name'] ?? ''))
                ->values();
        }

        // Weapon collections only. Special collections are excluded.
        if ($category === 'collections') {
            $collectionData = json_decode(
                file_get_contents(database_path('data/cs2-collections.json')),
                true
            ) ?? [];

            $weaponCollectionNames = $this->weaponCollectionNames($collectionData);

            $items = Collection::query()
                ->whereIn('name', $weaponCollectionNames)
                ->orderBy('name')
                ->get()
                ->map(fn ($collection) => [
                    'id' => $collection->id,
                    'slug' => $collection->slug,
                    'name' => $collection->name,
                    'image_url' => $collection->image_url,
                ])
                ->values();
        }

        // These categories display the individual items inside each crate,
        // rather than displaying the crate itself.
        $crateTypes = [
            'cases' => 'Case',
            'souvenir' => 'Souvenir',
            'sticker_capsules' => 'Sticker Capsule',
            'autograph_capsules' => 'Autograph Capsule',
            'pins' => 'Pins',
            'music_kit_boxes' => 'Music Kit Box',
            'patch_capsules' => 'Patch Capsule',
            'souvenir_highlights' => 'Souvenir Highlight',
        ];

        if (isset($crateTypes[$category])) {
            $crateData = json_decode(
                file_get_contents(database_path('data/cs2-crates.json')),
                true
            ) ?? [];

            $items = collect($crateData)
                ->filter(fn ($crate) => ($crate['type'] ?? null) === $crateTypes[$category])
                ->flatMap(function ($crate) {
                    return collect($crate['contains'] ?? [])
                        ->map(fn ($item) => [
                            'id' => $item['id'] ?? null,
                            'name' => $item['name'] ?? 'Unknown item',
                            'image_url' => $item['image'] ?? null,
                            'rarity' => $item['rarity']['name'] ?? null,
                            'market_price' => null,
                            'currency' => null,
                        ]);
                })
                ->filter(fn ($item) => !empty($item['name']) && $item['name'] !== 'Unknown item')
                ->unique(fn ($item) => mb_strtolower($item['name']))
                ->values();
        }

        // Match individual items to existing market database records.
        // Collection cards intentionally do not receive market item links.
        if ($category !== 'collections' && $items->isNotEmpty()) {
            $itemNames = $items
                ->pluck('name')
                ->filter()
                ->unique()
                ->values();

            $marketItems = MarketItem::query()
                ->where(function ($query) use ($itemNames) {
                    $query->whereIn('market_hash_name', $itemNames)
                        ->orWhereIn('market_name', $itemNames);
                })
                ->get([
                    'id',
                    'market_hash_name',
                    'market_name',
                    'min_price',
                    'currency',
                ]);

            $marketLookup = [];

            foreach ($marketItems as $marketItem) {
                foreach ([$marketItem->market_hash_name, $marketItem->market_name] as $name) {
                    if ($name) {
                        $marketLookup[mb_strtolower(trim($name))] = $marketItem;
                    }
                }
            }

            $items = $items->map(function ($item) use ($marketLookup) {
                $name = mb_strtolower(trim($item['name'] ?? ''));
                $marketItem = $marketLookup[$name] ?? null;

                $item['market_item_id'] = $marketItem?->id;

                if ($marketItem) {
                    $item['market_price'] ??= $marketItem->min_price;
                    $item['currency'] ??= $marketItem->currency;
                }

                return $item;
            });
        }

        return Inertia::render('Library/Category', [
            'category' => [
                'id' => $category,
                'name' => $categoryNames[$category],
            ],
            'items' => $items->values(),
        ]);
    }
}
