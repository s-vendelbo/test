<?php

namespace App\Services;

use App\Models\PriceAlert;
use App\Models\WatchlistItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class PriceAlertService
{
    public function __construct(
        private CurrencyConverter $converter
    ) {
    }

    public function check(): int
    {
        $triggered = 0;

        WatchlistItem::query()
            ->with('marketItem')
            ->whereNotNull('target_price')
            ->chunkById(200, function ($items) use (&$triggered) {
                foreach ($items as $watchlistItem) {
                    $marketItem = $watchlistItem->marketItem;

                    if (
                        !$marketItem
                        || $marketItem->min_price === null
                    ) {
                        continue;
                    }

                    /*
                     * Watchlist target prices are stored in DKK.
                     * Convert the current market price to DKK
                     * before comparing the two values.
                     */
                    try {
                        $currency = strtoupper(
                            $marketItem->currency ?: 'DKK'
                        );

                        $conversion = $this->converter->rateToDkk(
                            $currency
                        );

                        $currentPriceDkk = round(
                            (float) $marketItem->min_price
                            * (float) $conversion['rate'],
                            2
                        );
                    } catch (Throwable $exception) {
                        Log::warning(
                            'Price alert skipped because currency conversion failed.',
                            [
                                'watchlist_item_id' => $watchlistItem->id,
                                'market_item_id' => $marketItem->id,
                                'currency' => $marketItem->currency,
                                'error' => $exception->getMessage(),
                            ]
                        );

                        continue;
                    }

                    $targetPriceDkk = (float) $watchlistItem->target_price;

                    $alert = PriceAlert::query()
                        ->where('user_id', $watchlistItem->user_id)
                        ->where('market_item_id', $marketItem->id)
                        ->where('is_triggered', false)
                        ->first();

                    if (!$alert) {
                        $alert = PriceAlert::create([
                            'user_id' => $watchlistItem->user_id,
                            'market_item_id' => $marketItem->id,
                            'target_price' => $targetPriceDkk,
                        ]);
                    } else {
                        $alert->update([
                            'target_price' => $targetPriceDkk,
                        ]);
                    }

                    if ($currentPriceDkk <= $targetPriceDkk) {
                        DB::transaction(function () use (
                            $alert,
                            $currentPriceDkk,
                            &$triggered
                        ) {
                            $lockedAlert = PriceAlert::query()
                                ->whereKey($alert->id)
                                ->lockForUpdate()
                                ->first();

                            if (
                                !$lockedAlert
                                || $lockedAlert->is_triggered
                            ) {
                                return;
                            }

                            $lockedAlert->update([
                                'is_triggered' => true,
                                'triggered_price' => $currentPriceDkk,
                                'triggered_at' => now(),
                            ]);

                            $triggered++;
                        });
                    }
                }
            });

        return $triggered;
    }
}
