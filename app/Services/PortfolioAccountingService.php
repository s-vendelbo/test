<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Collection;

class PortfolioAccountingService
{
    /**
     * Calculate a user's portfolio performance using DKK transaction values.
     *
     * Purchase costs include purchase fees.
     * Sale proceeds exclude sale fees.
     * Each physical skin's purchase cost is counted once.
     */
    public function calculate(User $user, ?string $game = null): array
    {
        $skins = $user->skins()
            ->when($game !== null, fn ($query) => $query->where('game', $game))
            ->orderBy('id')->get();

        $trustedListings = $this->trustedListingCounts($skins);

        $transactions = $user->transactions()
            ->whereIn('type', ['purchase', 'sale'])
            ->when($game !== null, fn ($query) => $query->where('game', $game))
            ->orderBy('occurred_at')
            ->orderBy('id')->get();

        $skinsById = $skins->keyBy('id');

        $transactions->each(function ($transaction) use ($skinsById) {
            $transaction->setAttribute(
                'game',
                $transaction->getAttribute('game') ?? $skinsById->get($transaction->skin_id)?->game ?? 'cs2'
            );
        });

        $purchases = $transactions
            ->where('type', 'purchase')
            ->filter(fn ($transaction) => $transaction->skin_id !== null)
            ->groupBy('skin_id');

        $sales = $transactions
            ->where('type', 'sale')
            ->filter(fn ($transaction) => $transaction->skin_id !== null)
            ->groupBy('skin_id');

        $totalInvested = 0.0;
        $ownedInvested = 0.0;
        $soldInvested = 0.0;

        $currentValue = 0.0;
        $unrealizedProfit = 0.0;
        $realizedProfit = 0.0;

        $pricedItems = 0;
        $unpricedItems = 0;

        $costBasisItems = 0;
        $incompleteCostBasisItems = 0;

        $unrealizedItems = 0;
        $realizedItems = 0;
        $incompleteRealizedItems = 0;
        $realizedSales = 0;

        $skinAccounting = [];

        foreach ($skins as $skin) {
            $skinPurchases = $purchases->get(
                $skin->id,
                collect()
            );

            $skinSales = $sales->get(
                $skin->id,
                collect()
            );

            $purchaseComplete = $skinPurchases->isNotEmpty()
                && $skinPurchases->every(
                    fn ($transaction) =>
                        $transaction->amount_dkk !== null
                        && $transaction->fee_dkk !== null
                );

            $saleComplete = $skinSales->isNotEmpty()
                && $skinSales->every(
                    fn ($transaction) =>
                        $transaction->amount_dkk !== null
                        && $transaction->fee_dkk !== null
                );

            $costBasis = $purchaseComplete
                ? $skinPurchases->sum(
                    fn ($transaction) =>
                        (float) $transaction->amount_dkk
                        + (float) $transaction->fee_dkk
                )
                : null;

            $saleProceeds = $saleComplete
                ? $skinSales->sum(
                    fn ($transaction) =>
                        (float) $transaction->amount_dkk
                        - (float) $transaction->fee_dkk
                )
                : null;

$listingKey = ($skin->game ?: 'cs2') . '|' . ($skin->market_hash_name ?: '');
$listingCount = (int) ($trustedListings[$listingKey] ?? 0);
$priceIsRecent = $skin->price_verified_at !== null
    && $skin->price_verified_at->greaterThanOrEqualTo(now()->subDay());

$hasCurrentPrice = $skin->status === 'owned'
    && $skin->last_trusted_price !== null
    && $skin->price_status === 'verified'
    && $listingCount >= 5
    && $priceIsRecent;

$currentPrice = $hasCurrentPrice
    ? (float) $skin->last_trusted_price
    : null;

if (!$hasCurrentPrice) {
    $skin->setAttribute('current_price', null);
    $skin->setAttribute('last_trusted_price', null);
    $skin->setAttribute('price_status', 'uncertain');
    $skin->setAttribute(
        'price_flag_reason',
        $listingCount < 5
            ? 'A valuation requires at least five active marketplace listings.'
            : 'The last verified valuation is older than 24 hours or is not verified.'
    );
}
if ($hasCurrentPrice) {
    $currentValue += $currentPrice;
}

            $profit = null;
            $returnPercent = null;

            if ($costBasis !== null) {
                $totalInvested += $costBasis;
                $costBasisItems++;

                if ($skin->status === 'owned') {
                    $ownedInvested += $costBasis;

                    if ($hasCurrentPrice) {
                        $profit = $currentPrice - $costBasis;
                        $returnPercent = $costBasis > 0
                            ? ($profit / $costBasis) * 100
                            : null;

                       
                        $unrealizedProfit += $profit;
                        $unrealizedItems++;
                    }
                } elseif ($skin->status === 'sold') {
                    $soldInvested += $costBasis;

                    if ($saleComplete) {
                        // Deduct the physical skin's purchase cost once,
                        // regardless of how many sale records exist.
                        $profit = $saleProceeds - $costBasis;
                        $returnPercent = $costBasis > 0
                            ? ($profit / $costBasis) * 100
                            : null;

                        $realizedProfit += $profit;
                        $realizedItems++;
                        $realizedSales += $skinSales->count();
                    } else {
                        $incompleteRealizedItems++;
                    }
                }
            } else {
                $incompleteCostBasisItems++;

                if ($skin->status === 'sold') {
                    $incompleteRealizedItems++;
                }
            }

            if ($skin->status === 'owned') {
                if ($hasCurrentPrice) {
                    $pricedItems++;
                } else {
                    $unpricedItems++;
                }
            }

            $skinAccounting[$skin->id] = [
                'cost_basis' => $costBasis !== null
                    ? round($costBasis, 2)
                    : null,
                'sale_proceeds' => $saleProceeds !== null
                    ? round($saleProceeds, 2)
                    : null,
                'current_value' => $currentPrice !== null
                    ? round($currentPrice, 2)
                    : null,
                'profit' => $profit !== null
                    ? round($profit, 2)
                    : null,
                'return_percent' => $returnPercent !== null
                    ? round($returnPercent, 2)
                    : null,
                'purchase_data_complete' => $purchaseComplete,
                'sales_data_complete' => $saleComplete,
            ];
        }

        $totalProfit = $realizedProfit + $unrealizedProfit;

        return [
            'skins' => $skins,
            'transactions' => $transactions,
            'purchases' => $purchases,
            'sales' => $sales,
            'skin_accounting' => $skinAccounting,

            'metrics' => [
                'total_items' => $skins
                    ->where('status', 'owned')
                    ->count(),

                'priced_items' => $pricedItems,
                'unpriced_items' => $unpricedItems,

                'current_value' => round($currentValue, 2),

                // Lifetime invested capital includes both owned
                // and sold skins with complete DKK purchase data.
                'total_invested' => round($totalInvested, 2),

                'owned_invested' => round($ownedInvested, 2),
                'sold_invested' => round($soldInvested, 2),

                'unrealized_profit' => round($unrealizedProfit, 2),
                'realized_profit' => round($realizedProfit, 2),
                'total_profit' => round($totalProfit, 2),

                'roi' => $totalInvested > 0
                    ? round(($totalProfit / $totalInvested) * 100, 2)
                    : 0,

                'unrealized_roi' => $ownedInvested > 0
                    ? round(($unrealizedProfit / $ownedInvested) * 100, 2)
                    : 0,

                'realized_roi' => $soldInvested > 0
                    ? round(($realizedProfit / $soldInvested) * 100, 2)
                    : 0,

                'cost_basis_items' => $costBasisItems,
                'incomplete_cost_basis_items' => $incompleteCostBasisItems,

                'unrealized_items' => $unrealizedItems,
                'realized_items' => $realizedItems,
                'realized_sales' => $realizedSales,
                'incomplete_realized_sales' => $incompleteRealizedItems,

                'accounting_complete' => $incompleteCostBasisItems === 0
                    && $incompleteRealizedItems === 0,
            ],
        ];
    }
    
    /**
     * Lightweight accounting calculation specifically for the portfolio page.
     * Keeps the same accounting rules as calculate(), but aggregates
     * transactions in SQL instead of loading every transaction model.
     */
    public function calculatePortfolio(User $user, ?string $game = null): array
    {
        $skins = $user->skins()
            ->when($game !== null, fn ($query) => $query->where('game', $game))
            ->select([
                'id',
                'status',
                'game',
                'market_hash_name',
                'weapon_name',
                'skin_name',
                'exterior',
                'rarity',
                'float_value',
                'paint_seed',
                'is_stattrak',
                'is_souvenir',
                'marketable',
                'tradable',
                'trade_protected',
                'trade_protection_text',
                'asset_id',
                'image_url',
                'acquired_at',
                'current_price',
'last_trusted_price',
'price_status',
'price_updated_at',
'price_verified_at',
'current_price_currency',
            ])
            ->orderBy('id')->get()->reject(fn ($skin) => $skin->tradable === false && $skin->marketable === false && $skin->trade_protected !== true)->values();

        $trustedListings = $this->trustedListingCounts($skins);

        $aggregateTransactions = function (string $type) use ($user, $game) {
            return DB::table('transactions')
                ->where('user_id', $user->id)
                ->where('type', $type)
                ->when($game !== null, fn ($query) => $query->where('game', $game))
                ->whereNotNull('skin_id')
                ->select('skin_id')
                ->selectRaw('COUNT(*) as transaction_count')
                ->selectRaw('COUNT(amount_dkk) as amount_count')
                ->selectRaw('COUNT(fee_dkk) as fee_count')
                ->selectRaw(
                    'SUM(amount_dkk + fee_dkk) as total_cost'
                )
                ->selectRaw(
                    'SUM(amount_dkk - fee_dkk) as total_proceeds'
                )
                ->groupBy('skin_id')
                ->get()
                ->keyBy('skin_id');
        };

        $purchases = $aggregateTransactions('purchase');
        $sales = $aggregateTransactions('sale');

        $totalInvested = 0.0;
        $ownedInvested = 0.0;
        $soldInvested = 0.0;

        $currentValue = 0.0;
        $unrealizedProfit = 0.0;
        $realizedProfit = 0.0;

        $pricedItems = 0;
        $unpricedItems = 0;

        $costBasisItems = 0;
        $incompleteCostBasisItems = 0;

        $unrealizedItems = 0;
        $realizedItems = 0;
        $incompleteRealizedItems = 0;
        $realizedSales = 0;

        $ownedCount = 0;
        $skinAccounting = [];

        foreach ($skins as $skin) {
            $purchase = $purchases->get($skin->id);
            $sale = $sales->get($skin->id);

            $purchaseCount = (int) ($purchase->transaction_count ?? 0);
            $saleCount = (int) ($sale->transaction_count ?? 0);

            $purchaseComplete = $purchaseCount > 0
                && (int) $purchase->amount_count === $purchaseCount
                && (int) $purchase->fee_count === $purchaseCount;

            $saleComplete = $saleCount > 0
                && (int) $sale->amount_count === $saleCount
                && (int) $sale->fee_count === $saleCount;

            $costBasis = $purchaseComplete
                ? (float) $purchase->total_cost
                : null;

            $saleProceeds = $saleComplete
                ? (float) $sale->total_proceeds
                : null;

           $listingKey = ($skin->game ?: 'cs2') . '|' . ($skin->market_hash_name ?: '');
$listingCount = (int) ($trustedListings[$listingKey] ?? 0);
$priceIsRecent = $skin->price_verified_at !== null
    && $skin->price_verified_at->greaterThanOrEqualTo(now()->subDay());

$hasCurrentPrice = $skin->status === 'owned'
    && $skin->last_trusted_price !== null
    && $skin->price_status === 'verified'
    && $listingCount >= 5
    && $priceIsRecent;

$currentPrice = $hasCurrentPrice
    ? (float) $skin->last_trusted_price
    : null;

if (!$hasCurrentPrice) {
    $skin->setAttribute('current_price', null);
    $skin->setAttribute('last_trusted_price', null);
    $skin->setAttribute('price_status', 'uncertain');
    $skin->setAttribute(
        'price_flag_reason',
        $listingCount < 5
            ? 'A valuation requires at least five active marketplace listings.'
            : 'The last verified valuation is older than 24 hours or is not verified.'
    );
}
if ($hasCurrentPrice) {
    $currentValue += $currentPrice;
}

            $profit = null;
            $returnPercent = null;

            if ($skin->status === 'owned') {
                $ownedCount++;

                if ($hasCurrentPrice) {
                    $pricedItems++;
                } else {
                    $unpricedItems++;
                }
            }

            if ($costBasis !== null) {
                $totalInvested += $costBasis;
                $costBasisItems++;

                if ($skin->status === 'owned') {
                    $ownedInvested += $costBasis;

                    if ($hasCurrentPrice) {
                        $profit = $currentPrice - $costBasis;

                        $returnPercent = $costBasis > 0
                            ? ($profit / $costBasis) * 100
                            : null;

                        
                        $unrealizedProfit += $profit;
                        $unrealizedItems++;
                    }
                } elseif ($skin->status === 'sold') {
                    $soldInvested += $costBasis;

                    if ($saleComplete) {
                        $profit = $saleProceeds - $costBasis;

                        $returnPercent = $costBasis > 0
                            ? ($profit / $costBasis) * 100
                            : null;

                        $realizedProfit += $profit;
                        $realizedItems++;
                        $realizedSales += $saleCount;
                    } else {
                        $incompleteRealizedItems++;
                    }
                }
            } else {
                $incompleteCostBasisItems++;

                if ($skin->status === 'sold') {
                    $incompleteRealizedItems++;
                }
            }

            $skinAccounting[$skin->id] = [
                'cost_basis' => $costBasis !== null
                    ? round($costBasis, 2)
                    : null,
                'sale_proceeds' => $saleProceeds !== null
                    ? round($saleProceeds, 2)
                    : null,
                'current_value' => $currentPrice !== null
                    ? round($currentPrice, 2)
                    : null,
                'profit' => $profit !== null
                    ? round($profit, 2)
                    : null,
                'return_percent' => $returnPercent !== null
                    ? round($returnPercent, 2)
                    : null,
                'purchase_data_complete' => $purchaseComplete,
                'sales_data_complete' => $saleComplete,
            ];
        }

        $totalProfit = $realizedProfit + $unrealizedProfit;

        return [
            'skins' => $skins
                ->where('status', 'owned')
                ->values(),

            'skin_accounting' => $skinAccounting,

            'metrics' => [
                'total_items' => $ownedCount,
                'priced_items' => $pricedItems,
                'unpriced_items' => $unpricedItems,

                'current_value' => round($currentValue, 2),
                'total_invested' => round($totalInvested, 2),
                'owned_invested' => round($ownedInvested, 2),
                'sold_invested' => round($soldInvested, 2),

                'unrealized_profit' => round($unrealizedProfit, 2),
                'realized_profit' => round($realizedProfit, 2),
                'total_profit' => round($totalProfit, 2),

                'roi' => $totalInvested > 0
                    ? round(($totalProfit / $totalInvested) * 100, 2)
                    : 0,

                'unrealized_roi' => $ownedInvested > 0
                    ? round(($unrealizedProfit / $ownedInvested) * 100, 2)
                    : 0,

                'realized_roi' => $soldInvested > 0
                    ? round(($realizedProfit / $soldInvested) * 100, 2)
                    : 0,

                'cost_basis_items' => $costBasisItems,
                'incomplete_cost_basis_items' => $incompleteCostBasisItems,

                'unrealized_items' => $unrealizedItems,
                'realized_items' => $realizedItems,
                'realized_sales' => $realizedSales,
                'incomplete_realized_sales' => $incompleteRealizedItems,

                'accounting_complete' => $incompleteCostBasisItems === 0
                    && $incompleteRealizedItems === 0,
            ],
        ];
    }


    /**
     * Listing depth is checked independently of historical price validation.
     * A quote is not used in portfolio valuation unless Skinport currently
     * reports at least five available listings for the exact game/item.
     */
    private function trustedListingCounts(Collection $skins): array
    {
        $names = $skins->pluck('market_hash_name')->filter()->unique()->values();
        $games = $skins->pluck('game')->filter()->unique()->values();

        if ($names->isEmpty() || $games->isEmpty()) {
            return [];
        }

        return DB::table('market_items')
            ->whereIn('game', $games)
            ->whereIn('market_hash_name', $names)
            ->where('source', 'Skinport')
            ->where('currency', 'DKK')
            ->whereNotNull('quantity')
            ->where('quantity', '>=', 5)
            ->whereNotNull('last_updated')
            ->where('last_updated', '>=', now()->subDay())
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->get(['game', 'market_hash_name', 'quantity'])
            ->mapWithKeys(fn ($item) => [
                $item->game . '|' . $item->market_hash_name => (int) $item->quantity,
            ])
            ->all();
    }

}
