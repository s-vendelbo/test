<?php

namespace App\Http\Controllers;

use App\Models\Skin;
use App\Services\CurrencyConverter;
use App\Services\PortfolioAccountingService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Throwable;
use App\Models\Transaction;
class TransactionController extends Controller
{
    public function index(
        Request $request,
        PortfolioAccountingService $accounting
    ) {
        $user = $request->user();
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

        $result = $accounting->calculate($user, $game);

        $transactions = $result['transactions']
            ->sortByDesc('occurred_at')
            ->values();

        $skins = $result['skins']
            ->where('status', 'owned')
            ->sortBy('market_hash_name')
            ->values();

        $purchases = $transactions->where('type', 'purchase');
        $sales = $transactions->where('type', 'sale');

        $totalSalesDkk = $sales
            ->filter(fn ($sale) => $sale->amount_dkk !== null)
            ->sum('amount_dkk');

        $netSalesDkk = $sales
            ->filter(fn ($sale) =>
                $sale->amount_dkk !== null
                && $sale->fee_dkk !== null
            )
            ->sum(fn ($sale) =>
                (float) $sale->amount_dkk
                - (float) $sale->fee_dkk
            );

        $totalPurchasesDkk = $purchases
            ->filter(fn ($purchase) => $purchase->amount_dkk !== null)
            ->sum('amount_dkk');

        $totalFeesDkk = $transactions
            ->filter(fn ($transaction) => $transaction->fee_dkk !== null)
            ->sum('fee_dkk');

        $pendingConversions = $transactions
            ->filter(fn ($transaction) =>
                $transaction->amount_dkk === null
                || $transaction->fee_dkk === null
            )
            ->count();

        return Inertia::render('Transactions', [
            'transactions' => $transactions,
            'skins' => $skins,
            'game' => $game,
            'summary' => [
                'purchases' => $purchases->count(),
                'sales' => $sales->count(),
                'total_purchases_dkk' => round((float) $totalPurchasesDkk, 2),
                'total_sales_dkk' => round((float) $totalSalesDkk, 2),
                'net_sales_dkk' => round((float) $netSalesDkk, 2),
                'total_fees_dkk' => round((float) $totalFeesDkk, 2),
                'pending_conversions' => $pendingConversions,
                'realized_profit_dkk' => $result['metrics']['realized_profit'],
                'realized_sales' => $result['metrics']['realized_sales'],
            ],
        ]);
    }

    public function purchase(
        Request $request,
        string $game,
        Skin $skin,
        CurrencyConverter $converter
    ) {
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

        abort_unless(
            $skin->user_id === $request->user()->id && $skin->game === $game,
            404
        );

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0', 'max:999999999'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'currency' => ['nullable', 'in:USD,EUR,GBP,DKK'],
            'occurred_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $purchaseCurrency = $validated['currency'] ?? 'EUR';

        $purchase = [
            'skin_id' => $skin->id,
            'skin_name' => $skin->market_hash_name,
            'type' => 'purchase',
            'amount' => $validated['amount'],
            'fee' => $validated['fee'] ?? 0,
            'currency' => $purchaseCurrency,
            'occurred_at' => $validated['occurred_at'],
            'notes' => $validated['notes'] ?? null,
        ];

        try {
            $date = Carbon::parse($validated['occurred_at'])->toDateString();

            $conversion = $converter->rateToDkk(
                $purchaseCurrency,
                $date
            );

            $rate = (float) $conversion['rate'];

            $purchase['exchange_rate_to_dkk'] = $rate;
            $purchase['amount_dkk'] = round(
                (float) $validated['amount'] * $rate,
                2
            );
            $purchase['fee_dkk'] = round(
                (float) ($validated['fee'] ?? 0) * $rate,
                2
            );
        } catch (Throwable $exception) {
            Log::warning('Purchase currency conversion deferred.', [
                'skin_id' => $skin->id,
                'currency' => $purchaseCurrency,
                'error' => $exception->getMessage(),
            ]);
        }

        $createdPurchaseId = DB::transaction(function () use ($request, $skin, $purchase, $validated, $game) {
            $lockedSkin = $request->user()
                ->skins()
                ->whereKey($skin->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedSkin->game !== $game) {
                abort(404);
            }

            if ($lockedSkin->status !== 'owned') {
                throw ValidationException::withMessages([
                    'skin' => 'Only an owned skin can receive a purchase record.',
                ]);
            }

            $alreadyPurchased = $request->user()
                ->transactions()
                ->where('skin_id', $lockedSkin->id)
                ->where('type', 'purchase')
                ->exists();

            if ($alreadyPurchased) {
                throw ValidationException::withMessages([
                    'skin' => 'A purchase transaction already exists for this skin.',
                ]);
            }

            $purchase['game'] = $game;
            $createdPurchase = $request->user()->transactions()->create($purchase);

            $lockedSkin->update([
                'purchase_price' => $validated['amount'],
                'purchase_currency' => $purchase['currency'],
                'acquired_at' => Carbon::parse($validated['occurred_at']),
            ]);
        
            return $createdPurchase->id;
        });

        if ($request->expectsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Purchase recorded successfully.',
                'transaction_id' => $createdPurchaseId,
                'accounting' => app(\App\Services\PortfolioAccountingService::class)
                    ->calculatePortfolio($request->user(), $game)['skin_accounting'][$skin->id] ?? [],
            ]);
        }

        return redirect()
            ->route('game.transactions.index', ['game' => $game])
            ->with('success', 'Purchase recorded successfully.');
    }

    public function sell(
        Request $request,
        Skin $skin,
        CurrencyConverter $converter
    ) {
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

        abort_unless(
            $skin->user_id === $request->user()->id && $skin->game === $game,
            404
        );

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'currency' => ['nullable', 'in:USD,EUR,GBP,DKK'],
            'occurred_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $sale = [
            'skin_id' => $skin->id,
            'skin_name' => $skin->market_hash_name,
            'type' => 'sale',
            'amount' => $validated['amount'],
            'fee' => $validated['fee'] ?? 0,
            'currency' => $validated['currency'],
            'occurred_at' => $validated['occurred_at'],
            'notes' => $validated['notes'] ?? null,
        ];

        try {
            $date = Carbon::parse($validated['occurred_at'])->toDateString();

            $conversion = $converter->rateToDkk(
                $validated['currency'],
                $date
            );

            $rate = (float) $conversion['rate'];

            $sale['exchange_rate_to_dkk'] = $rate;
            $sale['amount_dkk'] = round(
                (float) $validated['amount'] * $rate,
                2
            );
            $sale['fee_dkk'] = round(
                (float) ($validated['fee'] ?? 0) * $rate,
                2
            );
        } catch (Throwable $exception) {
            Log::warning('Sale currency conversion deferred.', [
                'skin_id' => $skin->id,
                'currency' => $validated['currency'],
                'error' => $exception->getMessage(),
            ]);
        }

        DB::transaction(function () use ($request, $skin, $sale, $game) {
            $lockedSkin = $request->user()
                ->skins()
                ->whereKey($skin->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedSkin->game !== $game) {
                abort(404);
            }

            if ($lockedSkin->status !== 'owned') {
                throw ValidationException::withMessages([
                    'skin' => 'This skin has already been sold.',
                ]);
            }

            $alreadySold = $request->user()
                ->transactions()
                ->where('skin_id', $lockedSkin->id)
                ->where('type', 'sale')
                ->exists();

            if ($alreadySold) {
                throw ValidationException::withMessages([
                    'skin' => 'A sale transaction already exists for this skin.',
                ]);
            }

            
            $sale['game'] = $game;
$request->user()->transactions()->create($sale);

$request->user()->portfolioActivities()->create([
    'skin_id' => $lockedSkin->id,
                'game' => $game,
    'market_hash_name' => $lockedSkin->market_hash_name,
    'skin_name' => $lockedSkin->skin_name,
    'image_url' => $lockedSkin->image_url,
    'type' => 'removed',
    'quantity' => 1,
    'source' => 'sale',
    'unit_value_dkk' => (
        $lockedSkin->current_price !== null
        && $lockedSkin->current_price_currency === 'DKK'
    ) ? $lockedSkin->current_price : null,
    'occurred_at' => $sale['occurred_at'],
]);

$lockedSkin->update([
    'status' => 'sold',
]);
  });

        if ($request->expectsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Sale recorded successfully.',
            ]);
        }

        return redirect()
            ->route('game.transactions.index', ['game' => $game])
            ->with('success', 'Sale recorded successfully.');
    }

    public function update(
        Request $request,
        Transaction $transaction,
        CurrencyConverter $converter
    ) {
        $game = $request->segment(1);
        $game = in_array($game, ['cs2', 'rust', 'tf2'], true) ? $game : 'cs2';

        // Only allow users to edit their own transactions.
        abort_unless(
            $transaction->user_id === $request->user()->id,
            404
        );
        $transactionGame = $transaction->game ?? $transaction->skin?->game;
        abort_unless($transactionGame === $game, 404);
        abort_unless($transaction->skin === null || $transaction->skin->game === $game, 404);


        if (!in_array($transaction->type, ['purchase', 'sale'], true)) {
            abort(404);
        }


        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'currency' => ['nullable', 'in:USD,EUR,GBP,DKK'],
            'occurred_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $amount = (float) $validated['amount'];
        $fee = (float) ($validated['fee'] ?? 0);

        // Recalculate the DKK values using the new date and currency.
        $conversionData = [
            'exchange_rate_to_dkk' => null,
            'amount_dkk' => null,
            'fee_dkk' => null,
        ];

        try {
            $conversion = $converter->rateToDkk(
                $validated['currency'],
                Carbon::parse($validated['occurred_at'])->toDateString()
            );

            $rate = (float) $conversion['rate'];

            $conversionData = [
                'exchange_rate_to_dkk' => $rate,
                'amount_dkk' => round($amount * $rate, 2),
                'fee_dkk' => round($fee * $rate, 2),
            ];
        } catch (Throwable $exception) {
            Log::warning('Transaction currency conversion deferred.', [
                'transaction_id' => $transaction->id,
                'error' => $exception->getMessage(),
            ]);
        }

        DB::transaction(function () use (
            $request,
            $transaction,
            $validated,
            $amount,
            $fee,
            $conversionData,
            $game
        ) {
            $lockedTransaction = $request->user()
                ->transactions()
                ->whereKey($transaction->id)
                ->lockForUpdate()
                ->firstOrFail();

            $lockedSkin = null;

            if ($lockedTransaction->skin_id !== null) {
                $lockedSkin = $request->user()
                    ->skins()
                    ->whereKey($lockedTransaction->skin_id)
                    ->lockForUpdate()
                    ->first();
            }
            abort_unless(
                ($lockedTransaction->game ?? $lockedSkin?->game) === $game,
                404
            );
            abort_unless(
                $lockedSkin === null || $lockedSkin->game === $game,
                404
            );


            // Do not allow duplicate purchase records.
            if ($lockedTransaction->type === 'purchase' && $lockedSkin) {
                $duplicatePurchase = $request->user()
                    ->transactions()
                    ->where('skin_id', $lockedSkin->id)
                    ->where('type', 'purchase')
                    ->where('id', '!=', $lockedTransaction->id)
                    ->exists();

                if ($duplicatePurchase) {
                    throw ValidationException::withMessages([
                        'transaction' => 'Another purchase already exists for this skin.',
                    ]);
                }
            }

            $lockedTransaction->update(array_merge([
                'amount' => $amount,
                'fee' => $fee,
                'currency' => $validated['currency'],
                'occurred_at' => Carbon::parse($validated['occurred_at']),
                'notes' => $validated['notes'] ?? null,
            ], $conversionData));

            // Keep the skin's purchase information in sync.
            // Never change its current market price.
            if ($lockedTransaction->type === 'purchase' && $lockedSkin) {
                $lockedSkin->update([
                    'purchase_price' => $amount,
                    'purchase_currency' => $validated['currency'],
                    'acquired_at' => Carbon::parse($validated['occurred_at']),
                ]);
            }
        });

        return redirect()
            ->route('game.transactions.index', ['game' => $game])
            ->with('success', 'Transaction updated successfully.');
    }

public function bulkPurchase(
    Request $request,
    CurrencyConverter $converter
) {
    $game = $request->segment(1);
    abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

    $validated = $request->validate([
        'market_hash_name' => ['required', 'string', 'max:255'],
        'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
        'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
        'currency' => ['nullable', 'in:USD,EUR,GBP,DKK'],
        'occurred_at' => ['required', 'date'],
    ]);

    $user = $request->user();
    $amount = (float) $validated['amount'];
    $fee = (float) ($validated['fee'] ?? 0);
    $date = Carbon::parse($validated['occurred_at']);

    $conversionData = [
        'exchange_rate_to_dkk' => null,
        'amount_dkk' => null,
        'fee_dkk' => null,
    ];

    try {
        $conversion = $converter->rateToDkk(
            $validated['currency'],
            $date->toDateString()
        );

        $rate = (float) $conversion['rate'];

        $conversionData = [
            'exchange_rate_to_dkk' => $rate,
            'amount_dkk' => round($amount * $rate, 2),
            'fee_dkk' => round($fee * $rate, 2),
        ];
    } catch (Throwable $exception) {
        Log::warning('Bulk purchase currency conversion deferred.', [
            'currency' => $validated['currency'],
            'error' => $exception->getMessage(),
        ]);
    }

    $updatedCount = DB::transaction(function () use (
        $user,
        $validated,
        $amount,
        $fee,
        $date,
        $conversionData,
        $game
    ) {
        $skins = $user->skins()
            ->where('game', $game)
            ->where('status', 'owned')
            ->where('market_hash_name', $validated['market_hash_name'])
            ->lockForUpdate()
            ->get();

        if ($skins->isEmpty()) {
            throw ValidationException::withMessages([
                'market_hash_name' => 'No matching owned skins were found.',
            ]);
        }

        foreach ($skins as $skin) {
            $purchases = $user->transactions()
                ->where('skin_id', $skin->id)
                ->where('type', 'purchase')
                ->lockForUpdate()
                ->get();

            if ($purchases->count() > 1) {
                throw ValidationException::withMessages([
                    'bulk_purchase' => 'A skin has multiple purchase records. No changes were saved.',
                ]);
            }

            $purchaseData = array_merge([
                'skin_id' => $skin->id,
                'game' => $game,
                'skin_name' => $skin->market_hash_name,
                'type' => 'purchase',
                'amount' => $amount,
                'fee' => $fee,
                'currency' => $validated['currency'],
                'occurred_at' => $date,
            ], $conversionData);

            if ($purchases->isNotEmpty()) {
                $purchases->first()->update($purchaseData);
            } else {
                $user->transactions()->create($purchaseData);
            }

            $skin->update([
                'purchase_price' => $amount,
                'purchase_currency' => $validated['currency'],
                'acquired_at' => $date,
            ]);
        }

        return $skins->count();
    });

    return redirect()
        ->route('game.dashboard', ['game' => $game])
        ->with('success', "{$updatedCount} matching skins updated successfully.");
}


public function destroy(Request $request, string $game, Transaction $transaction)
{
    $game = $request->segment(1);
    abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

    abort_unless(
        $transaction->user_id === $request->user()->id
        && $transaction->game === $game
        && ($transaction->skin_id === null || $transaction->skin?->game === $game),
        404
    );

    if (!in_array($transaction->type, ['purchase', 'sale'], true)) {
        abort(404);
    }

    if ($request->expectsJson()) {
        abort_unless(
            $transaction->type === 'purchase'
            && (float) $transaction->amount === 0.0
            && $transaction->notes === 'Received as drop',
            404
        );
    }

    DB::transaction(function () use ($request, $transaction, $game) {
        $lockedTransaction = $request->user()
            ->transactions()
            ->whereKey($transaction->id)
            ->lockForUpdate()
            ->firstOrFail();

        $lockedSkin = null;

        if ($lockedTransaction->skin_id !== null) {
            $lockedSkin = $request->user()
                ->skins()
                ->whereKey($lockedTransaction->skin_id)
                ->lockForUpdate()
                ->first();
        }

        abort_unless($lockedTransaction->game === $game, 404);
        abort_unless(
            $lockedTransaction->skin_id === null
            || ($lockedSkin && $lockedSkin->game === $game),
            404
        );

        if ($lockedSkin) {
            if ($lockedTransaction->type === 'purchase') {
    $lockedSkin->update([
        'purchase_price' => null,
        'acquired_at' => null,
    ]);
}

                       if ($lockedTransaction->type === 'sale') {
                $request->user()->portfolioActivities()->create([
                    'skin_id' => $lockedSkin->id,
                    'game' => $game,
                    'market_hash_name' => $lockedSkin->market_hash_name,
                    'skin_name' => $lockedSkin->skin_name,
                    'image_url' => $lockedSkin->image_url,
                    'type' => 'added',
                    'quantity' => 1,
                    'source' => 'sale_reversed',
                    'unit_value_dkk' => (
                        $lockedSkin->current_price !== null
                        && $lockedSkin->current_price_currency === 'DKK'
                    ) ? $lockedSkin->current_price : null,
                    'occurred_at' => now(),
                ]);

                $lockedSkin->update([
                    'status' => 'owned',
                ]);
            }
        }

        $lockedTransaction->delete();
    });

    if ($request->expectsJson()) {
        return response()->json([
            'success' => true,
            'message' => 'Transaction deleted successfully.',
        ]);
    }

    return redirect()
        ->route('game.transactions.index', ['game' => $game])
        ->with('success', 'Transaction deleted successfully.');
}


}
