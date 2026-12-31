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
                    'opportunities' => collect(),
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
                        ->where('source', 'Skinport')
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
            $capsuleKeyUsd = (float) config('opening.capsule_key_usd', 0.99);
            $armoryStarUsd = (float) config('opening.armory_star_usd', 0.40);

            $opportunities = $containers->map(function (OpeningContainer $container) use (
                $marketItems,
                $usdToDkk,
                $capsulesRequiringKey,
                $caseKeyUsd,
                $capsuleKeyUsd,
                $armoryStarUsd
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

                    if ($starsRequired > 0) {
                        $openingCost = $starsRequired * $armoryStarUsd;
                        $openingCostLabel = $starsRequired . ' Stars x $' . number_format($armoryStarUsd, 2) . ' per Star';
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
                        $openingCost = $containerPriceUsd + ($keyRequired ? $capsuleKeyUsd : 0);
                        $openingCostLabel = $keyRequired
                            ? 'Capsule market price + $0.99 capsule key'
                            : 'Capsule market price · no key';
                    } else {
                        $openingCostLabel = 'Capsule market price unavailable';
                    }
                }

                $probabilityModel = $this->buildProbabilityModel(
                    $container->type,
                    $container->contains ?? [],
                    $container->contains_rare ?? [],
                    $container->name
                );

                return [
                    'id' => $container->source_id,
                    'name' => $container->name,
                    'description' => $container->description,
                    'is_discontinued' => $this->descriptionConfirmsDiscontinued($container->description),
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
                    'ask_above_cost_chance' => null,
                    'roi_status' => 'incomplete',
                    'price_source' => $marketItem?->source,
                    'price_updated_at' => $marketItem?->last_updated?->toDateTimeString(),
                    'container_price_fresh' => (bool) ($marketItem?->last_updated?->gte(now()->subDay()) ?? false),
                    'drop_table_source' => 'ByMykel CS2 API · listed contents',
                    'probability_source' => $probabilityModel['probability_source'],
                    'probability_label' => $probabilityModel['probability_label'],
                    'probability_status' => $probabilityModel['probability_status'],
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

        // The catalogue is the Opening landing page. Detailed probability and
        // market-price analysis is loaded only after a container is selected.
        $routeContainer = request()->query('container');
        if (!$routeContainer) {
            $catalogue = $data['opportunities']->map(function ($item) {
                unset($item['drops']);
                return $item;
            })->values();

            $catalogue = $this->attachCatalogueWideRoi($catalogue, $converter);

            return Inertia::render('Opening/Hub', [
                'openingOpportunities' => $catalogue,
                'openingMeta' => [
                    'priced_containers' => $data['pricedCount'],
                    'last_catalogue_sync' => $data['lastSyncedAt'],
                ],
                'dataStatus' => [
                    'container_catalogue' => $data['catalogueReady'] ? 'complete' : 'not_connected',
                    'market_prices' => $data['pricedCount'] > 0 ? 'partial' : 'not_connected',
                ],
            ]);
        }

        $selectedId = (string) $routeContainer;
        $selectedContainer = $data['opportunities']->firstWhere('id', $selectedId);
        abort_unless(is_array($selectedContainer), 404);

        // Load the full drop pool only for the selected container to keep the cached
        // catalogue and the initial Inertia payload small.
        if (is_array($selectedContainer)) {
            $selectedRecord = OpeningContainer::query()
                ->where('source_id', $selectedContainer['id'])
                ->first(['source_id', 'name', 'type', 'contains', 'contains_rare']);

            if ($selectedRecord) {
                $selectedModel = $this->buildProbabilityModel(
                    $selectedRecord->type,
                    $selectedRecord->contains ?? [],
                    $selectedRecord->contains_rare ?? [],
                    $selectedRecord->name
                );

                $selectedContainer['drops'] = $selectedModel['drops'];
                $selectedContainer['rarity_breakdown'] = $selectedModel['rarity_breakdown'];
            }
        }

        $selectedContainer['roi_reason'] = $selectedContainer['roi_reason']
            ?? 'ROI is withheld until the probability model, opening cost and every possible outcome price are verified.';

        // Build exact market-name candidates for every case wear and StatTrak outcome.
        // Never borrow a price from another wear, StatTrak state, or an approximate match.
        $selectedDrops = collect($selectedContainer['drops'] ?? []);
        $candidateNames = collect();

        foreach ($selectedDrops as $drop) {
            $baseName = (string) ($drop['market_name'] ?? $drop['name'] ?? '');

            if ($baseName === '') {
                continue;
            }

            if (in_array(($selectedContainer['type'] ?? null), ['cases', 'souvenir'], true)) {
                foreach (array_keys($drop['wear_probabilities'] ?? []) as $wear) {
                    if (($drop['wear_probabilities'][$wear] ?? 0) <= 0) {
                        continue;
                    }

                    $wearSuffix = $wear === 'No wear' ? '' : ' (' . $wear . ')';

                    if (($selectedContainer['type'] ?? null) === 'souvenir') {
                        $candidateNames->push($this->toSouvenirMarketName($baseName) . $wearSuffix);
                    } else {
                        $candidateNames->push($baseName . $wearSuffix);

                        if (!empty($drop['stattrak_eligible'])) {
                            $candidateNames->push($this->toStatTrakMarketName($baseName) . $wearSuffix);
                        }
                    }
                }
            } else {
                $candidateNames->push($baseName);
            }
        }

        $candidateNames = $candidateNames->filter()->unique()->values();
        $dropPriceMatches = collect();
        $usdToDkk = null;

        try {
            $usdToDkk = (float) $converter->rateToDkk('USD')['rate'];
        } catch (Throwable) {
            // Leave item prices unavailable if conversion cannot be verified.
        }

        if ($candidateNames->isNotEmpty() && Schema::hasTable('market_items')) {
            $dropPriceMatches = MarketItem::query()
                ->where('game', 'cs2')
                ->where('source', 'Skinport')
                ->whereIn('market_hash_name', $candidateNames)
                ->whereNotNull('min_price')
                ->where('min_price', '>', 0)
                ->get([
                    'market_hash_name',
                    'min_price',
                    'currency',
                    'last_updated',
                    'source',
                ])
                ->keyBy('market_hash_name');
        }

        $selectedDropPriceCount = 0;
        $caseOutcomeStats = [
            'total' => 0,
            'priced' => 0,
            'fresh' => 0,
            'drops_total' => count($selectedDrops),
            'wear_models' => 0,
        ];

        if (isset($selectedContainer['drops'])) {
            $selectedContainer['drops'] = collect($selectedContainer['drops'])
                ->map(function ($drop) use ($dropPriceMatches, $usdToDkk, &$selectedDropPriceCount, &$caseOutcomeStats, $selectedContainer) {
                    $baseName = (string) ($drop['market_name'] ?? $drop['name'] ?? '');
                    $outcomes = [];
                    $observedPrices = [];

                    if (in_array(($selectedContainer['type'] ?? null), ['cases', 'souvenir'], true)) {
                        $isSouvenir = ($selectedContainer['type'] ?? null) === 'souvenir';
                        $wearProbabilities = $drop['wear_probabilities'] ?? null;
                        $normalProbability = $isSouvenir
                            ? (float) ($drop['probability'] ?? 0)
                            : (float) ($drop['normal_probability'] ?? 0);
                        $statTrakProbability = (float) ($drop['stattrak_probability'] ?? 0);

                        if (is_array($wearProbabilities)) {
                            $caseOutcomeStats['wear_models']++;
                            foreach ($wearProbabilities as $wear => $wearChance) {
                                $wearChance = (float) $wearChance;

                                if ($wearChance <= 0) {
                                    continue;
                                }

                                $variants = [
                                    [
                                        'stattrak' => false,
                                        'probability' => $normalProbability * ($wearChance / 100),
                                        'market_name' => ($isSouvenir ? $this->toSouvenirMarketName($baseName) : $baseName)
                                            . ($wear === 'No wear' ? '' : ' (' . $wear . ')'),
                                    ],
                                ];

                                if (!$isSouvenir && !empty($drop['stattrak_eligible'])) {
                                    $variants[] = [
                                        'stattrak' => true,
                                        'probability' => $statTrakProbability * ($wearChance / 100),
                                        'market_name' => $this->toStatTrakMarketName($baseName)
                                            . ($wear === 'No wear' ? '' : ' (' . $wear . ')'),
                                    ];
                                }

                                foreach ($variants as $variant) {
                                    if ($variant['probability'] <= 0) {
                                        continue;
                                    }

                                    $caseOutcomeStats['total']++;
                                    $quote = $dropPriceMatches->get($variant['market_name']);
                                    $priceUsd = null;

                                    if ($quote && is_numeric($quote->min_price) && (float) $quote->min_price > 0) {
                                        $currency = strtoupper((string) $quote->currency);
                                        $rawPrice = (float) $quote->min_price;

                                        if ($currency === 'USD') {
                                            $priceUsd = $rawPrice;
                                        } elseif ($currency === 'DKK' && $usdToDkk && $usdToDkk > 0) {
                                            $priceUsd = $rawPrice / $usdToDkk;
                                        }
                                    }

                                    $fresh = $quote?->last_updated?->gte(now()->subDay()) ?? false;

                                    if ($priceUsd !== null) {
                                        $caseOutcomeStats['priced']++;
                                        $observedPrices[] = $priceUsd;
                                    }

                                    if ($priceUsd !== null && $fresh) {
                                        $caseOutcomeStats['fresh']++;
                                    }

                                                    $netEstimate = $priceUsd !== null ? $this->skinportNetProceeds($priceUsd) : null;

                                    $outcomes[] = [
                                        'wear' => $wear,
                                        'stattrak' => $variant['stattrak'],
                                        'market_name' => $variant['market_name'],
                                        'probability' => round($variant['probability'], 8),
                                        'price' => $priceUsd !== null ? round($priceUsd, 2) : null,
                                        'estimated_net_price' => $netEstimate['net'] ?? null,
                                        'estimated_seller_fee' => $netEstimate['fee'] ?? null,
                                        'seller_fee_percent' => $netEstimate['rate_percent'] ?? null,
                                        'price_fresh' => (bool) $fresh,
                                        'price_source' => $quote?->source,
                                        'price_updated_at' => $quote?->last_updated?->toDateTimeString(),
                                    ];
                                }
                            }
                        }
                    } else {
                        $quote = $dropPriceMatches->get($baseName);
                        $priceUsd = null;

                        if ($quote && is_numeric($quote->min_price) && (float) $quote->min_price > 0) {
                            $currency = strtoupper((string) $quote->currency);
                            $rawPrice = (float) $quote->min_price;

                            if ($currency === 'USD') {
                                $priceUsd = $rawPrice;
                            } elseif ($currency === 'DKK' && $usdToDkk && $usdToDkk > 0) {
                                $priceUsd = $rawPrice / $usdToDkk;
                            }
                        }

                        $fresh = $quote?->last_updated?->gte(now()->subDay()) ?? false;
                        $netEstimate = $priceUsd !== null ? $this->skinportNetProceeds($priceUsd) : null;
                        $drop['price'] = $priceUsd !== null ? round($priceUsd, 2) : null;
                        $drop['estimated_net_price'] = $netEstimate['net'] ?? null;
                        $drop['estimated_seller_fee'] = $netEstimate['fee'] ?? null;
                        $drop['seller_fee_percent'] = $netEstimate['rate_percent'] ?? null;
                        $drop['price_is_exact'] = $priceUsd !== null;
                        $drop['price_fresh'] = (bool) $fresh;
                        $drop['price_source'] = $quote?->source;
                        $drop['price_updated_at'] = $quote?->last_updated?->toDateTimeString();

                        if ($priceUsd !== null) {
                            $selectedDropPriceCount++;
                        }

                        return $drop;
                    }

                    $selectedDropPriceCount += count($observedPrices) > 0 ? 1 : 0;
                    $drop['outcomes'] = $outcomes;
                    $drop['price'] = null;
                    $drop['price_min'] = count($observedPrices) ? round(min($observedPrices), 2) : null;
                    $drop['price_max'] = count($observedPrices) ? round(max($observedPrices), 2) : null;
                    $drop['price_variants'] = count($observedPrices);
                    $drop['price_is_exact'] = false;
                    $drop['price_fresh'] = count($outcomes) > 0
                        && collect($outcomes)->every(fn ($outcome) => $outcome['price'] !== null && $outcome['price_fresh']);

                    return $drop;
                })
                ->all();
        }

        if (is_array($selectedContainer) && in_array(($selectedContainer['type'] ?? null), ['cases', 'souvenir'], true)) {
            $coverageKey = ($selectedContainer['type'] ?? null) === 'souvenir'
                ? 'souvenir_outcome_coverage'
                : 'case_outcome_coverage';
            $selectedContainer[$coverageKey] = [
                'total' => $caseOutcomeStats['total'],
                'priced' => $caseOutcomeStats['priced'],
                'fresh' => $caseOutcomeStats['fresh'],
                'drops_total' => $caseOutcomeStats['drops_total'],
                'wear_models' => $caseOutcomeStats['wear_models'],
                'percent' => $caseOutcomeStats['total'] > 0
                    ? round(($caseOutcomeStats['fresh'] / $caseOutcomeStats['total']) * 100, 2)
                    : 0,
            ];
        }

        // Case and supported souvenir EV use exact wear-specific market outcomes.
        // Every possible outcome must have a fresh quote; no missing outcome is imputed.
        if (
            is_array($selectedContainer) &&
            in_array(($selectedContainer['type'] ?? null), ['cases', 'souvenir'], true) &&
            !empty($selectedContainer['opening_cost']) &&
            !empty($selectedContainer['container_price_fresh']) &&
            !empty($selectedContainer['drops'])
        ) {
            $caseOutcomes = collect($selectedContainer['drops'])->flatMap(
                fn ($drop) => $drop['outcomes'] ?? []
            );
            $caseProbabilityTotal = $caseOutcomes->sum(fn ($outcome) => (float) ($outcome['probability'] ?? 0));
            $selectedContainer['outcome_probability_coverage'] = [
                'percent' => round($caseProbabilityTotal, 4),
                'complete' => $caseOutcomes->isNotEmpty() && abs($caseProbabilityTotal - 100) <= 0.25,
                'outcomes' => $caseOutcomes->count(),
            ];
            $allOutcomesPriced = $caseOutcomes->isNotEmpty()
                && $caseOutcomes->every(fn ($outcome) => is_numeric($outcome['price'] ?? null)
                    && !empty($outcome['price_fresh'])
                    && is_numeric($outcome['estimated_net_price'] ?? null));

            $allCaseWearModelsAvailable = collect($selectedContainer['drops'])->every(
                fn ($drop) => in_array(($drop['wear_model_status'] ?? null), ['estimated', 'not_required'], true)
            );
            $caseProbabilityComplete = $selectedContainer['outcome_probability_coverage']['complete'];

            if ($allOutcomesPriced && $allCaseWearModelsAvailable && $caseProbabilityComplete) {
                $expectedValue = $caseOutcomes->sum(
                    fn ($outcome) => ((float) $outcome['probability'] / 100) * (float) $outcome['price']
                );
                $openingCost = (float) $selectedContainer['opening_cost'];
                $profitChance = $caseOutcomes
                    ->filter(fn ($outcome) => (float) $outcome['price'] > $openingCost)
                    ->sum(fn ($outcome) => (float) $outcome['probability']);

                if ($expectedValue > 0 && $openingCost > 0) {
                    $selectedContainer['expected_value'] = round($expectedValue, 4);
                    $selectedContainer['roi_percent'] = round((($expectedValue / $openingCost) - 1) * 100, 2);
                    $selectedContainer['ask_above_cost_chance'] = round($profitChance, 4);

                    $expectedNetValue = $caseOutcomes->sum(
                        fn ($outcome) => ((float) $outcome['probability'] / 100) * (float) $outcome['estimated_net_price']
                    );
                    $netProfitChance = $caseOutcomes
                        ->filter(fn ($outcome) => (float) $outcome['estimated_net_price'] > $openingCost)
                        ->sum(fn ($outcome) => (float) $outcome['probability']);
                    $selectedContainer['expected_net_value'] = round($expectedNetValue, 4);
                    $selectedContainer['net_profit_loss'] = round($expectedNetValue - $openingCost, 4);
                    $selectedContainer['net_roi_percent'] = round((($expectedNetValue / $openingCost) - 1) * 100, 2);
                    $selectedContainer['net_profit_chance'] = round($netProfitChance, 4);
                    $selectedContainer['roi_status'] = 'complete';
                    $selectedContainer['roi_basis'] = ($selectedContainer['type'] ?? null) === 'souvenir'
                        ? 'Souvenir listing-value ROI uses exact Souvenir wear listings and the package-specific published rarity table. The separate net estimate applies Skinport public seller fees. Wear probabilities use an estimated community float model; sticker premium is not separately modelled.'
                        : 'Listing-value ROI uses probability-weighted Skinport lowest asking prices before fees. The separate net estimate applies the public seller fee to each exact normal and StatTrak wear outcome; it is not guaranteed sale proceeds. Wear probabilities are community estimates.';
                    $selectedContainer['expected_loss'] = round($openingCost - $expectedValue, 4);
                }
            } elseif (!$caseProbabilityComplete) {
                $selectedContainer['roi_reason'] = 'The outcome probabilities cover '
                    . number_format($caseProbabilityTotal, 4) . '% rather than a complete 100% opening.';
            } elseif (!$allCaseWearModelsAvailable) {
                $selectedContainer['roi_reason'] = 'One or more possible rewards have no supported wear-probability model.';
            } else {
                $selectedContainer['roi_reason'] = 'Every possible wear and StatTrak outcome needs a fresh exact Skinport quote.';
            }
        }

        // Exact-price pools (stickers and charms) can produce gross EV when every
        // possible drop and the opening cost have a fresh market price.
        if (
            is_array($selectedContainer) &&
            in_array(($selectedContainer['type'] ?? null), ['capsules', 'armory'], true) &&
            !empty($selectedContainer['opening_cost']) &&
            !empty($selectedContainer['rarity_breakdown']) &&
            !empty($selectedContainer['drops'])
        ) {
            $containerCostIsFresh = ($selectedContainer['type'] ?? null) === 'armory'
                || !empty($selectedContainer['container_price_fresh']);

            // Armory weapon skins have wear-condition variants; only sticker and charm
            // pools are eligible for this exact-price calculation until wear odds are modelled.
            $armoryPoolHasNoWearVariants = ($selectedContainer['type'] ?? null) !== 'armory'
                || collect($selectedContainer['drops'])->every(
                    fn ($drop) => in_array($drop['rarity'] ?? null, ['High Grade', 'Remarkable', 'Exotic', 'Extraordinary'], true)
                );

            $exactDrops = collect($selectedContainer['drops']);
            $dropProbabilityTotal = $exactDrops->sum(fn ($drop) => (float) ($drop['probability'] ?? 0));
            $selectedContainer['outcome_probability_coverage'] = [
                'percent' => round($dropProbabilityTotal, 4),
                'complete' => $exactDrops->isNotEmpty() && abs($dropProbabilityTotal - 100) <= 0.25,
                'outcomes' => $exactDrops->count(),
            ];
            $dropProbabilityComplete = $selectedContainer['outcome_probability_coverage']['complete'];

            $allExactDropPricesCovered = $containerCostIsFresh
                && $armoryPoolHasNoWearVariants
                && $dropProbabilityComplete
                && $exactDrops->every(
                    fn ($drop) => is_numeric($drop['price'] ?? null)
                        && is_numeric($drop['estimated_net_price'] ?? null)
                        && !empty($drop['price_is_exact'])
                        && !empty($drop['price_fresh'])
                );

            if ($allExactDropPricesCovered) {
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
                    $selectedContainer['ask_above_cost_chance'] = round($profitChance, 4);

                    $expectedNetValue = $dropsForValue->sum(
                        fn ($drop) => ((float) ($drop['probability'] ?? 0) / 100) * (float) $drop['estimated_net_price']
                    );
                    $netProfitChance = $dropsForValue
                        ->filter(fn ($drop) => (float) $drop['estimated_net_price'] > $openingCost)
                        ->sum(fn ($drop) => (float) ($drop['probability'] ?? 0));
                    $selectedContainer['expected_net_value'] = round($expectedNetValue, 4);
                    $selectedContainer['net_profit_loss'] = round($expectedNetValue - $openingCost, 4);
                    $selectedContainer['net_roi_percent'] = round((($expectedNetValue / $openingCost) - 1) * 100, 2);
                    $selectedContainer['net_profit_chance'] = round($netProfitChance, 4);
                    $selectedContainer['roi_status'] = 'complete';
                    $selectedContainer['roi_basis'] = ($selectedContainer['type'] ?? null) === 'armory'
                        ? 'Listing-value ROI uses probability-weighted Skinport lowest asking prices before fees. The separate net estimate applies the public seller fee to each outcome; it is not guaranteed sale proceeds.'
                        : 'Listing-value ROI uses probability-weighted Skinport lowest asking prices before fees. The separate net estimate applies the public seller fee to each outcome; it is not guaranteed sale proceeds.';

                    $totalEv = $expectedValue;
                    $selectedContainer['rarity_breakdown'] = array_map(function ($tier) use ($totalEv) {
                        $tier['value_share'] = $totalEv > 0
                            ? round(((float) ($tier['ev_per_open'] ?? 0) / $totalEv) * 100, 4)
                            : null;
                        return $tier;
                    }, $selectedContainer['rarity_breakdown']);
                }
            } elseif (!$dropProbabilityComplete) {
                $selectedContainer['roi_reason'] = 'The outcome probabilities cover '
                    . number_format($dropProbabilityTotal, 4) . '% rather than a complete 100% opening.';
            } elseif (!$containerCostIsFresh) {
                $selectedContainer['roi_reason'] = 'The container quote is missing or older than 24 hours.';
            } elseif (!$armoryPoolHasNoWearVariants) {
                $selectedContainer['roi_reason'] = 'Armory weapon outcomes need wear-specific pricing and probabilities.';
            } else {
                $selectedContainer['roi_reason'] = 'Every possible reward needs a fresh exact Skinport quote.';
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
                'capsule_key_usd' => (float) config('opening.capsule_key_usd', 0.99),
            ],
            'feeAssumptions' => [
                'standard_fee_percent' => (float) config('opening.skinport_standard_fee', 0.08) * 100,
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
                'roi_enabled' => is_array($selectedContainer) && ($selectedContainer['roi_status'] ?? null) === 'complete',
                'selected_odds_available' => !empty($selectedContainer['rarity_breakdown']),
                'selected_drop_prices' => $selectedDropPriceCount,
            ],
        ]);
    }

    /**
     * Calculate comparable catalogue-wide ROI using the same probability,
     * exact market-name, freshness and Skinport fee rules as the detail view.
     * Results are cached because this intentionally covers the entire catalogue.
     */
    private function attachCatalogueWideRoi($catalogue, CurrencyConverter $converter)
    {
        return Cache::remember('opening:catalogue:roi:v2', now()->addMinutes(10), function () use ($catalogue, $converter) {
            if (!Schema::hasTable('market_items') || !Schema::hasTable('opening_containers')) {
                return $catalogue;
            }

            $records = OpeningContainer::query()
                ->whereIn('type', ['armory', 'cases', 'capsules', 'souvenir'])
                ->get(['source_id', 'name', 'type', 'contains', 'contains_rare']);

            $models = [];
            $candidateNames = collect();

            foreach ($records as $record) {
                $model = $this->buildProbabilityModel(
                    $record->type,
                    $record->contains ?? [],
                    $record->contains_rare ?? [],
                    $record->name
                );
                $models[(string) $record->source_id] = [
                    'record' => $record,
                    'model' => $model,
                ];

                if (($model['probability_status'] ?? 'unavailable') === 'unavailable' || empty($model['rarity_breakdown'])) {
                    continue;
                }

                foreach ($model['drops'] as $drop) {
                    $base = (string) ($drop['market_name'] ?? $drop['name'] ?? '');
                    if ($base === '') {
                        continue;
                    }

                    if (in_array($record->type, ['cases', 'souvenir'], true)) {
                        foreach (($drop['wear_probabilities'] ?? []) as $wear => $chance) {
                            if ((float) $chance <= 0) {
                                continue;
                            }

                            $suffix = $wear === 'No wear' ? '' : ' (' . $wear . ')';
                            $prefix = $record->type === 'souvenir'
                                ? $this->toSouvenirMarketName($base)
                                : $base;
                            $candidateNames->push($prefix . $suffix);

                            if ($record->type === 'cases' && !empty($drop['stattrak_eligible'])) {
                                $candidateNames->push($this->toStatTrakMarketName($base) . $suffix);
                            }
                        }
                    } else {
                        $candidateNames->push($base);
                    }
                }
            }

            $candidateNames = $candidateNames->filter()->unique()->values();
            $quotes = collect();
            foreach ($candidateNames->chunk(500) as $nameBatch) {
                $batchQuotes = MarketItem::query()
                    ->where('game', 'cs2')
                    ->where('source', 'Skinport')
                    ->whereIn('market_hash_name', $nameBatch->all())
                    ->whereNotNull('min_price')
                    ->where('min_price', '>', 0)
                    ->get(['market_hash_name', 'min_price', 'currency', 'last_updated'])
                    ->keyBy('market_hash_name');

                $quotes = $quotes->union($batchQuotes);
            }

            $usdToDkk = null;
            try {
                $usdToDkk = (float) $converter->rateToDkk('USD')['rate'];
            } catch (Throwable) {
                // DKK-denominated quotes remain unavailable without a verified rate.
            }

            $now = now();
            $opportunityById = $catalogue->keyBy(fn ($item) => (string) $item['id']);

            foreach ($models as $sourceId => $entry) {
                if (!$opportunityById->has($sourceId)) {
                    continue;
                }

                $item = $opportunityById->get($sourceId);
                $record = $entry['record'];
                $model = $entry['model'];
                $item['roi_status'] = 'incomplete';
                $item['roi_reason'] = 'Complete fresh prices are not available for every possible outcome.';

                if (
                    ($model['probability_status'] ?? 'unavailable') === 'unavailable'
                    || empty($model['rarity_breakdown'])
                    || !is_numeric($item['opening_cost'] ?? null)
                    || (float) $item['opening_cost'] <= 0
                ) {
                    $opportunityById->put($sourceId, $item);
                    continue;
                }

                $isVariantPool = in_array($record->type, ['cases', 'souvenir'], true);
                if ($record->type === 'armory' && collect($model['drops'])->contains(
                    fn ($drop) => !in_array($drop['rarity'] ?? null, ['High Grade', 'Remarkable', 'Exotic', 'Extraordinary'], true)
                )) {
                    $item['roi_reason'] = 'Armory weapon outcomes need wear-specific pricing; this pool is not eligible for exact ROI yet.';
                    $opportunityById->put($sourceId, $item);
                    continue;
                }

                $outcomes = [];
                $complete = true;
                $wearModelsAvailable = true;
                $missingQuoteCount = 0;
                $staleQuoteCount = 0;
                $unsupportedCurrencyCount = 0;

                foreach ($model['drops'] as $drop) {
                    $base = (string) ($drop['market_name'] ?? $drop['name'] ?? '');
                    $variants = [];

                    if ($isVariantPool) {
                        if (!is_array($drop['wear_probabilities'] ?? null)
                            || !in_array(($drop['wear_model_status'] ?? null), ['estimated', 'not_required'], true)) {
                            $wearModelsAvailable = false;
                            $complete = false;
                            break;
                        }

                        $isSouvenir = $record->type === 'souvenir';
                        $normalProbability = $isSouvenir
                            ? (float) ($drop['probability'] ?? 0)
                            : (float) ($drop['normal_probability'] ?? 0);
                        $statTrakProbability = (float) ($drop['stattrak_probability'] ?? 0);

                        foreach ($drop['wear_probabilities'] as $wear => $wearChance) {
                            $suffix = $wear === 'No wear' ? '' : ' (' . $wear . ')';
                            $variants[] = [
                                'name' => ($isSouvenir ? $this->toSouvenirMarketName($base) : $base) . $suffix,
                                'probability' => $normalProbability * ((float) $wearChance / 100),
                            ];

                            if (!$isSouvenir && !empty($drop['stattrak_eligible'])) {
                                $variants[] = [
                                    'name' => $this->toStatTrakMarketName($base) . $suffix,
                                    'probability' => $statTrakProbability * ((float) $wearChance / 100),
                                ];
                            }
                        }
                    } else {
                        $variants[] = [
                            'name' => $base,
                            'probability' => (float) ($drop['probability'] ?? 0),
                        ];
                    }

                    foreach ($variants as $variant) {
                        if ($variant['probability'] <= 0) {
                            continue;
                        }

                        $quote = $quotes->get($variant['name']);
                        $price = null;
                        if ($quote) {
                            $raw = (float) $quote->min_price;
                            $currency = strtoupper((string) $quote->currency);
                            if ($currency === 'USD') {
                                $price = $raw;
                            } elseif ($currency === 'DKK' && $usdToDkk && $usdToDkk > 0) {
                                $price = $raw / $usdToDkk;
                            }
                        }

                        $fresh = $quote?->last_updated?->gte($now->copy()->subDay()) ?? false;
                        if ($quote === null) {
                            $missingQuoteCount++;
                            $complete = false;
                            continue;
                        }
                        if ($price === null) {
                            $unsupportedCurrencyCount++;
                            $complete = false;
                            continue;
                        }
                        if (!$fresh) {
                            $staleQuoteCount++;
                            $complete = false;
                            continue;
                        }

                        $net = $this->skinportNetProceeds($price)['net'];
                        $outcomes[] = [
                            'probability' => $variant['probability'],
                            'price' => $price,
                            'net' => $net,
                        ];
                    }
                }

                $containerFresh = $record->type === 'armory' || !empty($item['container_price_fresh']);
                if (!$complete || !$containerFresh || empty($outcomes) || !$wearModelsAvailable) {
                    $item['roi_reason'] = !$containerFresh
                        ? 'The container quote is missing or older than 24 hours.'
                        : ($missingQuoteCount > 0
                            ? "{$missingQuoteCount} possible outcome(s) have no exact Skinport quote."
                            : ($unsupportedCurrencyCount > 0
                                ? "{$unsupportedCurrencyCount} quote(s) use a currency that cannot currently be converted to USD."
                                : ($staleQuoteCount > 0
                                    ? "{$staleQuoteCount} possible outcome quote(s) are older than 24 hours."
                                    : 'The probability model or outcome coverage is incomplete.')));
                    $opportunityById->put($sourceId, $item);
                    continue;
                }

                $totalProbability = array_sum(array_column($outcomes, 'probability'));
                if ($totalProbability <= 0 || abs($totalProbability - 100) > 0.25) {
                    $item['roi_reason'] = 'Outcome probabilities do not cover a complete opening.';
                    $opportunityById->put($sourceId, $item);
                    continue;
                }

                $expectedGross = 0.0;
                $expectedNet = 0.0;
                $grossBreakEven = 0.0;
                $netBreakEven = 0.0;
                foreach ($outcomes as $outcome) {
                    $chance = $outcome['probability'] / 100;
                    $expectedGross += $chance * $outcome['price'];
                    $expectedNet += $chance * $outcome['net'];
                    if ($outcome['price'] > (float) $item['opening_cost']) {
                        $grossBreakEven += $outcome['probability'];
                    }
                    if ($outcome['net'] > (float) $item['opening_cost']) {
                        $netBreakEven += $outcome['probability'];
                    }
                }

                $cost = (float) $item['opening_cost'];
                $item['expected_value'] = round($expectedGross, 4);
                $item['expected_net_value'] = round($expectedNet, 4);
                $item['roi_percent'] = round((($expectedGross / $cost) - 1) * 100, 2);
                $item['net_roi_percent'] = round((($expectedNet / $cost) - 1) * 100, 2);
                $item['ask_above_cost_chance'] = round($grossBreakEven, 4);
                $item['net_profit_chance'] = round($netBreakEven, 4);
                $item['roi_status'] = 'complete';
                $item['roi_reason'] = null;
                $item['roi_coverage'] = [
                    'priced' => count($outcomes),
                    'probability_percent' => round($totalProbability, 4),
                ];
                $opportunityById->put($sourceId, $item);
            }

            return $catalogue->map(fn ($item) => $opportunityById->get((string) $item['id'], $item))->values();
        });
    }

    private function descriptionConfirmsDiscontinued(?string $description): bool
    {
        if (!$description) {
            return false;
        }

        return (bool) preg_match(
            '/\\b(discontinued|no longer available|no longer obtainable|retired from the game)\\b/i',
            strip_tags($description)
        );
    }

    /**
     * Build item and rarity probabilities using category-specific published or
     * estimated rules. Equal item chance within a rarity tier is an explicit assumption.
     */
    private function buildProbabilityModel(string $type, array $normalDrops, array $rareDrops = [], ?string $containerName = null): array
    {
        // Keep each container's probability model tied to its actual rarity pool.
        $probabilityMeta = match ($type) {
            'cases' => [
                'probability_label' => 'Published case odds',
                'probability_source' => 'Perfect World probability disclosure · weapon cases',
                'probability_status' => 'published',
            ],
            'capsules' => [
                'probability_label' => 'Estimated capsule odds',
                'probability_source' => 'Community 1:5 rarity progression · equal item chance within rarity assumed',
                'probability_status' => 'estimated',
            ],
            'souvenir' => [
                'probability_label' => 'Published souvenir odds',
                'probability_source' => 'Perfect World disclosure · exact package rarity-set table',
                'probability_status' => 'published',
            ],
            'armory' => [
                'probability_label' => 'Estimated Armory odds',
                'probability_source' => 'Community 1:5 rarity progression · equal item chance within rarity assumed',
                'probability_status' => 'estimated',
            ],
            default => [
                'probability_label' => 'Odds unavailable',
                'probability_source' => 'No probability model configured',
                'probability_status' => 'unavailable',
            ],
        };

        if (
            $type === 'souvenir' &&
            in_array($containerName, config('opening.souvenir_odds_excluded', []), true)
        ) {
            return [
                'drops' => collect($normalDrops)->map(fn ($drop) => [
                    'id' => $drop['id'] ?? null,
                    'name' => $drop['name'] ?? 'Unknown item',
                    'market_name' => $drop['market_name'] ?? $drop['name'] ?? null,
                    'rarity' => $drop['rarity'] ?? null,
                    'image_url' => $drop['image_url'] ?? null,
                    'is_rare' => false,
                    'float_min' => $drop['float_min'] ?? null,
                    'float_max' => $drop['float_max'] ?? null,
                    'wearless' => (bool) ($drop['wearless'] ?? false),
                    'stattrak' => false,
                    'souvenir' => true,
                    'probability' => null,
                    'price' => null,
                ])->all(),
                'rarity_breakdown' => [],
                'probability_label' => 'Odds unavailable',
                'probability_source' => 'Multiple source collections · item selection rule not verified',
                'probability_status' => 'unavailable',
            ];
        }

        $normal = collect($normalDrops)->map(function ($drop) {
            return [
                'id' => $drop['id'] ?? null,
                'name' => $drop['name'] ?? 'Unknown item',
                'market_name' => $drop['market_name'] ?? $drop['name'] ?? null,
                'rarity' => $drop['rarity'] ?? null,
                'image_url' => $drop['image_url'] ?? null,
                'is_rare' => false,
                'float_min' => isset($drop['float_min']) && is_numeric($drop['float_min']) ? (float) $drop['float_min'] : null,
                'float_max' => isset($drop['float_max']) && is_numeric($drop['float_max']) ? (float) $drop['float_max'] : null,
                'wearless' => (bool) ($drop['wearless'] ?? false),
                'stattrak' => (bool) ($drop['stattrak'] ?? false),
                'souvenir' => (bool) ($drop['souvenir'] ?? false),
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
                'float_min' => isset($drop['float_min']) && is_numeric($drop['float_min']) ? (float) $drop['float_min'] : null,
                'float_max' => isset($drop['float_max']) && is_numeric($drop['float_max']) ? (float) $drop['float_max'] : null,
                'stattrak' => (bool) ($drop['stattrak'] ?? false),
                'souvenir' => (bool) ($drop['souvenir'] ?? false),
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
                    ...$probabilityMeta,
                    ];
                }

                $tierProbabilities[$tier] = $probability;
            }

            if ($rare->isEmpty()) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                    ...$probabilityMeta,
                ];
            }

            $tierProbabilities['Rare special'] = 0.256;
            $groups->put('Rare special', $rare);
        } elseif ($type === 'armory') {
            // Armory uses the estimated community 1:5 rarity progression.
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
                    ...$probabilityMeta,
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } elseif ($type === 'capsules') {
            // Capsule odds are estimated with the community 1:5 rarity progression.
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
                    ...$probabilityMeta,
                ];
            }

            $totalWeight = $present->sum(fn ($name) => $weights[$name]);

            foreach ($present as $tier) {
                $tierProbabilities[$tier] = ($weights[$tier] / $totalWeight) * 100;
            }
        } elseif ($type === 'souvenir') {
            // Perfect World's disclosure publishes separate tables for five exact
            // souvenir rarity sets. Do not normalize arbitrary or unsupported sets.
            $tierOrder = [
                'Consumer Grade',
                'Industrial Grade',
                'Mil-Spec Grade',
                'Restricted',
                'Classified',
                'Covert',
            ];
            $present = collect($tierOrder)->filter(fn ($name) => $groups->has($name))->values();
            $setKey = $present->implode('|');
            $publishedTables = [
                'Consumer Grade|Industrial Grade|Mil-Spec Grade' => [
                    'Consumer Grade' => 80.537,
                    'Industrial Grade' => 16.107,
                    'Mil-Spec Grade' => 3.356,
                ],
                'Industrial Grade|Mil-Spec Grade|Restricted' => [
                    'Industrial Grade' => 80.000,
                    'Mil-Spec Grade' => 16.667,
                    'Restricted' => 3.333,
                ],
                'Consumer Grade|Industrial Grade|Mil-Spec Grade|Restricted' => [
                    'Consumer Grade' => 80.000,
                    'Industrial Grade' => 16.000,
                    'Mil-Spec Grade' => 3.333,
                    'Restricted' => 0.667,
                ],
                'Consumer Grade|Industrial Grade|Mil-Spec Grade|Restricted|Classified' => [
                    'Consumer Grade' => 79.893,
                    'Industrial Grade' => 15.979,
                    'Mil-Spec Grade' => 3.329,
                    'Restricted' => 0.666,
                    'Classified' => 0.133,
                ],
                'Consumer Grade|Industrial Grade|Mil-Spec Grade|Restricted|Classified|Covert' => [
                    'Consumer Grade' => 79.872,
                    'Industrial Grade' => 15.974,
                    'Mil-Spec Grade' => 3.328,
                    'Restricted' => 0.666,
                    'Classified' => 0.133,
                    'Covert' => 0.027,
                ],
            ];

            if ($present->count() !== $groups->count() || !isset($publishedTables[$setKey])) {
                return [
                    'drops' => $normal->concat($rare)->values()->all(),
                    'rarity_breakdown' => [],
                    ...$probabilityMeta,
                ];
            }

            $tierProbabilities = $publishedTables[$setKey];
        } else {
            return [
                'drops' => $normal->concat($rare)->values()->all(),
                'rarity_breakdown' => [],
                    ...$probabilityMeta,
            ];
        }

        $breakdown = [];

        foreach ($tierProbabilities as $tier => $probability) {
            $items = $groups->get($tier, collect());
            $count = $items->count();

            if ($count === 0) {
                continue;
            }

            $perItemProbability = $probability / $count;

            $items = $items->map(function ($drop) use ($perItemProbability, $type) {
                $drop['probability'] = round($perItemProbability, 8);

                if (in_array($type, ['cases', 'souvenir'], true)) {
                    // Souvenir drops never have StatTrak. Their wear model is an estimate,
                    // because no official souvenir wear distribution has been published.
                    if ($type === 'souvenir') {
                        $drop['stattrak_eligible'] = false;
                        $drop['normal_probability'] = $perItemProbability;
                        $drop['stattrak_probability'] = 0;
                    } else {
                        // Perfect World's 1-in-10 StatTrak rule applies only to eligible weapon skins.
                    $drop['stattrak_eligible'] = (bool) ($drop['stattrak'] ?? false);
                    $drop['stattrak_probability'] = $drop['stattrak_eligible']
                        ? round($perItemProbability * 0.10, 8)
                        : 0;
                    $drop['normal_probability'] = $drop['stattrak_eligible']
                        ? round($perItemProbability * 0.90, 8)
                        : round($perItemProbability, 8);
                    }

                    if (!empty($drop['wearless'])) {
                        $drop['wear_probabilities'] = ['No wear' => 100];
                        $drop['wear_model_status'] = 'not_required';
                    } else {
                        $drop['wear_probabilities'] = $this->calculateWearProbabilities(
                            $drop['float_min'] ?? null,
                            $drop['float_max'] ?? null
                        );
                        $drop['wear_model_status'] = $drop['wear_probabilities'] === null ? 'unavailable' : 'estimated';
                    }
                }

                return $drop;
            });

            $groups->put($tier, $items);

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
                $probabilityById[$key] = [
                    'probability' => $drop['probability'] ?? null,
                    'stattrak_eligible' => $drop['stattrak_eligible'] ?? false,
                    'normal_probability' => $drop['normal_probability'] ?? null,
                    'stattrak_probability' => $drop['stattrak_probability'] ?? null,
                    'wear_probabilities' => $drop['wear_probabilities'] ?? null,
                    'wear_model_status' => $drop['wear_model_status'] ?? null,
                    'float_min' => $drop['float_min'] ?? null,
                    'float_max' => $drop['float_max'] ?? null,
                ];
            }
        }

        $allDrops = $normal->concat($rare)->map(function ($drop) use ($probabilityById) {
            $key = $drop['id'] ?: $drop['name'];
            $model = $probabilityById[$key] ?? [];
            foreach ($model as $field => $value) {
                $drop[$field] = $value;
            }
            return $drop;
        })->values();

        return [
            'drops' => $allDrops->all(),
            'rarity_breakdown' => $breakdown,
            ...$probabilityMeta,
        ];
    }

    /**
     * Estimate proceeds after Skinport's public seller fee.
     * Use the standard public seller fee. The reduced high-value tier is not
     * applied because its eligibility threshold depends on seller currency.
     */
    private function skinportNetProceeds(float $listingPrice): array
    {
        $rate = (float) config('opening.skinport_standard_fee', 0.08);

        // Skinport rounds the seller fee up to the smallest currency unit.
        // Prices in this calculator are normalized to USD, so use one cent.
        $fee = ceil(($listingPrice * $rate) * 100) / 100;

        return [
            'rate_percent' => round($rate * 100, 2),
            'fee' => round($fee, 2),
            'net' => round(max(0, $listingPrice - $fee), 2),
        ];
    }

    private function toSouvenirMarketName(string $marketName): string
    {
        return str_starts_with($marketName, 'Souvenir ')
            ? $marketName
            : 'Souvenir ' . $marketName;
    }

    private function toStatTrakMarketName(string $marketName): string
    {
        if (str_starts_with($marketName, '★ ')) {
            return '★ StatTrak™ ' . substr($marketName, 4);
        }

        return 'StatTrak™ ' . $marketName;
    }

    /**
     * Estimated wear chances using the CSFloat-measured raw-float distribution.
     * This is a community-measured model, not an official Valve probability.
     */
    private function calculateWearProbabilities(mixed $minimum, mixed $maximum): ?array
    {
        if (!is_numeric($minimum) || !is_numeric($maximum)) {
            return null;
        }

        $minimum = max(0.0, min(1.0, (float) $minimum));
        $maximum = max(0.0, min(1.0, (float) $maximum));
        $range = $maximum - $minimum;

        if ($range <= 0) {
            return null;
        }

        // Treat the measured shares as a piecewise density over actual raw-float
        // intervals. Intersect those intervals with this skin's real float range
        // and each wear band, then normalize within the skin's possible range.
        $rawBands = [
            [0.00, 0.07, 0.03],
            [0.07, 0.15, 0.24],
            [0.15, 0.38, 0.33],
            [0.38, 0.45, 0.24],
            [0.45, 1.00, 0.16],
        ];
        $wearBands = [
            'Factory New' => [0.00, 0.07],
            'Minimal Wear' => [0.07, 0.15],
            'Field-Tested' => [0.15, 0.38],
            'Well-Worn' => [0.38, 0.45],
            'Battle-Scarred' => [0.45, 1.00],
        ];

        $masses = [];

        foreach ($wearBands as $wear => [$wearMin, $wearMax]) {
            $intersectionMin = max($minimum, $wearMin);
            $intersectionMax = min($maximum, $wearMax);
            $mass = 0.0;

            if ($intersectionMax > $intersectionMin) {
                foreach ($rawBands as [$bandMin, $bandMax, $share]) {
                    $overlap = max(
                        0.0,
                        min($intersectionMax, $bandMax) - max($intersectionMin, $bandMin)
                    );

                    if ($overlap > 0) {
                        $mass += ($overlap / ($bandMax - $bandMin)) * $share;
                    }
                }
            }

            $masses[$wear] = $mass;
        }

        $totalMass = array_sum($masses);
        if ($totalMass <= 0) {
            return null;
        }

        $result = [];
        foreach ($masses as $wear => $mass) {
            $result[$wear] = round(($mass / $totalMass) * 100, 6);
        }

        // Correct rounding drift so the wear probabilities total exactly 100%.
        $difference = 100 - array_sum($result);
        if (abs($difference) > 0) {
            $largestWear = array_search(max($result), $result, true);
            $result[$largestWear] = round($result[$largestWear] + $difference, 6);
        }

        return $result;
    }
}
