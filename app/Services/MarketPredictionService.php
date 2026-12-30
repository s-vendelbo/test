<?php

namespace App\Services;

use App\Models\MarketItem;
use App\Models\MarketPrediction;
use InvalidArgumentException;

class MarketPredictionService
{
    private const MODEL_VERSION = 'quant-v2';

    public function generate(
        MarketItem $item,
        string $strategy = 'short_term'
    ): ?MarketPrediction {
        if (!in_array($strategy, ['short_term', 'long_term'], true)) {
            throw new InvalidArgumentException('Invalid investment strategy.');
        }

        if (
            $item->source !== 'Skinport'
            || (float) $item->min_price <= 0
            || !$item->currency
        ) {
            return null;
        }

        $isShortTerm = $strategy === 'short_term';

        $horizonDays = $isShortTerm ? 30 : 180;
        $lookbackDays = $isShortTerm ? 30 : 365;

        // Only use positive observations matching this provider and currency.
        // Unresolved suspicious flags exclude matching observations, not the
        // entire item's history.
        $history = $item->priceHistory()
            ->where('provider', 'Skinport')
            ->where('currency', $item->currency)
            ->where('recorded_at', '>=', now()->subDays($lookbackDays))
            ->where('price', '>', 0)
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')
                    ->from('market_price_flags as flags')
                    ->whereColumn(
                        'flags.market_item_id',
                        'market_price_histories.market_item_id'
                    )
                    ->whereColumn(
                        'flags.provider',
                        'market_price_histories.provider'
                    )
                    ->whereColumn(
                        'flags.currency',
                        'market_price_histories.currency'
                    )
                    ->where('flags.status', 'suspicious')
                    ->whereNull('flags.reviewed_at')
                    ->whereRaw(
                        'ABS(market_price_histories.price - flags.observed_price)
                        <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)'
                    );
            })
            ->orderBy('recorded_at')
            ->get(['price', 'recorded_at']);

        if ($history->isEmpty()) {
            return null;
        }

        // Aggregate snapshots into one median price per calendar day.
        $dailyPrices = $history
            ->groupBy(fn ($row) => $row->recorded_at->toDateString())
            ->map(function ($rows) {
                return $this->median(
                    $rows->pluck('price')
                        ->map(fn ($price) => (float) $price)
                        ->all()
                );
            })
            ->sortKeys()
            ->all();

        $dayCount = count($dailyPrices);

        // Require much more history for a 180-day forecast.
        if ($isShortTerm && $dayCount < 10) {
            return null;
        }

        if (!$isShortTerm && $dayCount < 90) {
            return null;
        }

        $today = now()->startOfDay();
        $recentCutoff = $today->copy()->subDays(7);
        $previousCutoff = $today->copy()->subDays(14);

        $recentPrices = [];
        $previousPrices = [];

        foreach ($dailyPrices as $day => $price) {
            $date = \Illuminate\Support\Carbon::parse($day);

            if ($date->greaterThanOrEqualTo($recentCutoff)) {
                $recentPrices[] = $price;
            } elseif ($date->greaterThanOrEqualTo($previousCutoff)) {
                $previousPrices[] = $price;
            }
        }

        if ($isShortTerm) {
            if (count($recentPrices) < 3 || count($previousPrices) < 3) {
                return null;
            }
        } elseif (count($recentPrices) < 3 || count($previousPrices) < 3) {
            return null;
        }

        $currentPrice = (float) $item->min_price;

        $recentAverage = array_sum($recentPrices) / count($recentPrices);
        $previousAverage = array_sum($previousPrices) / count($previousPrices);

        $historicalAverage = array_sum($dailyPrices) / $dayCount;
        $historicalMedian = $this->median(array_values($dailyPrices));

        if (
            $currentPrice <= 0
            || $recentAverage <= 0
            || $previousAverage <= 0
            || $historicalAverage <= 0
            || $historicalMedian <= 0
        ) {
            return null;
        }

        // Compare recent and preceding daily averages.
        $weeklyChange = ($recentAverage - $previousAverage) / $previousAverage;

        // Damp extreme movements instead of extrapolating them indefinitely.
        $weeklyChange = max(-0.05, min(0.05, $weeklyChange));

        // Blend the current listing price with robust historical values.
        $fairValue = ($currentPrice * 0.40)
            + ($recentAverage * 0.35)
            + ($historicalMedian * 0.25);

        // Apply only 35% of the measured trend to avoid aggressive compounding.
        $trendFactor = pow(
            1 + $weeklyChange,
            ($horizonDays / 7) * 0.35
        );

        $trendFactor = max(0.90, min(1.10, $trendFactor));

        $expectedSell = $fairValue * $trendFactor;

        if ($expectedSell <= 0) {
            return null;
        }

        // Estimate daily volatility from changes between observed daily prices.
        // Missing calendar days are accounted for in the daily rate.
        $dailyReturns = [];
        $previousDay = null;
        $previousPrice = null;

        foreach ($dailyPrices as $day => $price) {
            if ($previousDay !== null && $previousPrice > 0 && $price > 0) {
                $daysBetween = max(
                    1,
                    \Illuminate\Support\Carbon::parse($previousDay)
                        ->diffInDays(\Illuminate\Support\Carbon::parse($day))
                );

                $dailyReturns[] = log($price / $previousPrice) / $daysBetween;
            }

            $previousDay = $day;
            $previousPrice = $price;
        }

        $dailyVolatility = $this->standardDeviation($dailyReturns);

        // A wider range reflects more volatile price history.
        $rangePercent = $dailyVolatility * sqrt($horizonDays) * 1.28;
        $rangePercent = max(0.05, min(0.30, $rangePercent));

        $conservativeSell = $expectedSell * (1 - $rangePercent);
        $optimisticSell = $expectedSell * (1 + $rangePercent);

        // Confidence is a data-quality score, not a calibrated probability.
        $coverageScore = min(1, $dayCount / ($isShortTerm ? 30 : 180));

        $recentCoverage = min(1, count($recentPrices) / 7);

        $latestDay = array_key_last($dailyPrices);
        $daysSinceLatest = \Illuminate\Support\Carbon::parse($latestDay)
            ->diffInDays(now()->startOfDay());

        $recencyScore = max(0, 1 - ($daysSinceLatest / 7));

        $volatilityPenalty = min(20, $dailyVolatility * 100);

        $confidence = (int) round(
            20
            + ($coverageScore * 35)
            + ($recentCoverage * 20)
            + ($recencyScore * 25)
            - $volatilityPenalty
        );

        $confidence = max(20, min(80, $confidence));

// Limit confidence when historical coverage is still short.
$coverageCap = match (true) {
    $dayCount < 21 => 50,
    $dayCount < 30 => 60,
    $dayCount < 60 => 70,
    $dayCount < 90 => 75,
    default => 80,
};

$confidence = min($confidence, $coverageCap);

        // Do not invent a marketplace fee.
        $feePercent = config('market.skinport.sell_fee_percent');

        $feeConfigured = is_numeric($feePercent)
            && (float) $feePercent >= 0
            && (float) $feePercent < 100;

        $sellFee = $feeConfigured
            ? $expectedSell * ((float) $feePercent / 100)
            : 0;

        $netProfit = $feeConfigured
            ? $expectedSell - $sellFee - $currentPrice
            : null;

        $roi = $feeConfigured && $currentPrice > 0
            ? ($netProfit / $currentPrice) * 100
            : null;

        // Prevent duplicate pending forecasts from the same model version.
        $alreadyExists = MarketPrediction::query()
            ->where('market_item_id', $item->id)
            ->where('provider', 'Skinport')
            ->where('strategy', $strategy)
            ->where('model_version', self::MODEL_VERSION)
            ->where('status', 'pending')
            ->where('target_at', '>', now())
            ->exists();

        if ($alreadyExists) {
            return null;
        }

        $predictedAt = now();

        return MarketPrediction::create([
            'market_item_id' => $item->id,
            'provider' => 'Skinport',
            'strategy' => $strategy,
            'currency' => $item->currency,
            'buy_price' => round($currentPrice, 2),
            'expected_sell_price' => round($expectedSell, 2),
            'conservative_sell_price' => round($conservativeSell, 2),
            'optimistic_sell_price' => round($optimisticSell, 2),
            'horizon_days' => $horizonDays,
            'confidence_score' => $confidence,
            'opportunity_score' => null,
            'predicted_at' => $predictedAt,
            'target_at' => $predictedAt->copy()->addDays($horizonDays),
            'status' => 'pending',
            'buy_fee' => 0,
            'sell_fee' => round($sellFee, 2),
            'other_costs' => 0,
            'expected_net_profit' => $netProfit === null
                ? null
                : round($netProfit, 2),
            'expected_roi' => $roi === null
                ? null
                : round($roi, 2),
            'model_version' => self::MODEL_VERSION,
        ]);
    }

    private function median(array $values): float
    {
        sort($values, SORT_NUMERIC);

        $count = count($values);

        if ($count === 0) {
            return 0;
        }

        $middle = intdiv($count, 2);

        return $count % 2 === 0
            ? ($values[$middle - 1] + $values[$middle]) / 2
            : $values[$middle];
    }

    private function standardDeviation(array $values): float
    {
        $count = count($values);

        if ($count < 2) {
            return 0;
        }

        $average = array_sum($values) / $count;

        $variance = array_sum(
            array_map(
                fn ($value) => ($value - $average) ** 2,
                $values
            )
        ) / ($count - 1);

        return sqrt($variance);
    }
}
