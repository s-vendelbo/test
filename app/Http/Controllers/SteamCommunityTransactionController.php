<?php

namespace App\Http\Controllers;

use App\Models\SteamInventoryItem;
use App\Models\Transaction;
use App\Services\CurrencyConverter;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Throwable;

class SteamCommunityTransactionController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        $transactions = $user->transactions()
            ->with('steamInventoryItem:id,name,market_hash_name')
            ->where('game', 'steam')
            ->orderByDesc('occurred_at')
            ->orderByDesc('id')
            ->get();

        $items = $user->steamInventoryItems()
            ->where('app_id', '753')
            ->where('context_id', '6')
            ->orderBy('name')
            ->get([
                'id', 'name', 'market_hash_name', 'quantity',
                'market_price_dkk', 'market_price_usd',
                'is_marketable', 'is_tradable',
            ]);

        $purchases = $transactions->where('type', 'purchase');
        $sales = $transactions->where('type', 'sale');

        $totalPurchasesDkk = $purchases
            ->filter(fn ($t) => $t->amount_dkk !== null)
            ->sum('amount_dkk');

        $totalSalesDkk = $sales
            ->filter(fn ($t) => $t->amount_dkk !== null)
            ->sum('amount_dkk');

        $netSalesDkk = $sales
            ->filter(fn ($t) => $t->amount_dkk !== null && $t->fee_dkk !== null)
            ->sum(fn ($t) => (float) $t->amount_dkk - (float) $t->fee_dkk);

        $totalFeesDkk = $transactions
            ->filter(fn ($t) => $t->fee_dkk !== null)
            ->sum('fee_dkk');

        $pendingConversions = $transactions
            ->filter(fn ($t) => $t->amount_dkk === null || $t->fee_dkk === null)
            ->count();

        return Inertia::render('Transactions', [
            'game' => 'steam',
            'skins' => [],
            'steamItems' => $items,
            'transactions' => $transactions,
            'summary' => [
                'purchases' => $purchases->count(),
                'sales' => $sales->count(),
                'total_purchases_dkk' => round((float) $totalPurchasesDkk, 2),
                'total_sales_dkk' => round((float) $totalSalesDkk, 2),
                'net_sales_dkk' => round((float) $netSalesDkk, 2),
                'total_fees_dkk' => round((float) $totalFeesDkk, 2),
                'pending_conversions' => $pendingConversions,
                'realized_profit_dkk' => null,
                'realized_sales' => 0,
            ],
        ]);
    }

    public function purchase(
        Request $request,
        SteamInventoryItem $item,
        CurrencyConverter $converter
    ) {
        $this->assertOwnedSteamItem($request, $item);

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
            'amount' => ['required', 'numeric', 'min:0', 'max:999999999'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'currency' => ['nullable', 'in:USD,EUR,GBP,DKK'],
            'occurred_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $currency = $validated['currency'] ?? 'EUR';
        $purchase = $this->convertedValues(
            $converter,
            $validated,
            $currency,
            'Steam purchase'
        );

        $request->user()->transactions()->create(array_merge($purchase, [
            'game' => 'steam',
            'steam_inventory_item_id' => $item->id,
            'skin_name' => $item->market_hash_name ?: $item->name,
            'type' => 'purchase',
            'quantity' => $validated['quantity'],
        ]));

        return redirect()
            ->route('steam-community.transactions.index')
            ->with('success', 'Steam purchase recorded.');
    }

    public function sell(
        Request $request,
        SteamInventoryItem $item,
        CurrencyConverter $converter
    ) {
        $this->assertOwnedSteamItem($request, $item);

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:1000000'],
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'currency' => ['nullable', 'in:USD,EUR,GBP,DKK'],
            'occurred_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $currency = $validated['currency'] ?? 'EUR';
        $sale = $this->convertedValues(
            $converter,
            $validated,
            $currency,
            'Steam sale'
        );

        DB::transaction(function () use ($request, $item, $validated, $sale) {
            $lockedItem = $request->user()
                ->steamInventoryItems()
                ->whereKey($item->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ((int) $lockedItem->quantity < (int) $validated['quantity']) {
                throw ValidationException::withMessages([
                    'quantity' => 'The sale quantity exceeds the available inventory quantity.',
                ]);
            }

            $request->user()->transactions()->create(array_merge($sale, [
                'game' => 'steam',
                'steam_inventory_item_id' => $lockedItem->id,
                'skin_name' => $lockedItem->market_hash_name ?: $lockedItem->name,
                'type' => 'sale',
                'quantity' => $validated['quantity'],
            ]));

            $lockedItem->decrement('quantity', (int) $validated['quantity']);
        });

        return redirect()
            ->route('steam-community.transactions.index')
            ->with('success', 'Steam sale recorded.');
    }

    public function update(
        Request $request,
        Transaction $transaction,
        CurrencyConverter $converter
    ) {
        $this->assertOwnedSteamTransaction($request, $transaction);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0', 'max:999999999'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'currency' => ['required', 'in:USD,EUR,GBP,DKK'],
            'occurred_at' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $converted = $this->convertedValues(
            $converter,
            $validated,
            $validated['currency'],
            'Steam transaction edit'
        );

        $transaction->update($converted);

        return redirect()
            ->route('steam-community.transactions.index')
            ->with('success', 'Steam transaction updated.');
    }

    public function destroy(Request $request, Transaction $transaction)
    {
        $this->assertOwnedSteamTransaction($request, $transaction);

        DB::transaction(function () use ($request, $transaction) {
            $lockedTransaction = $request->user()
                ->transactions()
                ->whereKey($transaction->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedTransaction->type === 'sale'
                && $lockedTransaction->steam_inventory_item_id !== null) {
                $item = $request->user()
                    ->steamInventoryItems()
                    ->whereKey($lockedTransaction->steam_inventory_item_id)
                    ->lockForUpdate()
                    ->first();

                if ($item) {
                    $item->increment('quantity', (int) $lockedTransaction->quantity);
                }
            }

            $lockedTransaction->delete();
        });

        return redirect()
            ->route('steam-community.transactions.index')
            ->with('success', 'Steam transaction deleted.');
    }

    private function assertOwnedSteamItem(
        Request $request,
        SteamInventoryItem $item
    ): void {
        abort_unless(
            $item->user_id === $request->user()->id
            && (string) $item->app_id === '753'
            && (string) $item->context_id === '6',
            404
        );
    }

    private function assertOwnedSteamTransaction(
        Request $request,
        Transaction $transaction
    ): void {
        abort_unless(
            $transaction->user_id === $request->user()->id
            && $transaction->game === 'steam'
            && in_array($transaction->type, ['purchase', 'sale'], true),
            404
        );
    }

    private function convertedValues(
        CurrencyConverter $converter,
        array $validated,
        string $currency,
        string $context
    ): array {
        $values = [
            'amount' => $validated['amount'],
            'fee' => $validated['fee'] ?? 0,
            'currency' => $currency,
            'occurred_at' => Carbon::parse($validated['occurred_at']),
            'notes' => $validated['notes'] ?? null,
            'exchange_rate_to_dkk' => null,
            'amount_dkk' => null,
            'fee_dkk' => null,
        ];

        try {
            $conversion = $converter->rateToDkk(
                $currency,
                Carbon::parse($validated['occurred_at'])->toDateString()
            );

            $rate = (float) $conversion['rate'];

            $values['exchange_rate_to_dkk'] = $rate;
            $values['amount_dkk'] = round((float) $validated['amount'] * $rate, 2);
            $values['fee_dkk'] = round((float) ($validated['fee'] ?? 0) * $rate, 2);
        } catch (Throwable $exception) {
            Log::warning($context.' currency conversion deferred.', [
                'currency' => $currency,
                'error' => $exception->getMessage(),
            ]);
        }

        return $values;
    }
}