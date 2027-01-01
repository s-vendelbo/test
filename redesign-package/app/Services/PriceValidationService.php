<?php

namespace App\Services;

use App\Models\MarketItem;
use App\Models\MarketPriceFlag;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class PriceValidationService
{
    private array $historyCache = [];
    private int $adaptiveDiagnosticsLogged = 0;

    public function preloadHistory(
        Collection $items,
        string $provider = 'Skinport',
        string $currency = 'DKK'
    ): void {
        foreach ($items->chunk(500) as $batch) {
            $ids = $batch->pluck('id')->all();

            foreach ($ids as $id) {
                $this->historyCache[$id . '|' . $provider . '|' . $currency] = [];
            }

            $ranked = DB::table('market_price_histories')
                ->selectRaw(
                    'market_item_id, price,
                    ROW_NUMBER() OVER (
                        PARTITION BY market_item_id
                        ORDER BY recorded_at DESC
                    ) AS rn'
                )
                ->whereIn('market_item_id', $ids)
                ->where('provider', $provider)
                ->where('currency', $currency)
                ->where('price', '>', 0)
                ->where('quantity', '>=', 5)
                ->where('recorded_at', '>=', now()->subDays(30))
                ->whereNotExists(function ($flags) use ($provider, $currency) {
                    $flags->selectRaw('1')
                        ->from('market_price_flags as flags')
                        ->whereColumn(
                            'flags.market_item_id',
                            'market_price_histories.market_item_id'
                        )
                        ->where('flags.provider', $provider)
                        ->where('flags.currency', $currency)
                        ->where('flags.status', 'suspicious')
                        ->whereNull('flags.reviewed_at')
                        ->where('flags.detected_at', '>=', now()->subHours(48))
                        ->whereRaw(
                            'ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)'
                        );
                });

            $historyRows = DB::query()
                ->fromSub($ranked, 'ranked')
                ->where('rn', '<=', 20)
                ->orderBy('rn')->get();

            foreach ($historyRows as $row) {
                $key = $row->market_item_id . '|' . $provider . '|' . $currency;
                $this->historyCache[$key][] = (float) $row->price;
            }
        }
    }

    public function validate(
        MarketItem $item,
        float $price,
        string $provider = 'Skinport',
        string $currency = 'DKK'
    ): array {
        if ($price <= 0) {
            return [
                'status' => 'uncertain',
                'reference_price' => null,
                'difference_percent' => null,
                'reason' => 'The observed price is zero or negative.',
            ];
        }

        // A plausible price with fewer than five active listings is too thin
        // to use as a trusted portfolio mark or market signal.
        if ((int) ($item->quantity ?? 0) < 5) {
            return [
                'status' => 'uncertain',
                'reference_price' => null,
                'difference_percent' => null,
                'reason' => 'Fewer than five active marketplace listings are available.',
            ];
        }

        if (!$item->last_updated || $item->last_updated->lessThan(now()->subDay())) {
            return [
                'status' => 'uncertain',
                'reference_price' => null,
                'difference_percent' => null,
                'reason' => 'The marketplace quote is older than 24 hours.',
            ];
        }

        $knownFlag = MarketPriceFlag::query()
            ->where('market_item_id', $item->id)
            ->where('provider', $provider)
            ->where('currency', $currency)
            ->where('status', 'suspicious')
            ->whereNull('reviewed_at')
            ->where('detected_at', '>=', now()->subHours(48))
            ->whereRaw(
                'ABS(observed_price - ?) <= GREATEST(ABS(observed_price) * 0.05, 0.02)',
                [$price]
            )
            ->latest('detected_at')
            ->first();

        if ($knownFlag) {
            $reference = $knownFlag->reference_price !== null
                ? (float) $knownFlag->reference_price
                : null;

            return [
                'status' => 'suspicious',
                'reference_price' => $reference,
                'difference_percent' => $reference && $reference > 0
                    ? round((($price - $reference) / $reference) * 100, 2)
                    : null,
                'reason' => 'Price matches a recently flagged suspicious observation.',
            ];
        }

        // Ignore harmless feed rounding/noise before consulting historical flags.
        // This prevents tiny changes (for example 302.37 -> 302.39 DKK) from
        // being blocked merely because the item has uncertain/flagged history.
        $currentPrice = (float) ($item->min_price ?? 0);
        if ($currentPrice > 0) {
            $absoluteChange = abs($price - $currentPrice);
            $changeRatio = $absoluteChange / $currentPrice;

            if ($changeRatio <= 0.02 || $absoluteChange <= 0.02) {
                return [
                    'status' => 'verified',
                    'reference_price' => round($currentPrice, 2),
                    'difference_percent' => round((($price - $currentPrice) / $currentPrice) * 100, 2),
                    'reason' => 'The observed price is within the small-change tolerance of the current catalogue price.',
                ];
            }
        }

        $cacheKey = $item->id . '|' . $provider . '|' . $currency;

        if (!array_key_exists($cacheKey, $this->historyCache)) {
            $this->historyCache[$cacheKey] = $item->priceHistory()
                ->where('provider', $provider)
                ->where('currency', $currency)
                ->where('price', '>', 0)
                ->where('quantity', '>=', 5)
                ->where('recorded_at', '>=', now()->subDays(30))
                ->whereNotExists(function ($flags) use ($provider, $currency) {
                    $flags->selectRaw('1')
                        ->from('market_price_flags as flags')
                        ->whereColumn(
                            'flags.market_item_id',
                            'market_price_histories.market_item_id'
                        )
                        ->where('flags.provider', $provider)
                        ->where('flags.currency', $currency)
                        ->where('flags.status', 'suspicious')
                        ->whereNull('flags.reviewed_at')
                        ->where('flags.detected_at', '>=', now()->subHours(48))
                        ->whereRaw(
                            'ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)'
                        );
                })
                ->orderByDesc('recorded_at')
                ->limit(20)
                ->pluck('price')
                ->map(fn ($value) => (float) $value)->values()->all();
        }

        $history = collect($this->historyCache[$cacheKey])
            ->filter(fn ($value) => is_numeric($value) && (float) $value > 0)
            ->map(fn ($value) => (float) $value)
            ->values();

        if ($history->count() < 5) {
            return [
                'status' => 'uncertain',
                'reference_price' => null,
                'difference_percent' => null,
                'reason' => 'Not enough historical observations for reliable validation.',
            ];
        }

        $values = $history->all();
        sort($values, SORT_NUMERIC);

        $count = count($values);
        $middle = intdiv($count, 2);

        $median = $count % 2 === 0
            ? ($values[$middle - 1] + $values[$middle]) / 2
            : $values[$middle];

        if ($median <= 0) {
            return [
                'status' => 'uncertain',
                'reference_price' => null,
                'difference_percent' => null,
                'reason' => 'Historical reference price is invalid.',
            ];
        }

                // Use the five newest observations and require consensus
        // before accepting a new historical price level.
        $recent = $history->take(5)->values();
        $recentSorted = $recent->sort()->values();
        $recentMedian = $median;
        $recentConsensus = false;

        if ($recentSorted->count() >= 3) {
            $recentCount = $recentSorted->count();
            $recentMiddle = intdiv($recentCount, 2);

            $recentMedian = $recentCount % 2 === 0
                ? ($recentSorted[$recentMiddle - 1] + $recentSorted[$recentMiddle]) / 2
                : $recentSorted[$recentMiddle];

            if ($recentMedian > 0) {
                $supportingObservations = $recent
                    ->filter(fn ($value) =>
                        abs($value - $recentMedian) / $recentMedian <= 0.12
                    )
                    ->count();

                $recentConsensus = $supportingObservations >= 3;
            }
        }

        $referencePrice = $recentConsensus
            ? $recentMedian
            : $median;

        // Calculate volatility from the relevant history window.
        $volatilityValues = $recentConsensus
            ? $recent->all()
            : $history->all();

        $deviations = array_map(
            fn ($value) => abs($value - $referencePrice),
            $volatilityValues
        );

        sort($deviations, SORT_NUMERIC);
        $deviationCount = count($deviations);
        $deviationMiddle = intdiv($deviationCount, 2);

        $mad = $deviationCount % 2 === 0
            ? ($deviations[$deviationMiddle - 1] + $deviations[$deviationMiddle]) / 2
            : $deviations[$deviationMiddle];

        $volatility = $mad / $referencePrice;

        // Adaptive tolerance: 25% minimum, 60% maximum.
        $tolerance = min(0.60, max(0.25, 3 * $volatility));

        $differencePercent = (($price - $referencePrice) / $referencePrice) * 100;
        $ratio = $price / $referencePrice;

        // Extreme changes remain suspicious regardless of volatility.
        if ($ratio < (1 / 3) || $ratio > 3) {
            $status = 'suspicious';
            $reason = 'The observed price differs from the historical reference by more than three times.';
        } elseif (abs($price - $referencePrice) / $referencePrice > $tolerance) {
            $status = 'uncertain';
            $reason = 'The observed price is outside the adaptive historical range.';
        } else {
            $status = 'verified';
            $reason = 'The observed price is within the adaptive historical range.';
        }
        // Temporary diagnostics: log only the first 20 adaptive-range rejections.
        if (
            $status === 'uncertain'
            && $reason === 'The observed price is outside the adaptive historical range.'
            && $this->adaptiveDiagnosticsLogged < 20
        ) {
            $this->adaptiveDiagnosticsLogged++;

            Log::info('Adaptive market price validation diagnostic', [
                'item' => $item->market_hash_name,
                'item_id' => $item->id,
                'provider' => $provider,
                'currency' => $currency,
                'incoming_price' => round($price, 2),
                'reference_price' => round($referencePrice, 2),
                'difference_percent' => round($differencePercent, 2),
                'tolerance_percent' => round($tolerance * 100, 2),
                'volatility_percent' => round($volatility * 100, 2),
                'history_count' => $history->count(),
                'recent_prices' => $recent->all(),
                'recent_median' => round($recentMedian, 2),
                'historical_median' => round($median, 2),
                'recent_consensus' => $recentConsensus,
            ]);
        }
        if ($status === 'suspicious') {
            $flag = MarketPriceFlag::query()
                ->where('market_item_id', $item->id)
                ->where('provider', $provider)
                ->where('currency', $currency)
                ->where('status', 'suspicious')->whereNull('reviewed_at')
                ->where('detected_at', '>=', now()->subDay())
                ->whereRaw(
                    'ABS(observed_price - ?) <= GREATEST(ABS(observed_price) * 0.05, 0.02)',
                    [$price]
                )
                ->latest('detected_at')
                ->first();

            if (!$flag) {
                $flag = new MarketPriceFlag();
            }

            $flag->fill([
                'market_item_id' => $item->id,
                'market_hash_name' => $item->market_hash_name,
                'provider' => $provider,
                'observed_price' => $price,
                'currency' => $currency,
                'reference_price' => $referencePrice,
                'difference_percent' => round($differencePercent, 2),
                'status' => 'suspicious',
                'reason' => $reason,
                'detected_at' => now(),
            ]);

            $flag->save();
        }

        return [
            'status' => $status,
            'reference_price' => round($referencePrice, 2),
            'difference_percent' => round($differencePercent, 2),
            'reason' => $reason,
        ];
    }
}
