<?php

namespace App\Console\Commands;

use App\Models\Transaction;
use App\Services\CurrencyConverter;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Throwable;

class BackfillTransactionCurrency extends Command
{
    protected $signature = 'transactions:backfill-currency';

    protected $description = 'Convert historical transactions into DKK';

    public function handle(CurrencyConverter $converter): int
    {
        $updated = 0;
        $failed = 0;

        $this->info('Converting historical transactions into DKK...');

        Transaction::whereNull('amount_dkk')
            ->orWhereNull('fee_dkk')
            ->chunkById(100, function ($transactions) use (
                $converter,
                &$updated,
                &$failed
            ) {
                foreach ($transactions as $transaction) {
                    try {
                        $conversion = $converter->convertToDkk(
                            (float) $transaction->amount,
                            $transaction->currency,
                            $transaction->occurred_at?->toDateString()
                        );

                        $fee = $converter->convertToDkk(
                            (float) $transaction->fee,
                            $transaction->currency,
                            $transaction->occurred_at?->toDateString()
                        );

                        $transaction->update([
                            'exchange_rate_to_dkk' => $conversion['rate'],
                            'amount_dkk' => $conversion['amount_dkk'],
                            'fee_dkk' => $fee['amount_dkk'],
                        ]);

                        $updated++;
                    } catch (Throwable $exception) {
                        $failed++;

                        Log::warning('Transaction currency conversion failed', [
                            'transaction_id' => $transaction->id,
                            'message' => $exception->getMessage(),
                        ]);
                    }
                }
            });

        $this->info("Transactions converted: {$updated}");
        $this->info("Transactions requiring attention: {$failed}");

        return $failed > 0 ? self::FAILURE : self::SUCCESS;
    }
}
