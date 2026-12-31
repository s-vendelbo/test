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

        $data = Cache::remember('opening:catalogue:v1', now()->addMinutes(5), function () use ($converter) {
            if (!Schema::hasTable('opening_containers')) {
                return [
                    'opportunities' => [],
                    'catalogueReady' => false,
                    'pricedCount' => 0,
                    'lastSyncedAt' => null,
                ];
            }

            $containers = OpeningContainer::query()
                ->whereIn('type', ['cases', 'capsules', 'souvenir'])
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

            $capsuleKeyRules = config('opening.capsule_key_required', []);
            $caseKeyUsd = (float) config('opening.case_key_usd', 2.49);

            $opportunities = $containers->map(function (OpeningContainer $container) use (
                $marketItems,
                $usdToDkk,
                $capsuleKeyRules,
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

                if ($container->type === 'cases' && $containerPriceUsd !== null) {
                    $openingCost = $containerPriceUsd + $caseKeyUsd;
                    $openingCostLabel = 'Market case price + $2.49 key';
                } elseif ($container->type === 'souvenir' && $containerPriceUsd !== null) {
                    $openingCost = $containerPriceUsd;
                    $openingCostLabel = 'Package market price · no separate key';
                } elseif ($container->type === 'capsules') {
                    $ruleName = $container->market_hash_name ?: $container->name;
                    $hasKnownKeyRule = array_key_exists($ruleName, $capsuleKeyRules);

                    if ($containerPriceUsd !== null && $hasKnownKeyRule) {
                        $keyRequired = (bool) $capsuleKeyRules[$ruleName];
                        $openingCost = $containerPriceUsd + ($keyRequired ? $caseKeyUsd : 0);
                        $openingCostLabel = $keyRequired
                            ? 'Capsule market price + configured key'
                            : 'Capsule market price · no key';
                    } else {
                        $openingCostLabel = $containerPriceUsd === null
                            ? 'Capsule market price unavailable'
                            : 'Opening-key rule not verified';
                    }
                }

                $normalDrops = collect($container->contains ?? [])->map(function ($drop) {
                    return [
                        'id' => $drop['id'] ?? null,
                        'name' => $drop['name'] ?? 'Unknown item',
                        'rarity' => $drop['rarity'] ?? null,
                        'image_url' => $drop['image_url'] ?? null,
                        'is_rare' => false,
                        'price' => null,
                    ];
                });

                $rareDrops = collect($container->contains_rare ?? [])->map(function ($drop) {
                    return [
                        'id' => $drop['id'] ?? null,
                        'name' => $drop['name'] ?? 'Unknown item',
                        'rarity' => $drop['rarity'] ?? null,
                        'image_url' => $drop['image_url'] ?? null,
                        'is_rare' => true,
                        'price' => null,
                    ];
                });

                $drops = $normalDrops->concat($rareDrops)->values();

                return [
                    'id' => $container->source_id,
                    'name' => $container->name,
                    'type' => $container->type,
                    'image_url' => $container->image_url,
                    'market_hash_name' => $container->market_hash_name,
                    'container_price' => $containerPriceUsd !== null ? round($containerPriceUsd, 2) : null,
                    'opening_cost' => $openingCost !== null ? round($openingCost, 2) : null,
                    'opening_cost_label' => $openingCostLabel,
                    'drop_count' => $drops->count(),
                    'drops' => $drops->take(80)->all(),
                    'rarity_breakdown' => [],
                    'expected_value' => null,
                    'roi_percent' => null,
                    'profit_chance' => null,
                    'roi_status' => 'incomplete',
                    'price_source' => $marketItem?->source,
                    'price_updated_at' => $marketItem?->last_updated?->toDateTimeString(),
                    'drop_table_source' => 'ByMykel CS2 API · contents only',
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
                ->where(function ($query) use ($selectedDropNames) {
                    $query->whereIn('market_hash_name', $selectedDropNames);

                    foreach ($selectedDropNames as $dropName) {
                        $prefix = $dropName . ' (';
                        $query->orWhereRaw('LEFT(market_hash_name, ?) = ?', [strlen($prefix), $prefix]);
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
                    $matches = $dropPriceMatches->filter(function ($item) use ($drop) {
                        $name = (string) $item->market_hash_name;
                        $dropName = (string) ($drop['name'] ?? '');

                        return $name === $dropName || str_starts_with($name, $dropName . ' (');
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

                    $drop['price'] = $averagePrice;
                    $drop['price_variants'] = $pricesUsd->count();
                    $drop['price_label'] = $pricesUsd->count() > 1
                        ? 'Average listed variant price'
                        : ($pricesUsd->count() === 1 ? 'Current listing' : 'No matching listing');

                    return $drop;
                })
                ->all();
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
                'drop_tables' => $data['catalogueReady'] ? 'contents_only' : 'not_connected',
                'market_prices' => ($data['pricedCount'] > 0 || $selectedDropPriceCount > 0) ? 'partial' : 'not_connected',
                'price_history' => 'not_connected',
            ],
            'openingMeta' => [
                'priced_containers' => $data['pricedCount'],
                'last_catalogue_sync' => $data['lastSyncedAt'],
                'roi_enabled' => false,\n                'selected_drop_prices' => $selectedDropPriceCount,
            ],
        ]);
    }
}
