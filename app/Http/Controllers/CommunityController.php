<?php

namespace App\Http\Controllers;

use App\Models\PortfolioSnapshot;
use App\Models\User;
use Inertia\Inertia;
use App\Services\CurrencyConverter;
class CommunityController extends Controller
{
    public function index()
    {
        $requestedGame = request()->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true) ? $requestedGame : 'cs2';
        $users = User::query()
            ->withCount([
                'skins as total_skins' => function ($query) use ($game) {
                    $query->where('status', 'owned')->where('game', $game);
                },
            ])
            ->withSum([
                'skins as inventory_value' => function ($query) use ($game) {
                    $query->where('status', 'owned')
                        ->where('game', $game)
                        ->where('current_price_currency', 'DKK');
                },
            ], 'current_price')
            ->get();

        $userIds = $users->modelKeys();

        // Fetch each user's latest snapshot (and each comparison snapshot)
        // in one grouped query instead of issuing one query per user.
        $snapshotsAtOrBefore = function (?string $date = null) use ($userIds, $game) {
            if ($userIds === []) {
                return collect();
            }

            $latestDates = PortfolioSnapshot::query()
                ->select('user_id', 'game')
                ->selectRaw('MAX(snapshot_date) as snapshot_date')
                ->whereIn('user_id', $userIds)
                ->where('game', $game)
                ->when($date !== null, function ($query) use ($date) {
                    $query->where('snapshot_date', '<=', $date);
                })
                ->groupBy('user_id', 'game');

            return PortfolioSnapshot::query()
                ->joinSub($latestDates, 'latest_dates', function ($join) {
                    $join->on(
                        'portfolio_snapshots.user_id',
                        '=',
                        'latest_dates.user_id'
                    )->on(
                        'portfolio_snapshots.game',
                        '=',
                        'latest_dates.game'
                    )->on(
                        'portfolio_snapshots.snapshot_date',
                        '=',
                        'latest_dates.snapshot_date'
                    );
                })
                ->get([
                    'portfolio_snapshots.user_id',
                    'portfolio_snapshots.game',
                    'portfolio_snapshots.portfolio_value_dkk',
                ])
                ->keyBy('user_id');
        };

        $latestSnapshots = $snapshotsAtOrBefore();
        $comparisonSnapshots = [];

        foreach ([1, 7, 30] as $days) {
            $comparisonDate = now()->subDays($days)->toDateString();
            $comparisonSnapshots[$days] = $snapshotsAtOrBefore($comparisonDate);
        }

        $users = $users
            ->map(function ($user) use ($latestSnapshots, $comparisonSnapshots) {
                $latest = $latestSnapshots->get($user->id);
                $progress = [];

                foreach ([1, 7, 30] as $days) {
                    $previous = $comparisonSnapshots[$days]->get($user->id);

                    if (!$latest || !$previous) {
                        $progress[$days] = null;
                        continue;
                    }

                    $change = (float) $latest->portfolio_value_dkk
                        - (float) $previous->portfolio_value_dkk;

                    $previousValue = (float) $previous->portfolio_value_dkk;
                    $percentage = $previousValue > 0
                        ? ($change / $previousValue) * 100
                        : null;

                    $progress[$days] = [
                        'change' => round($change, 2),
                        'percentage' => $percentage !== null
                            ? round($percentage, 2)
                            : null,
                    ];
                }

                return [
                    'id' => $user->id,
                    'name' => ($user->steam_name ?: $user->name),
                    'total_skins' => $user->total_skins,
                    'inventory_value' => (float) ($user->inventory_value ?? 0),
                    'progress' => $progress,
                ];
            })
            ->sortByDesc('inventory_value')
            ->values();

        return Inertia::render('Community/Index', [
            'users' => $users,
        ]);
    }

public function show(string $game, User $user, CurrencyConverter $converter)
    {
        $requestedGame = request()->segment(1);
        $game = in_array($requestedGame, ['cs2', 'rust', 'tf2'], true) ? $requestedGame : 'cs2';
        $skins = $user->skins()
            ->where('status', 'owned')
            ->where('game', $game)
            ->get([
                'id',
                'game',
                'weapon_name',
                'skin_name',
                'exterior',
                'rarity',
                'image_url',
                'purchase_price',
                'purchase_currency',
                'current_price',
                'current_price_currency',
                'category',
                'float_value',
                'is_stattrak',
                'is_souvenir',
            ]);

// Total current inventory value, using DKK prices only.
$inventoryValue = $skins
    ->where('current_price_currency', 'DKK')
    ->sum('current_price');

// Cache exchange rates for each currency during this request.
$rates = ['DKK' => 1.0];

$convertToDkk = function ($amount, $currency) use ($converter, &$rates) {
    $currency = strtoupper((string) $currency);

    if (!isset($rates[$currency])) {
        try {
            $rates[$currency] = $converter->rateToDkk($currency)['rate'];
        } catch (\Throwable $e) {
            $rates[$currency] = null;
        }
    }

    return $rates[$currency] !== null
        ? round((float) $amount * $rates[$currency], 2)
        : null;
};

// Convert comparable investments to DKK.
$roiSkins = $skins->filter(function ($skin) use ($convertToDkk) {
    if (
        $skin->purchase_price === null
        || (float) $skin->purchase_price <= 0
        || $skin->current_price === null
    ) {
        return false;
    }

    $purchaseDkk = $convertToDkk(
        $skin->purchase_price,
        $skin->purchase_currency
    );

    $currentDkk = $convertToDkk(
        $skin->current_price,
        $skin->current_price_currency
    );

    if ($purchaseDkk === null || $currentDkk === null) {
        return false;
    }

    $skin->purchase_value_dkk = $purchaseDkk;
    $skin->current_value_dkk = $currentDkk;
    $skin->investment_profit_dkk = $currentDkk - $purchaseDkk;

    return true;
});

$totalInvested = $roiSkins->sum('purchase_value_dkk');
$roiCurrentValue = $roiSkins->sum('current_value_dkk');
$roiProfit = $roiCurrentValue - $totalInvested;

// Calculate ROI percentage for each comparable investment.
$roiSkins = $roiSkins->map(function ($skin) {
    $skin->investment_roi_percentage = $skin->purchase_value_dkk > 0
        ? ($skin->investment_profit_dkk / $skin->purchase_value_dkk) * 100
        : null;

    return $skin;
});

// Rank percentage returns separately from absolute profit.
$bestRoi = $roiSkins
    ->sortByDesc('investment_roi_percentage')
    ->first();

$worstRoi = $roiSkins
    ->sortBy('investment_roi_percentage')
    ->first();

$biggestProfit = $roiSkins
    ->sortByDesc('investment_profit_dkk')
    ->first();

$biggestLoss = $roiSkins
    ->sortBy('investment_profit_dkk')
    ->first();

$roiPercentage = $totalInvested > 0
    ? ($roiProfit / $totalInvested) * 100
    : null;
$investmentSummary = function ($skin) {
    if (!$skin) {
        return null;
    }

    return [
        'weapon_name' => $skin->weapon_name,
        'skin_name' => $skin->skin_name,
        'exterior' => $skin->exterior,
        'purchase_price' => (float) $skin->purchase_value_dkk,
        'current_price' => (float) $skin->current_value_dkk,
        'profit' => (float) $skin->investment_profit_dkk,
        'roi_percentage' => (float) $skin->investment_roi_percentage,
    ];
};
        $skins = $skins->map(function ($skin) {
            $comparable = isset($skin->purchase_value_dkk)
                && isset($skin->current_value_dkk);

            $profit = $comparable
                ? $skin->investment_profit_dkk
                : null;

            return [
                'id' => $skin->id,
                'game' => $skin->game,
                'weapon_name' => $skin->weapon_name,
                'skin_name' => $skin->skin_name,
                'exterior' => $skin->exterior,
                'rarity' => $skin->rarity,
                'image_url' => $skin->image_url,
                'purchase_price' => $skin->purchase_price,
                'purchase_currency' => $skin->purchase_currency,
                'current_price' => $skin->current_price,
                'current_price_currency' => $skin->current_price_currency,
                'roi_profit' => $profit,
                'category' => $skin->category,
                'float_value' => $skin->float_value,
                'is_stattrak' => $skin->is_stattrak,
                'is_souvenir' => $skin->is_souvenir,
                'roi_percentage' => $comparable && $skin->purchase_value_dkk > 0
                    ? ($profit / $skin->purchase_value_dkk) * 100
                    : null,
            ];
        });

        return Inertia::render('Community/Profile', [
            'player' => [
                'id' => $user->id,
                'name' => ($user->steam_name ?: $user->name),
            ],
            'skins' => $skins,
            'inventoryValue' => (float) $inventoryValue,
            'investment' => [
                'total_invested' => (float) $totalInvested,
                'current_value' => (float) $roiCurrentValue,
                'profit' => (float) $roiProfit,
                'roi_percentage' => $roiPercentage,
                'comparable_skins' => $roiSkins->count(),
            ],
            'bestRoi' => $investmentSummary($bestRoi),
            'worstRoi' => $investmentSummary($worstRoi),
            'biggestProfit' => $investmentSummary($biggestProfit),
            'biggestLoss' => $investmentSummary($biggestLoss),
        ]);
    }
}
