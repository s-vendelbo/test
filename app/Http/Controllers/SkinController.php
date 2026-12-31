<?php

namespace App\Http\Controllers;
use Illuminate\Pagination\LengthAwarePaginator;
use App\Models\PriceAlert;
use App\Models\PriceHistory;
use App\Models\PortfolioSnapshot;
use App\Models\Skin;
use App\Services\CurrencyConverter;
use App\Services\PortfolioAccountingService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Throwable;

class SkinController extends Controller
{

public function index(
    Request $request,
    PortfolioAccountingService $accounting
) {
    $user = $request->user();
    $result = $accounting->calculate($user);

    // Start with the complete owned inventory.
    $ownedSkins = $result['skins']
        ->where('status', 'owned')
        ->values();
    $bulkPurchaseGroups = $ownedSkins
        ->groupBy(fn ($skin) => $skin->game . '|' . $skin->market_hash_name)
        ->map(function ($copies) {
            $first = $copies->first();

            return [
                'game' => $first->game,
                'market_hash_name' => $first->market_hash_name,
                'count' => $copies->count(),
                'image_url' => $first->image_url,
            ];
        })
        ->sortBy(fn ($group) => $group['game'] . '|' . $group['market_hash_name'])
        ->values();
        // Calculate pricing health across the complete owned inventory.
$pricingHealth = [
    'total_items' => $ownedSkins->count(),
    'fresh' => 0,
    'aging' => 0,
    'stale' => 0,
    'missing' => 0,
    'coverage_percent' => 0,
];

$now = now();

foreach ($ownedSkins as $skin) {
    // Pricing health reflects trusted valuations, not any value left in the current-price field.
    $currentPrice = (
        $skin->last_trusted_price !== null
        && $skin->price_status === 'verified'
    );

    $updatedAt = $skin->price_verified_at;

    if (!$currentPrice || !$updatedAt) {
        $pricingHealth['missing']++;
    } elseif ($updatedAt->greaterThanOrEqualTo($now->copy()->subDay())) {
        $pricingHealth['fresh']++;
    } elseif ($updatedAt->greaterThanOrEqualTo($now->copy()->subHours(72))) {
        $pricingHealth['aging']++;
    } else {
        $pricingHealth['stale']++;
    }
}

if ($pricingHealth['total_items'] > 0) {
    $pricingHealth['coverage_percent'] = round(
        (
            ($pricingHealth['fresh'] + $pricingHealth['aging'] + $pricingHealth['stale'])
            / $pricingHealth['total_items']
        ) * 100,
        1
    );
}


    // Build portfolio allocation and performer data for the Dashboard.
    $skinAccounting = $result['skin_accounting'];
    $portfolioMetrics = $result['metrics'];

    $weaponAllocation = [];
    $rarityAllocation = [];
    $skinAllocation = [];
    $performers = [];

    foreach ($ownedSkins as $skin) {
        $performance = $skinAccounting[$skin->id] ?? [];

        $costBasis = $performance['cost_basis'] ?? null;
        $profit = $performance['profit'] ?? null;
        $returnPercent = $performance['return_percent'] ?? null;
        $currentPrice = $performance['current_value'] ?? null;

        if ($currentPrice !== null) {
            $weapon = $skin->weapon_name ?: 'Other';
            $rarity = $skin->rarity ?: 'Unknown';
            $name = ($skin->game ?: 'cs2') . ' — ' . ($skin->market_hash_name ?: 'Unknown skin');

            $weaponAllocation[$weapon] =
                ($weaponAllocation[$weapon] ?? 0) + $currentPrice;

            $rarityAllocation[$rarity] =
                ($rarityAllocation[$rarity] ?? 0) + $currentPrice;

            $skinAllocation[$name] =
                ($skinAllocation[$name] ?? 0) + $currentPrice;
        }

        if ($profit !== null && $returnPercent !== null && $costBasis !== null && $currentPrice !== null) {
            $performers[] = [
                'id' => $skin->id,
                'name' => $skin->market_hash_name,
                'image_url' => $skin->image_url,
                'profit' => round($profit, 2),
                'return_percent' => round($returnPercent, 2),
                'current_value' => round($currentPrice, 2),
                'cost_basis' => round($costBasis, 2),
            ];
        }
    }

    $toAllocation = function (array $values) use ($portfolioMetrics) {
        arsort($values);

        $result = [];

        foreach ($values as $name => $value) {
            $result[] = [
                'name' => $name,
                'value' => round($value, 2),
                'percentage' => ($portfolioMetrics['current_value'] ?? 0) > 0
                    ? round(
                        ($value / $portfolioMetrics['current_value']) * 100,
                        2
                    )
                    : 0,
            ];
        }

        return array_slice($result, 0, 10);
    };

    usort(
        $performers,
        fn ($a, $b) =>
            $b['return_percent'] <=> $a['return_percent']
    );

    $bestPerformers = array_slice($performers, 0, 5);
    $worstPerformers = array_slice(array_reverse($performers), 0, 5);

    $portfolioSnapshots = PortfolioSnapshot::query()
        ->where('user_id', $user->id)
        ->where('snapshot_date', '>=', now()->subYear()->toDateString())
        ->orderBy('snapshot_date')
        ->get()
        ->map(fn ($snapshot) => [
            'date' => $snapshot->snapshot_date->format('Y-m-d'),
            'portfolio_value' => (float) $snapshot->portfolio_value_dkk,
            'invested_capital' => (float) $snapshot->invested_capital_dkk,
            'unrealized_profit' => (float) $snapshot->unrealized_profit_dkk,
            'realized_profit' => (float) $snapshot->realized_profit_dkk,
            'owned_items' => (int) $snapshot->owned_items,
            'priced_items' => (int) $snapshot->priced_items,
        ])
        ->values();

    // Search across the entire inventory.
    $search = trim((string) $request->input('search', ''));

    if ($search !== '') {
        $ownedSkins = $ownedSkins
            ->filter(fn ($skin) =>
                stripos($skin->market_hash_name ?? '', $search) !== false
            )
            ->values();
    }

    // Return only 50 skins to the browser per page.
    $perPage = 50;
    $page = LengthAwarePaginator::resolveCurrentPage();

    $skins = new LengthAwarePaginator(
        $ownedSkins->forPage($page, $perPage)->values(),
        $ownedSkins->count(),
        $perPage,
        $page,
        [
            'path' => LengthAwarePaginator::resolveCurrentPath(),
            'query' => $request->query(),
        ]
    );

    // Attach accounting information only to visible items.
    $skinAccounting = $result['skin_accounting'];

    foreach ($skins->getCollection() as $skin) {
        $performance = $skinAccounting[$skin->id] ?? [];

        $skin->setAttribute(
            'portfolio_cost_basis',
            $performance['cost_basis'] ?? null
        );

        $skin->setAttribute(
            'portfolio_profit',
            $performance['profit'] ?? null
        );

        $skin->setAttribute(
            'portfolio_return_percent',
            $performance['return_percent'] ?? null
        );
    }

    $triggeredAlertsCount = PriceAlert::query()
        ->where('user_id', $user->id)
        ->where('is_triggered', true)
        ->count();

    return Inertia::render('Dashboard', [
        'bulkPurchaseGroups' => $bulkPurchaseGroups,
        'skins' => $skins,
        'filters' => [
            'search' => $search,
        ],
        'triggeredAlertsCount' => $triggeredAlertsCount,
        'metrics' => $result['metrics'],
        'pricingHealth' => $pricingHealth,
        'allocation' => [
            'weapons' => $toAllocation($weaponAllocation),
            'rarities' => $toAllocation($rarityAllocation),
            'skins' => $toAllocation($skinAllocation),
        ],
        'performers' => [
            'best' => $bestPerformers,
            'worst' => $worstPerformers,
        ],
        'history' => $portfolioSnapshots,
    ]);
}


    public function portfolio(
        Request $request,
        PortfolioAccountingService $accounting
    ) {
        $user = $request->user();
$game = $request->segment(1);
$game = in_array($game, ['cs2', 'rust', 'tf2'], true)
    ? $game
    : 'cs2';
        $result = $accounting->calculatePortfolio($user, $game);

$skins = $result['skins']
    ->where('status', 'owned');

if ($user->hide_untradables) {
    $skins = $skins->filter(function ($skin) {
        return $skin->tradable !== false || $skin->trade_protected;
    });
}

$skins = $skins->values();
// Attach market advisor analysis to CS2 portfolio skins.
$advisorResults = $game === 'cs2'
    ? app(\App\Services\PortfolioSkinAdvisorService::class)
        ->analyse($skins, $game)
    : [];

foreach ($skins as $skin) {
    $advisorKey = ($skin->game ?? 'cs2')
        . '|'
        . $skin->market_hash_name;

    $skin->setAttribute(
        'advisor',
        $advisorResults[$advisorKey] ?? null
    );
}
// Retrieve historical DKK prices for the owned skins.
$skinIds = $skins->pluck('id')->all();

$getHistoricalPrices = function ($cutoff) use ($user, $skinIds) {
    if (empty($skinIds)) {
        return collect();
    }

    $latestQuery = PriceHistory::query()
        ->select('skin_id')
        ->selectRaw('MAX(captured_at) as captured_at')
        ->where('user_id', $user->id)
        ->whereIn('skin_id', $skinIds)
        ->where('currency', 'DKK')
        ->where('provider', 'Skinport')
        ->where('captured_at', '<=', $cutoff)
        ->groupBy('skin_id');

    return DB::table('price_histories as history')
        ->joinSub($latestQuery, 'latest', function ($join) {
            $join->on('history.skin_id', '=', 'latest.skin_id')
                ->on('history.captured_at', '=', 'latest.captured_at');
        })
        ->where('history.user_id', $user->id)
        ->where('history.currency', 'DKK')
        ->where('history.provider', 'Skinport')
        ->get([
            'history.skin_id',
            'history.price',
            'history.captured_at',
        ])
        ->keyBy('skin_id');
};

$history24h = $getHistoricalPrices(now()->subDay());
$history7d = $getHistoricalPrices(now()->subDays(7));

$steamMarketPrices = collect();

if ($game === 'rust' && !empty($skinIds)) {
    $latestSteamQuery = DB::table('price_histories')
        ->select('skin_id')
        ->selectRaw('MAX(captured_at) as captured_at')
        ->where('user_id', $user->id)
        ->whereIn('skin_id', $skinIds)
        ->where('currency', 'DKK')
        ->where('provider', 'Steam Community Market')
        ->groupBy('skin_id');

    $steamMarketPrices = DB::table('price_histories as history')
        ->joinSub($latestSteamQuery, 'latest', function ($join) {
            $join->on('history.skin_id', '=', 'latest.skin_id')
                ->on('history.captured_at', '=', 'latest.captured_at');
        })
        ->where('history.user_id', $user->id)
        ->where('history.currency', 'DKK')
        ->where('history.provider', 'Steam Community Market')
        ->get([
            'history.skin_id',
            'history.price',
            'history.captured_at',
        ])
        ->keyBy('skin_id');
}

$now = now();

foreach ($skins as $skin) {
    $currentPrice = (
        $skin->current_price !== null
        && $skin->current_price_currency === 'DKK'
    ) ? (float) $skin->current_price : null;

    $previous24h = $history24h->get($skin->id);
    $previous7d = $history7d->get($skin->id);
$steamMarketPrice = $steamMarketPrices->get($skin->id);

$skin->setAttribute(
    'steam_market_price',
    $steamMarketPrice ? (float) $steamMarketPrice->price : null
);
$skin->setAttribute(
    'steam_market_price_captured_at',
    $steamMarketPrice?->captured_at
);

    $skin->setAttribute(
        'price_change_24h_percent',
        $currentPrice !== null && $previous24h && (float) $previous24h->price > 0
            ? round((($currentPrice - (float) $previous24h->price) / (float) $previous24h->price) * 100, 2)
            : null
    );

    $skin->setAttribute(
        'price_change_7d_percent',
        $currentPrice !== null && $previous7d && (float) $previous7d->price > 0
            ? round((($currentPrice - (float) $previous7d->price) / (float) $previous7d->price) * 100, 2)
            : null
    );

    $updatedAt = $skin->price_updated_at;

    $freshness = $currentPrice === null || !$updatedAt
        ? 'missing'
        : ($updatedAt->greaterThanOrEqualTo($now->copy()->subDay())
            ? 'fresh'
            : ($updatedAt->greaterThanOrEqualTo($now->copy()->subHours(72))
                ? 'aging'
                : 'stale'));

    $skin->setAttribute('price_freshness', $freshness);
}

$skinAccounting = $result['skin_accounting'];
        $metrics = $result['metrics'];

        $dropTransactions = $user->transactions()
            ->whereIn('skin_id', $skins->pluck('id'))
            ->where('type', 'purchase')
            ->where('amount', 0)
            ->where('notes', 'Received as drop')
            ->get(['id', 'skin_id'])
            ->keyBy('skin_id');


        $paidPurchaseSkinIds = $user->transactions()
            ->whereIn('skin_id', $skins->pluck('id'))
            ->where('type', 'purchase')
            ->where('amount', '>', 0)
            ->pluck('skin_id')
            ->flip();
        $weaponAllocation = [];
        $rarityAllocation = [];
        $skinAllocation = [];
        $performerGroups = [];

        foreach ($skins as $skin) {
            $dropTransaction = $dropTransactions->get($skin->id);
            $skin->setAttribute('received_as_drop', (bool) $dropTransaction);
            $skin->setAttribute('drop_transaction_id', $dropTransaction?->id);
            $skin->setAttribute('has_paid_purchase', $paidPurchaseSkinIds->has($skin->id));

            $performance = $skinAccounting[$skin->id] ?? [];

            $costBasis = $performance['cost_basis'] ?? null;
            $profit = $performance['profit'] ?? null;
            $returnPercent = $performance['return_percent'] ?? null;
            $currentPrice = $performance['current_value'] ?? null;

            $skin->setAttribute('portfolio_cost_basis', $costBasis);
            $skin->setAttribute('portfolio_profit', $profit);
            $skin->setAttribute('portfolio_return_percent', $returnPercent);

            if ($currentPrice !== null) {
                $weapon = $skin->weapon_name ?: 'Other';
                $rarity = $skin->rarity ?: 'Unknown';
                $name = ($skin->game ?: 'cs2') . ' — ' . ($skin->market_hash_name ?: 'Unknown skin');

                $weaponAllocation[$weapon] =
                    ($weaponAllocation[$weapon] ?? 0) + $currentPrice;

                $rarityAllocation[$rarity] =
                    ($rarityAllocation[$rarity] ?? 0) + $currentPrice;

                $skinAllocation[$name] =
                    ($skinAllocation[$name] ?? 0) + $currentPrice;
            }

            if ($profit !== null && $returnPercent !== null && $costBasis !== null && $currentPrice !== null) {
                $key = ($skin->game ?: 'cs2') . '|' . $skin->market_hash_name;

                if (!isset($performerGroups[$key])) {
                    $performerGroups[$key] = [
                        'id' => $skin->id,
                        'name' => $skin->market_hash_name,
                        'image_url' => $skin->image_url,
                        'profit' => 0,
                        'current_value' => 0,
                        'cost_basis' => 0,
                    ];
                }

                $performerGroups[$key]['profit'] += $profit;
                $performerGroups[$key]['current_value'] += $currentPrice;
                $performerGroups[$key]['cost_basis'] += $costBasis;
            }
        }

        $performers = [];

        foreach ($performerGroups as $group) {
            if ($group['cost_basis'] <= 0) {
                continue;
            }

            $performers[] = [
                'id' => $group['id'],
                'name' => $group['name'],
                'image_url' => $group['image_url'],
                'profit' => round($group['profit'], 2),
                'return_percent' => round(
                    ($group['profit'] / $group['cost_basis']) * 100,
                    2
                ),
                'current_value' => round($group['current_value'], 2),
                'cost_basis' => round($group['cost_basis'], 2),
            ];
        }
        $toAllocation = function (array $values) use ($metrics) {
            arsort($values);

            $result = [];

            foreach ($values as $name => $value) {
                $result[] = [
                    'name' => $name,
                    'value' => round($value, 2),
                    'percentage' => $metrics['current_value'] > 0
                        ? round(
                            ($value / $metrics['current_value']) * 100,
                            2
                        )
                        : 0,
                ];
            }

            return array_slice($result, 0, 10);
        };

        usort(
            $performers,
            fn ($a, $b) =>
                $b['return_percent'] <=> $a['return_percent']
        );

        $bestPerformers = array_slice($performers, 0, 5);

        $worstPerformers = array_slice(
            array_reverse($performers),
            0,
            5
        );

        $snapshots = PortfolioSnapshot::query()
            ->where('user_id', $user->id)
            ->where('game', $game)
            ->where(
                'snapshot_date',
                '>=',
                now()->subYear()->toDateString()
            )
            ->orderBy('snapshot_date')
            ->get()
            ->map(fn ($snapshot) => [
                'date' => $snapshot->snapshot_date->format('Y-m-d'),
                'portfolio_value' => (float) $snapshot->portfolio_value_dkk,
                'invested_capital' => (float) $snapshot->invested_capital_dkk,
                'unrealized_profit' => (float) $snapshot->unrealized_profit_dkk,
                'realized_profit' => (float) $snapshot->realized_profit_dkk,
                'owned_items' => (int) $snapshot->owned_items,
                'priced_items' => (int) $snapshot->priced_items,
            ])
            ->values();


$activities = $user->portfolioActivities()
    ->with('skin:id,game')
    ->where('game', $game)
    ->where('occurred_at', '>=', now()->subYear())
    ->orderBy('occurred_at')
    ->get()
    ->map(fn ($activity) => [
        'id' => $activity->id,
        'game' => $activity->game ?? 'cs2',
        'date' => $activity->occurred_at->format('Y-m-d'),
        'occurred_at' => $activity->occurred_at->toIso8601String(),
        'type' => $activity->type,
        'quantity' => (int) $activity->quantity,
        'source' => $activity->source,
        'market_hash_name' => $activity->market_hash_name,
        'skin_name' => $activity->skin_name,
        'image_url' => $activity->image_url,
        'unit_value_dkk' => $activity->unit_value_dkk !== null
            ? (float) $activity->unit_value_dkk
            : null,
    ])
    ->values();
        return Inertia::render('Portfolio/Index', [
            'game' => $game,
            'skins' => $skins,
            'metrics' => [
                'total_items' => $metrics['total_items'],
                'priced_items' => $metrics['priced_items'],
                'current_value' => $metrics['current_value'],
                'total_invested' => $metrics['total_invested'],
                'unrealized_profit' => $metrics['unrealized_profit'],
                'realized_profit' => $metrics['realized_profit'],
                'total_profit' => $metrics['total_profit'],
                'roi' => $metrics['roi'],
                'unrealized_roi' => $metrics['unrealized_roi'],
                'realized_roi' => $metrics['realized_roi'],
                'cost_basis_items' => $metrics['cost_basis_items'],
                'unrealized_items' => $metrics['unrealized_items'],
                'realized_sales' => $metrics['realized_sales'],
                'incomplete_realized_sales' =>
                    $metrics['incomplete_realized_sales'],
                'incomplete_cost_basis_items' =>
                    $metrics['incomplete_cost_basis_items'],
                'accounting_complete' =>
                    $metrics['accounting_complete'],
                'unpriced_items' => $metrics['unpriced_items'],
                'owned_invested' => $metrics['owned_invested'],
'sold_invested' => $metrics['sold_invested'],
            ],
            'allocation' => [
                'weapons' => $toAllocation($weaponAllocation),
                'rarities' => $toAllocation($rarityAllocation),
                'skins' => $toAllocation($skinAllocation),
            ],
            'performers' => [
                'best' => $bestPerformers,
                'worst' => $worstPerformers,
            ],
            'history' => $snapshots,
'activities' => $activities,
        ]);
    }

    public function show(Request $request, string $game, Skin $skin)
    {
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

        abort_unless(
            $skin->user_id === $request->user()->id && $skin->game === $game,
            404
        );

        $transactions = $request->user()
            ->transactions()
            ->where('skin_id', $skin->id)
            ->orderBy('occurred_at')
            ->get();

        $purchases = $transactions->where('type', 'purchase');
        $sales = $transactions->where('type', 'sale');

        $purchaseDataComplete = $purchases->isNotEmpty()
            && $purchases->every(fn ($transaction) =>
                $transaction->amount_dkk !== null
                && $transaction->fee_dkk !== null
            );

        $salesDataComplete = $sales->isNotEmpty()
            && $sales->every(fn ($transaction) =>
                $transaction->amount_dkk !== null
                && $transaction->fee_dkk !== null
            );

        $purchaseCost = $purchaseDataComplete
            ? $purchases->sum(fn ($transaction) =>
                (float) $transaction->amount_dkk
                + (float) $transaction->fee_dkk
            )
            : null;

        $saleProceeds = $salesDataComplete
            ? $sales->sum(fn ($transaction) =>
                (float) $transaction->amount_dkk
                - (float) $transaction->fee_dkk
            )
            : null;

        $currentValue = $skin->status === 'owned'
            && $skin->current_price !== null
            && $skin->current_price_currency === 'DKK'
                ? (float) $skin->current_price
                : null;

        $profit = null;
        $returnPercent = null;

        if ($purchaseCost !== null && $purchaseCost > 0) {
            if ($skin->status === 'owned' && $currentValue !== null) {
                $profit = $currentValue - $purchaseCost;
            } elseif ($skin->status === 'sold' && $saleProceeds !== null) {
                $profit = $saleProceeds - $purchaseCost;
            }

            if ($profit !== null) {
                $returnPercent = ($profit / $purchaseCost) * 100;
            }
        }

        $priceHistory = PriceHistory::query()
            ->where('user_id', $request->user()->id)
            ->where('skin_id', $skin->id)
            ->where('currency', 'DKK')
            ->where('captured_at', '>=', now()->subDays(90))
            ->orderBy('captured_at')
            ->get()
            ->map(fn ($record) => [
                'date' => $record->captured_at->format('d M Y H:i'),
                'timestamp' => $record->captured_at->timestamp,
                'price' => (float) $record->price,
                'provider' => $record->provider,
            ])
            ->values();

        return Inertia::render('Skins/Show', [
            'skin' => $skin,
            'transactions' => $transactions,
            'priceHistory' => $priceHistory,
            'performance' => [
                'purchase_cost' => $purchaseCost,
                'sale_proceeds' => $saleProceeds,
                'current_value' => $currentValue,
                'profit' => $profit,
                'return_percent' => $returnPercent,
                'purchase_data_complete' => $purchaseDataComplete,
                'sales_data_complete' => $salesDataComplete,
            ],
        ]);
    }

    public function store(Request $request, CurrencyConverter $converter)
    {
                $game = $request->segment(1);
$game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';
$request->merge(['game' => $game]);
        $validated = $request->validate([
            'game' => ['required', 'string', 'in:cs2,rust,tf2'],
            'market_hash_name' => ['required', 'string', 'max:255'],
            'weapon_name' => ['nullable', 'string', 'max:100'],
            'skin_name' => ['nullable', 'string', 'max:150'],
            'category' => ['nullable', 'string', 'max:100'],
            'exterior' => ['nullable', 'string', 'max:50'],
            'rarity' => ['nullable', 'string', 'max:50'],
            'float_value' => ['nullable', 'numeric', 'between:0,1'],
            'paint_seed' => ['nullable', 'integer', 'between:0,65535'],
            'is_stattrak' => ['boolean'],
            'is_souvenir' => ['boolean'],
            'purchase_price' => [
                'nullable',
                'numeric',
                'min:0',
                'max:999999999',
            ],
            'purchase_currency' => [
                'required',
                'in:USD,EUR,GBP,DKK',
            ],
            'acquired_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        DB::transaction(function () use (
            $request,
            $validated,
            $converter
        ) {
            $validated['is_stattrak'] =
                $validated['is_stattrak'] ?? false;

            $validated['is_souvenir'] =
                $validated['is_souvenir'] ?? false;

            $skin = $request->user()->skins()->create($validated);
$request->user()->portfolioActivities()->create([
    'skin_id' => $skin->id,
    'game' => $skin->game ?? 'cs2',
    'market_hash_name' => $skin->market_hash_name,
    'skin_name' => $skin->skin_name,
    'image_url' => $skin->image_url,
    'type' => 'added',
    'quantity' => 1,
    'source' => 'manual',
    'unit_value_dkk' => (
        $skin->current_price !== null
        && $skin->current_price_currency === 'DKK'
    ) ? $skin->current_price : null,
    'occurred_at' => now(),
]);

            if ($skin->purchase_price !== null) {
                $purchase = [
                    'skin_id' => $skin->id,
                    'skin_name' => $skin->market_hash_name,
                    'type' => 'purchase',
                    'amount' => $skin->purchase_price,
                    'fee' => 0,
                    'currency' => $skin->purchase_currency,
                    'occurred_at' => $skin->acquired_at ?? now(),
                    'notes' => 'Initial portfolio purchase',
                ];

                try {
                    $conversion = $converter->convertToDkk(
                        (float) $skin->purchase_price,
                        $skin->purchase_currency,
                        ($skin->acquired_at ?? now())->toDateString()
                    );

                    $purchase['exchange_rate_to_dkk'] =
                        $conversion['rate'];

                    $purchase['amount_dkk'] =
                        $conversion['amount_dkk'];

                    $purchase['fee_dkk'] = 0;
                } catch (Throwable $exception) {
                    Log::warning(
                        'Purchase currency conversion deferred.',
                        [
                            'skin_id' => $skin->id,
                            'currency' => $skin->purchase_currency,
                            'error' => $exception->getMessage(),
                        ]
                    );
                }

                $purchase['game'] = $skin->game ?? 'cs2';
                $request->user()->transactions()->create($purchase);
            }
        });

        return redirect()
            ->route('game.dashboard', ['game' => $game])
            ->with('success', 'Skin and purchase transaction saved.');
    }

    public function update(Request $request, Skin $skin)
{
    $game = $request->segment(1);
    $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

    abort_unless(
        $skin->user_id === $request->user()->id && $skin->game === $game,
        404
    );

    $validated = $request->validate([
        'notes' => ['nullable', 'string', 'max:10000'],
    ]);

    $skin->update([
        'notes' => $validated['notes'] ?? null,
    ]);

    return redirect()
        ->route('game.skins.show', ['game' => $game, 'skin' => $skin])
        ->with('success', 'Item notes updated successfully.');
}

    public function destroy(Request $request, Skin $skin)
    {
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

        abort_unless(
            $skin->user_id === $request->user()->id && $skin->game === $game,
            404
        );
$request->user()->portfolioActivities()->create([
    'skin_id' => $skin->id,
    'game' => $game,
    'market_hash_name' => $skin->market_hash_name,
    'skin_name' => $skin->skin_name,
    'image_url' => $skin->image_url,
    'type' => 'removed',
    'quantity' => 1,
    'source' => 'manual',
    'unit_value_dkk' => (
        $skin->current_price !== null
        && $skin->current_price_currency === 'DKK'
    ) ? $skin->current_price : null,
    'occurred_at' => now(),
]);
        $skin->delete();


        return redirect()
            ->route('game.dashboard', ['game' => $game])
            ->with('success', 'Skin removed from your portfolio.');
    }
}
