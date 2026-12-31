<?php

namespace App\Http\Controllers;

use App\Models\MarketItem;
use App\Models\OpeningContainer;
use App\Services\CurrencyConverter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Throwable;

class OpeningController extends Controller
{
    public function index(CurrencyConverter $converter)
    {
        abort_unless(request()->route('game') === 'cs2', 404);

        $data = Cache::remember('opening:catalogue:v2', now()->addMinutes(5), function () use ($converter) {
            if (!Schema::hasTable('opening_containers')) {
                return [
                    'opportunities' => [],
                    'catalogueReady' => false,
                    'pricedCount' => 0,
                    'lastSyncedAt' => null,
                ];
            }

            $containers = OpeningContainer::query()
                ->whereIn('type', ['armory', 'cases', 'capsules', 'souvenir'])
                ->orderBy('name')
                ->get();

            $marketItems = collect();

            if (Schema::hasTable('market_items')) {
                $marketNames = $containers
                    ->pluck('market_hash_name')
                    ->filter()
                    ->unique()
                    ->values();

                if ($marketNames->isNotEmpty()) {
                    $marketItems = MarketItem::query()
                        ->where('game', 'cs2')
                        ->whereIn('market_hash_name', $marketNames)
                        ->get([
                            'market_hash_name',
                            'min_price',
                            'currency',
                            'source',
                            'last_updated',
                        ])
                        ->keyBy('market_hash_name');
                }
            }

            $usdToDkk = null;

            try {
                $usdToDkk = (float) $converter->rateToDkk('USD')['rate'];
            } catch (Throwable) {
                // Prices remain unavailable if the exchange rate cannot be verified.
            }

            $capsulesRequiringKey = config('opening.capsules_requiring_key', []);
            $caseKeyUsd = (float) config('opening.case_key_usd', 2.49);

            $opportunities = $containers->map(function (OpeningContainer $container) use (
                $marketItems,
                $usdToDkk,
                $capsulesRequiringKey,
                $caseKeyUsd
            ) {
                $marketItem = $container->market_hash_name
                    ? $marketItems->get($container->market_hash_name)
                    : null;

                $containerPriceUsd = null;
                $priceCurrency = strtoupper((string) ($marketItem?->currency ?? ''));

                if ($marketItem && is_numeric($marketItem->min_price) && (float) $marketItem->min_price > 0) {
                    if ($priceCurrency === 'USD') {
                        $containerPriceUsd = (float) $marketItem->min_price;
                    } elseif ($priceCurrency === 'DKK' && $usdToDkk && $usdToDkk > 0) {
                        $containerPriceUsd = (float) $marketItem->min_price / $usdToDkk;
                    }
                }

                $openingCost = null;
                $openingCostLabel = 'Container price unavailable';

                if ($container->type === 'armory') {
                    $starsRequired = (int) ($container->stars_required ?? 0);
                    $starValue = (float) config('opening.armory_star_usd', 0.40);

                    if ($starsRequired > 0) {
                        $openingCost = $starsRequired * $starValue;
                        $openingCostLabel = $starsRequired . ' Stars x $' . number_format($starValue, 2) . ' per Star';
                    }
                } elseif ($container->type === 'cases' && $containerPriceUsd !== null) {
                    $openingCost = $containerPriceUsd + $caseKeyUsd;
                    $openingCostLabel = 'Market case price + $2.49 key';
                } elseif ($container->type === 'souvenir' && $containerPriceUsd !== null) {
                    $openingCost = $containerPriceUsd;
                    $openingCostLabel = 'Package market price · no separate key';
                } elseif ($container->type === 'capsules') {
                    $ruleName = $container->market_hash_name ?: $container->name;
                    $keyRequired = in_array($ruleName, $capsulesRequiringKey, true);

                    if ($containerPriceUsd !== null) {
                        $openingCost = $containerPriceUsd + ($keyRequired ? $caseKeyUsd : 0);
                        $openingCostLabel = $keyRequired
                            ? 'Capsule market price + $2.49 key'
                            : 'Capsule market price · no key';
                    } else {
                        $openingCostLabel = 'Capsule market price unavailable';
                    }
                }
                $probabilityModel = $this->buildProbabilityModel(
                    $container->type,
                    $container->contains ?? [],
                    $container->contains_rare ?? []
                );

                $drops = collect($probabilityModel['drops']);

                return [
                    'id' => $container->source_id,
                    'name' => $container->name,
                    'type' => $container->type,
                    'image_url' => $container->image_url,
                    'market_hash_name' => $container->market_hash_name,
                    'stars_required' => $container->stars_required,
                    'container_price' => $containerPriceUsd !== null ? round($containerPriceUsd, 2) : null,
                    'opening_cost' => $openingCost !== null ? round($openingCost, 2) : null,
                    'opening_cost_label' => $openingCostLabel,
                    'drop_count' => count($container->contains ?? []) + count($container->contains_rare ?? []),
                    'drops' => [],
                    'rarity_breakdown' => $probabilityModel['rarity_breakdown'],
                    'expected_value' => null,
                    'roi_percent' => null,
                    'profit_chance' => null,
                    'roi_status' => 'incomplete',
                    'price_source' => $marketItem?->source,
                    'price_updated_at' => $marketItem?->last_updated?->toDateTimeString(),
                    'container_price_fresh' => (bool) ($marketItem?->last_updated?->gte(now()->subDay()) ?? false),
                    'drop_table_source' => 'ByMykel CS2 API · listed contents',
                    'probability_source' => config('opening.probability_source.name', 'Published rarity-tier rules'),
                    'price_history_available' => false,
                    'steam_url' => $container->market_hash_name
                        ? 'https://steamcommunity.com/market/listings/730/' . rawurlencode($container->market_hash_name)
                        : null,
                ];
            })->values();

            return [
                'opportunities' => $opportunities,
                'catalogueReady' => $containers->isNotEmpty(),
                'pricedCount' => $opportunities->filter(fn ($item) => $item['container_price'] !== null)->count(),
                'lastSyncedAt' => $containers->max('synced_at'),
            ];
        });

        $selectedId = (string) request()->query('container', '');
        $selectedContainer = $data['opportunities']->firstWhere('id', $selectedId)
            ?? $data['opportunities']->first();

        // Load the full drop pool only for the selected container to keep the cached
        // catalogue and the initial Inertia payload small.
        if (is_array($selectedContainer)) {
            $selectedRecord = OpeningContainer::query()
                ->where('source_id', $selectedContainer['id'])
                ->first(['source_id', 'type', 'contains', 'contains_rare']);

            if ($selectedRecord) {
                $selectedContainer['drops'] = $this->buildProbabilityModel(
                    $selectedRecord->type ?? $selectedContainer['type'],
                    $selectedRecord->contains ?? [],
                    $selectedRecord->contains_rare ?? []
                )['drops'];
            }
        }

        // Match only the selected container's drop names against current CS2 listings.
        // Variant averages are displayed as context, never used as drop EV without
        // verified wear-condition probabilities.
        $selectedDropNames = collect($selectedContainer['drops'] ?? [])
            ->map(fn ($drop) => $drop['market_name'] ?? $drop['name'] ?? null)
            ->filter()
            ->unique()
            ->values();

        $dropPriceMatches = collect();
        $usdToDkk = null;

        try {
            $usdToDkk = (float) $converter->rateToDkk('USD')['rate'];
        } catch (Throwable) {
            // Leave item prices unavailable if conversion cannot be verified.
        }

        if ($selectedDropNames->isNotEmpty() && Schema::hasTable('market_items')) {
            $dropPriceMatches = MarketItem::query()
                ->where('game', 'cs2')
                ->whereNotNull('min_price')
                ->where('min_price', '>', 0)
                ->where(function ($query) use ($selectedDropNames, $selectedContainer) {
                    $query->whereIn('market_hash_name', $selectedDropNames);

                    if (($selectedContainer['type'] ?? null) !== 'capsules') {
                        foreach ($selectedDropNames as $dropName) {
                            $prefix = $dropName . ' (';
                            $query->orWhere('market_hash_name', 'like', $prefix . '%');
                        }
                    }
                })
                ->get([
                    'market_hash_name',
                    'min_price',
                    'currency',
                    'last_updated',
                    'source',
                ]);
        }

        $selectedDropPriceCount = 0;
        if (isset($selectedContainer['drops'])) {
            $selectedContainer['drops'] = collect($selectedContainer['drops'])
                ->map(function ($drop) use ($dropPriceMatches, $usdToDkk, &$selectedDropPriceCount) {
                    $dropName = (string) ($drop['market_name'] ?? $drop['name'] ?? '');
                    $exactMatches = $dropPriceMatches->filter(
                        fn ($item) => (string) $item->market_hash_name === $dropName
                    );

                    $matches = $exactMatches->isNotEmpty()
                        ? $exactMatches
                        : $dropPriceMatches->filter(function ($item) use ($dropName) {
                            return str_starts_with((string) $item->market_hash_name, $dropName . ' (');
                        });

                    $pricesUsd = $matches->map(function ($item) use ($usdToDkk) {
                        $currency = strtoupper((string) $item->currency);
                        $price = (float) $item->min_price;

                        if ($currency === 'USD') {
                            return $price;
                        }

                        if ($currency === 'DKK' && $usdToDkk && $usdToDkk > 0) {
                            return $price / $usdToDkk;
                        }

                        return null;
                    })->filter(fn ($price) => $price !== null && $price > 0)->values();

                    $averagePrice = $pricesUsd->isNotEmpty()
                        ? round($pricesUsd->avg(), 2)
                        : null;

                    if ($averagePrice !== null) {
                        $selectedDropPriceCount++;
                    }

                    $latestUpdated = $matches->max('last_updated');
                    $priceFresh = $latestUpdated && $latestUpdated->gte(now()->subDay());

                    $drop['price'] = $averagePrice;
                    $drop['price_variants'] = $pricesUsd->count();
                    $drop['price_is_exact'] = $exactMatches->isNotEmpty();
                    $drop['price_fresh'] = (bool) $priceFresh;
                    $drop['price_label'] = $exactMatches->isNotEmpty()
                        ? 'Exact sticker listing'
                        : ($pricesUsd->count() > 1
                            ? 'Average listed variant price'
                            : ($pricesUsd->count() === 1 ? 'Current listing' : 'No matching listing'));

                    return $drop;
                })
                ->all();
        }

        if (
            is_array($selectedContainer) &&
            in_array(($selectedContainer['type'] ?? null), ['capsules', 'armory'], true) &&
            !empty($selectedContainer['opening_cost']) &&
            !empty($selectedContainer['rarity_breakdown']) &&
            !empty($selectedContainer['drops'])
        ) {
            $containerCostIsFresh = ($selectedContainer['type'] ?? null) === 'armory'
                || !empty($selectedContainer['container_price_fresh']);

            $allStickerPricesCovered = $containerCostIsFresh
                && collect($selectedContainer['drops'])->every(
                fn ($drop) => ($drop['price'] ?? null) !== null
                    && !empty($drop['price_is_exact'])
                    && !empty($drop['price_fresh'])
            );

            if ($allStickerPricesCovered) {
                $dropsForValue = collect($selectedContainer['drops']);

                $selectedContainer['rarity_breakdown'] = collect($selectedContainer['rarity_breakdown'])
                    ->map(function ($tier) use ($dropsForValue) {
                        $tierDrops = $dropsForValue->where('rarity', $tier['name']);
                        $average = $tierDrops->isNotEmpty() ? (float) $tierDrops->avg('price') : null;
                        $ev = $average !== null
                            ? ((float) $tier['probability'] / 100) * $average
                            : null;

                        $tier['average_value'] = $average !== null ? round($average, 2) : null;
                        $tier['ev_per_open'] = $ev !== null ? round($ev, 4) : null;

                        return $tier;
                    })
                    ->values()
                    ->all();

                $expectedValue = collect($selectedContainer['rarity_breakdown'])
                    ->sum(fn ($tier) => (float) ($tier['ev_per_open'] ?? 0));

                $openingCost = (float) $selectedContainer['opening_cost'];
                $profitChance = $dropsForValue
                    ->filter(fn ($drop) => (float) $drop['price'] > $openingCost)
                    ->sum(fn ($drop) => (float) ($drop['probability'] ?? 0));

                if ($expectedValue > 0 && $openingCost > 0) {
                    $selectedContainer['expected_value'] = round($expectedValue, 4);
                    $selectedContainer['roi_percent'] = round((($expectedValue / $openingCost) - 1) * 100, 2);
                    $selectedContainer['profit_chance'] = round($profitChance, 4);
                    $selectedContainer['roi_status'] = 'complete';
                    $selectedContainer['roi_basis'] = ($selectedContainer['type'] ?? null) === 'armory'
                        ? 'Gross exact Armory drop listings versus configured Star cost, before selling fees'
                        : 'Gross exact sticker listing prices before selling fees';
                    
                    $totalEv = $expectedValue;
                    $selectedContainer['rarity_breakdown'] = array_map(function ($tier) use ($totalEv) {
                        $tier['value_share'] = $totalEv > 0
                            ? round(((float) ($tier['ev_per_open'] ?? 0) / $totalEv) * 100, 4)
                            : null;
                        return $tier;
                    }, $selectedContainer['rarity_breakdown']);
                }
            }
        }

        if (is_array($selectedContainer)) {
            $selectedContainer['drop_price_count'] = $selectedDropPriceCount;
            $selectedContainer['drop_price_source'] = $dropPriceMatches
                ->pluck('source')
                ->filter()
                ->unique()
                ->implode(', ');
            $latestDropPriceUpdate = $dropPriceMatches->max('last_updated');
            $selectedContainer['drop_prices_updated_at'] = $latestDropPriceUpdate?->toDateTimeString();
        }

        if (is_array($selectedContainer) && isset($selectedContainer['drops'])) {
            $selectedContainer['drops_total'] = count($selectedContainer['drops']);
            $selectedContainer['drops'] = array_slice($selectedContainer['drops'], 0, 100);
        }

        // Keep the catalogue payload light; only the selected container sends its drop pool.
        $catalogue = $data['opportunities']->map(function ($item) {
            unset($item['drops']);
            return $item;
        })->values();

        return Inertia::render('Opening/Index', [
            'openingOpportunities' => $catalogue,
            'selectedContainer' => $selectedContainer,
            'costAssumptions' => [
                'armory_star_usd' => (float) config('opening.armory_star_usd', 0.40),
                'case_key_usd' => (float) config('opening.case_key_usd', 2.49),
            ],
            'dataStatus' => [
                'container_catalogue' => $data['catalogueReady'] ? 'complete' : 'not_connected',
                'drop_tables' => $data['catalogueReady'] ? 'tier_odds' : 'not_connected',
                'market_prices' => ($data['pricedCount'] > 0 || $selectedDropPriceCount > 0) ? 'partial' : 'not_connected',
                'price_history' => 'not_connected',
            ],
            'openingMeta' => [
                'priced_containers' => $data['pricedCount'],
                'last_catalogue_sync' => $data['lastSyncedAt'],
                'roi_enabled' => false,
                'selected_odds_available' => !empty($selectedContainer['rarity_breakdown']),
                'selected_drop_prices' => $selectedDropPriceCount,
            ],
        ]);
    }
    /**
     * Build item and rarity probabilities from the official Perfect World tier rules.
     * Each item within the same rarity tier has an equal share of that tier's odds.
     */
    private function buildProbabilityModel(string $type, array $normalDrops, array $rareDrops = []): array
    {
        $normal = collect($normalDrops)->map(function ($drop) {
            return [
                'id' => $drop['id'] ?? null,
                'name' => $drop['name'] ?? 'Unknown item',
                'market_name' => $drop['market_name'] ?? $drop['name'] ?? null,
                'rarity' => $drop['rarity'] ?? null,
                'image_url' => $drop['image_url'] ?? null,
                'is_rare' => false,
                'probability' => null,
                'price' => null,
            ];
        });

        $rare = collect($rareDrops)->map(function ($drop) {
            return [
                'id' => $drop['id'] ?? null,
                'name' => $drop['name'] ?? 'Unknown item',
                'market_name' => $drop['market_name'] ?? $drop['name'] ?? null,
                'rarity' => 'Rare special',
                'image_url' => $drop['image_url'] ?? null,
                'is_rare' => true,
                'probability' => null,
                'price' => null,
            ];
        });

        $groups = $normal->groupBy(fn ($drop) => (string) ($drop['rarity'] ?? ''));
        $tierProbabilities = [];

        if ($type === 'cases') {
            $caseOdds = [
                'Mil-Spec Grade' => 79.923,
                'Restricted' => 15.985,
                'Classified' => 3.197,
                'Covert' => 0.639,
            ];

            foreach ($caseOdds as $tier => $probability) {
                if (!$groups->has($tier) || $groups->get($tier)->isEmpty()) {
                    return [
                        'drops' => $normal->concat($rare)->values()->all(),
                        'rarity_breakdown' => [],
                    ];
                }

                $tierProbabilities[$tier] = $probability;
            }

            if ($rare->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $tierProbabilities['Rare special'] = 0.256;
            $groups->put('Rare special', $rare);
        } elseif ($type === 'armory') {
            // Armory skin collections and sticker/charm collections use the published 5x tier progression.
            $weights = [
                'Industrial Grade' => 125,
                'Mil-Spec Grade' => 25,
                'Restricted' => 5,
                'Classified' => 1,
                'Covert' => 0.2,
                'High Grade' => 125,
                'Remarkable' => 25,
                'Exotic' => 5,
                'Extraordinary' => 1,
            ];

            $present = $groups->keys()->filter(fn ($name) => isset($weights[$name]));

            if ($present->count() !== $groups->count() || $present->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } elseif ($type === 'capsules') {
            // Official capsule odds use one-fifth the weight for each successive rarity.
            $weights = [
                'High Grade' => 125,
                'Remarkable' => 25,
                'Exotic' => 5,
                'Extraordinary' => 1,
            ];

            $present = $groups->keys()->filter(fn ($name) => isset($weights[$name]));

            if ($present->count() !== $groups->count() || $present->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } elseif ($type === 'souvenir') {
            // Perfect World's published 5:24 Industrial/Mil-Spec ratio and 5x
            // progression for the remaining souvenir rarity tiers.
            $weights = [
                'Consumer Grade' => 120,
                'Industrial Grade' => 24,
                'Mil-Spec Grade' => 5,
                'Restricted' => 1,
                'Classified' => 0.2,
                'Covert' => 0.04,
            ];

            $present = $groups->keys()->filter(fn ($name) => isset($weights[$name]));

            if ($present->count() !== $groups->count() || $present->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } else {
            return [
                'drops' => $normal->concat($rare)->values()->all(),
                'rarity_breakdown' => [],
            ];
        }

        $breakdown = [];
        $pricedDrops = collect();

        foreach ($tierProbabilities as $tier => $probability) {
            $items = $groups->get($tier, collect());
            $count = $items->count();

            if ($count === 0) {
                continue;
            }

            $perItemProbability = $probability / $count;

            $items = $items->map(function ($drop) use ($perItemProbability, $type) {
                // Case item-level odds need the separate StatTrak roll; show tier odds only for now.
                $drop['probability'] = $type === 'cases' ? null : round($perItemProbability, 8);
                return $drop;
            });

            $groups->put($tier, $items);
            $pricedDrops = $pricedDrops->concat($items);

            $breakdown[] = [
                'name' => $tier,
                'probability' => round($probability, 6),
                'item_count' => $count,
                'average_value' => null,
                'ev_per_open' => null,
                'value_share' => null,
            ];
        }

        // Preserve the source's item order while attaching each item's tier probability.
        $probabilityById = [];
        foreach ($groups as $tierItems) {
            foreach ($tierItems as $drop) {
                $key = $drop['id'] ?: $drop['name'];
                $probabilityById[$key] = $drop['probability'] ?? null;
            }
        }

        $allDrops = $normal->concat($rare)->map(function ($drop) use ($probabilityById) {
            $key = $drop['id'] ?: $drop['name'];
            $drop['probability'] = $probabilityById[$key] ?? null;
            return $drop;
        })->values();

        return [
            'drops' => $allDrops->all(),
            'rarity_breakdown' => $breakdown,
        ];
    }

}
 . number_format($starValue, 2) . ' per Star';
                    }
                } elseif ($container->type === 'cases' && $containerPriceUsd !== null) {
                    $openingCost = $containerPriceUsd + $caseKeyUsd;
                    $openingCostLabel = 'Market case price + $2.49 key';
                } elseif ($container->type === 'souvenir' && $containerPriceUsd !== null) {
                    $openingCost = $containerPriceUsd;
                    $openingCostLabel = 'Package market price · no separate key';
                } elseif ($container->type === 'capsules') {
                    $ruleName = $container->market_hash_name ?: $container->name;
                    $keyRequired = in_array($ruleName, $capsulesRequiringKey, true);

                    if ($containerPriceUsd !== null) {
                        $openingCost = $containerPriceUsd + ($keyRequired ? $caseKeyUsd : 0);
                        $openingCostLabel = $keyRequired
                            ? 'Capsule market price + configured key'
                            : 'Capsule market price · no key';
                    } else {
                        $openingCostLabel = 'Capsule market price unavailable';
                    }
                }

                $probabilityModel = $this->buildProbabilityModel(
                    $container->type,
                    $container->contains ?? [],
                    $container->contains_rare ?? []
                );

                $drops = collect($probabilityModel['drops']);

                return [
                    'id' => $container->source_id,
                    'name' => $container->name,
                    'type' => $container->type,
                    'image_url' => $container->image_url,
                    'market_hash_name' => $container->market_hash_name,
                    'container_price' => $containerPriceUsd !== null ? round($containerPriceUsd, 2) : null,
                    'opening_cost' => $openingCost !== null ? round($openingCost, 2) : null,
                    'opening_cost_label' => $openingCostLabel,
                    'drop_count' => count($container->contains ?? []) + count($container->contains_rare ?? []),
                    'drops' => [],
                    'rarity_breakdown' => $probabilityModel['rarity_breakdown'],
                    'expected_value' => null,
                    'roi_percent' => null,
                    'profit_chance' => null,
                    'roi_status' => 'incomplete',
                    'price_source' => $marketItem?->source,
                    'price_updated_at' => $marketItem?->last_updated?->toDateTimeString(),
                    'container_price_fresh' => (bool) ($marketItem?->last_updated?->gte(now()->subDay()) ?? false),
                    'drop_table_source' => 'ByMykel CS2 API · listed contents',
                    'probability_source' => config('opening.probability_source.name', 'Published rarity-tier rules'),
                    'price_history_available' => false,
                    'steam_url' => $container->market_hash_name
                        ? 'https://steamcommunity.com/market/listings/730/' . rawurlencode($container->market_hash_name)
                        : null,
                ];
            })->values();

            return [
                'opportunities' => $opportunities,
                'catalogueReady' => $containers->isNotEmpty(),
                'pricedCount' => $opportunities->filter(fn ($item) => $item['container_price'] !== null)->count(),
                'lastSyncedAt' => $containers->max('synced_at'),
            ];
        });

        $selectedId = (string) request()->query('container', '');
        $selectedContainer = $data['opportunities']->firstWhere('id', $selectedId)
            ?? $data['opportunities']->first();

        // Load the full drop pool only for the selected container to keep the cached
        // catalogue and the initial Inertia payload small.
        if (is_array($selectedContainer)) {
            $selectedRecord = OpeningContainer::query()
                ->where('source_id', $selectedContainer['id'])
                ->first(['source_id', 'type', 'contains', 'contains_rare']);

            if ($selectedRecord) {
                $selectedContainer['drops'] = $this->buildProbabilityModel(
                    $selectedRecord->type ?? $selectedContainer['type'],
                    $selectedRecord->contains ?? [],
                    $selectedRecord->contains_rare ?? []
                )['drops'];
            }
        }

        // Match only the selected container's drop names against current CS2 listings.
        // Variant averages are displayed as context, never used as drop EV without
        // verified wear-condition probabilities.
        $selectedDropNames = collect($selectedContainer['drops'] ?? [])
            ->pluck('name')
            ->filter()
            ->unique()
            ->values();

        $dropPriceMatches = collect();
        $usdToDkk = null;

        try {
            $usdToDkk = (float) $converter->rateToDkk('USD')['rate'];
        } catch (Throwable) {
            // Leave item prices unavailable if conversion cannot be verified.
        }

        if ($selectedDropNames->isNotEmpty() && Schema::hasTable('market_items')) {
            $dropPriceMatches = MarketItem::query()
                ->where('game', 'cs2')
                ->whereNotNull('min_price')
                ->where('min_price', '>', 0)
                ->where(function ($query) use ($selectedDropNames, $selectedContainer) {
                    $query->whereIn('market_hash_name', $selectedDropNames);

                    if (($selectedContainer['type'] ?? null) !== 'capsules') {
                        foreach ($selectedDropNames as $dropName) {
                            $prefix = $dropName . ' (';
                            $query->orWhere('market_hash_name', 'like', $prefix . '%');
                        }
                    }
                })
                ->get([
                    'market_hash_name',
                    'min_price',
                    'currency',
                    'last_updated',
                ]);
        }

        $selectedDropPriceCount = 0;
        if (isset($selectedContainer['drops'])) {
            $selectedContainer['drops'] = collect($selectedContainer['drops'])
                ->map(function ($drop) use ($dropPriceMatches, $usdToDkk, &$selectedDropPriceCount) {
                    $dropName = (string) ($drop['name'] ?? '');
                    $exactMatches = $dropPriceMatches->filter(
                        fn ($item) => (string) $item->market_hash_name === $dropName
                    );

                    $matches = $exactMatches->isNotEmpty()
                        ? $exactMatches
                        : $dropPriceMatches->filter(function ($item) use ($dropName) {
                            return str_starts_with((string) $item->market_hash_name, $dropName . ' (');
                        });

                    $pricesUsd = $matches->map(function ($item) use ($usdToDkk) {
                        $currency = strtoupper((string) $item->currency);
                        $price = (float) $item->min_price;

                        if ($currency === 'USD') {
                            return $price;
                        }

                        if ($currency === 'DKK' && $usdToDkk && $usdToDkk > 0) {
                            return $price / $usdToDkk;
                        }

                        return null;
                    })->filter(fn ($price) => $price !== null && $price > 0)->values();

                    $averagePrice = $pricesUsd->isNotEmpty()
                        ? round($pricesUsd->avg(), 2)
                        : null;

                    if ($averagePrice !== null) {
                        $selectedDropPriceCount++;
                    }

                    $latestUpdated = $matches->max('last_updated');
                    $priceFresh = $latestUpdated && $latestUpdated->gte(now()->subDay());

                    $drop['price'] = $averagePrice;
                    $drop['price_variants'] = $pricesUsd->count();
                    $drop['price_is_exact'] = $exactMatches->isNotEmpty();
                    $drop['price_fresh'] = (bool) $priceFresh;
                    $drop['price_label'] = $exactMatches->isNotEmpty()
                        ? 'Exact sticker listing'
                        : ($pricesUsd->count() > 1
                            ? 'Average listed variant price'
                            : ($pricesUsd->count() === 1 ? 'Current listing' : 'No matching listing'));

                    return $drop;
                })
                ->all();
        }

        if (
            is_array($selectedContainer) &&
            ($selectedContainer['type'] ?? null) === 'capsules' &&
            !empty($selectedContainer['opening_cost']) &&
            !empty($selectedContainer['rarity_breakdown']) &&
            !empty($selectedContainer['drops'])
        ) {
            $allStickerPricesCovered = !empty($selectedContainer['container_price_fresh'])
                && collect($selectedContainer['drops'])->every(
                fn ($drop) => ($drop['price'] ?? null) !== null
                    && !empty($drop['price_is_exact'])
                    && !empty($drop['price_fresh'])
            );

            if ($allStickerPricesCovered) {
                $dropsForValue = collect($selectedContainer['drops']);

                $selectedContainer['rarity_breakdown'] = collect($selectedContainer['rarity_breakdown'])
                    ->map(function ($tier) use ($dropsForValue) {
                        $tierDrops = $dropsForValue->where('rarity', $tier['name']);
                        $average = $tierDrops->isNotEmpty() ? (float) $tierDrops->avg('price') : null;
                        $ev = $average !== null
                            ? ((float) $tier['probability'] / 100) * $average
                            : null;

                        $tier['average_value'] = $average !== null ? round($average, 2) : null;
                        $tier['ev_per_open'] = $ev !== null ? round($ev, 4) : null;

                        return $tier;
                    })
                    ->values()
                    ->all();

                $expectedValue = collect($selectedContainer['rarity_breakdown'])
                    ->sum(fn ($tier) => (float) ($tier['ev_per_open'] ?? 0));

                $openingCost = (float) $selectedContainer['opening_cost'];
                $profitChance = $dropsForValue
                    ->filter(fn ($drop) => (float) $drop['price'] > $openingCost)
                    ->sum(fn ($drop) => (float) ($drop['probability'] ?? 0));

                if ($expectedValue > 0 && $openingCost > 0) {
                    $selectedContainer['expected_value'] = round($expectedValue, 4);
                    $selectedContainer['roi_percent'] = round((($expectedValue / $openingCost) - 1) * 100, 2);
                    $selectedContainer['profit_chance'] = round($profitChance, 4);
                    $selectedContainer['roi_status'] = 'complete';
                    $selectedContainer['roi_basis'] = 'Gross exact sticker listing prices before selling fees';
                    
                    $totalEv = $expectedValue;
                    $selectedContainer['rarity_breakdown'] = array_map(function ($tier) use ($totalEv) {
                        $tier['value_share'] = $totalEv > 0
                            ? round(((float) ($tier['ev_per_open'] ?? 0) / $totalEv) * 100, 4)
                            : null;
                        return $tier;
                    }, $selectedContainer['rarity_breakdown']);
                }
            }
        }

        if (is_array($selectedContainer) && isset($selectedContainer['drops'])) {
            $selectedContainer['drops_total'] = count($selectedContainer['drops']);
            $selectedContainer['drops'] = array_slice($selectedContainer['drops'], 0, 100);
        }

        // Keep the catalogue payload light; only the selected container sends its drop pool.
        $catalogue = $data['opportunities']->map(function ($item) {
            unset($item['drops']);
            return $item;
        })->values();

        return Inertia::render('Opening/Index', [
            'openingOpportunities' => $catalogue,
            'selectedContainer' => $selectedContainer,
            'costAssumptions' => [
                'armory_star_usd' => (float) config('opening.armory_star_usd', 0.40),
                'case_key_usd' => (float) config('opening.case_key_usd', 2.49),
            ],
            'dataStatus' => [
                'container_catalogue' => $data['catalogueReady'] ? 'complete' : 'not_connected',
                'drop_tables' => $data['catalogueReady'] ? 'tier_odds' : 'not_connected',
                'market_prices' => ($data['pricedCount'] > 0 || $selectedDropPriceCount > 0) ? 'partial' : 'not_connected',
                'price_history' => 'not_connected',
            ],
            'openingMeta' => [
                'priced_containers' => $data['pricedCount'],
                'last_catalogue_sync' => $data['lastSyncedAt'],
                'roi_enabled' => false,
                'selected_odds_available' => !empty($selectedContainer['rarity_breakdown']),
                'selected_drop_prices' => $selectedDropPriceCount,
            ],
        ]);
    }
    /**
     * Build item and rarity probabilities from the official Perfect World tier rules.
     * Each item within the same rarity tier has an equal share of that tier's odds.
     */
    private function buildProbabilityModel(string $type, array $normalDrops, array $rareDrops = []): array
    {
        $normal = collect($normalDrops)->map(function ($drop) {
            return [
                'id' => $drop['id'] ?? null,
                'name' => $drop['name'] ?? 'Unknown item',
                'rarity' => $drop['rarity'] ?? null,
                'image_url' => $drop['image_url'] ?? null,
                'is_rare' => false,
                'probability' => null,
                'price' => null,
            ];
        });

        $rare = collect($rareDrops)->map(function ($drop) {
            return [
                'id' => $drop['id'] ?? null,
                'name' => $drop['name'] ?? 'Unknown item',
                'rarity' => 'Rare special',
                'image_url' => $drop['image_url'] ?? null,
                'is_rare' => true,
                'probability' => null,
                'price' => null,
            ];
        });

        $groups = $normal->groupBy(fn ($drop) => (string) ($drop['rarity'] ?? ''));
        $tierProbabilities = [];

        if ($type === 'cases') {
            $caseOdds = [
                'Mil-Spec Grade' => 79.923,
                'Restricted' => 15.985,
                'Classified' => 3.197,
                'Covert' => 0.639,
            ];

            foreach ($caseOdds as $tier => $probability) {
                if (!$groups->has($tier) || $groups->get($tier)->isEmpty()) {
                    return [
                        'drops' => $normal->concat($rare)->values()->all(),
                        'rarity_breakdown' => [],
                    ];
                }

                $tierProbabilities[$tier] = $probability;
            }

            if ($rare->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $tierProbabilities['Rare special'] = 0.256;
            $groups->put('Rare special', $rare);
        } elseif ($type === 'capsules') {
            // Official capsule odds use one-fifth the weight for each successive rarity.
            $weights = [
                'High Grade' => 125,
                'Remarkable' => 25,
                'Exotic' => 5,
                'Extraordinary' => 1,
            ];

            $present = $groups->keys()->filter(fn ($name) => isset($weights[$name]));

            if ($present->count() !== $groups->count() || $present->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } elseif ($type === 'souvenir') {
            // Perfect World's published 5:24 Industrial/Mil-Spec ratio and 5x
            // progression for the remaining souvenir rarity tiers.
            $weights = [
                'Consumer Grade' => 120,
                'Industrial Grade' => 24,
                'Mil-Spec Grade' => 5,
                'Restricted' => 1,
                'Classified' => 0.2,
                'Covert' => 0.04,
            ];

            $present = $groups->keys()->filter(fn ($name) => isset($weights[$name]));

            if ($present->count() !== $groups->count() || $present->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } else {
            return [
                'drops' => $normal->concat($rare)->values()->all(),
                'rarity_breakdown' => [],
            ];
        }

        $breakdown = [];
        $pricedDrops = collect();

        foreach ($tierProbabilities as $tier => $probability) {
            $items = $groups->get($tier, collect());
            $count = $items->count();

            if ($count === 0) {
                continue;
            }

            $perItemProbability = $probability / $count;

            $items = $items->map(function ($drop) use ($perItemProbability, $type) {
                // Case item-level odds need the separate StatTrak roll; show tier odds only for now.
                $drop['probability'] = $type === 'cases' ? null : round($perItemProbability, 8);
                return $drop;
            });

            $groups->put($tier, $items);
            $pricedDrops = $pricedDrops->concat($items);

            $breakdown[] = [
                'name' => $tier,
                'probability' => round($probability, 6),
                'item_count' => $count,
                'average_value' => null,
                'ev_per_open' => null,
                'value_share' => null,
            ];
        }

        // Preserve the source's item order while attaching each item's tier probability.
        $probabilityById = [];
        foreach ($groups as $tierItems) {
            foreach ($tierItems as $drop) {
                $key = $drop['id'] ?: $drop['name'];
                $probabilityById[$key] = $drop['probability'] ?? null;
            }
        }

        $allDrops = $normal->concat($rare)->map(function ($drop) use ($probabilityById) {
            $key = $drop['id'] ?: $drop['name'];
            $drop['probability'] = $probabilityById[$key] ?? null;
            return $drop;
        })->values();

        return [
            'drops' => $allDrops->all(),
            'rarity_breakdown' => $breakdown,
        ];
    }

}
