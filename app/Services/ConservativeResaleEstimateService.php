<?php

namespace App\Services;

use App\Models\MarketItem;
use Illuminate\Support\Facades\DB;

class ConservativeResaleEstimateService
{
    /**
     * Read-only analysis of Skinport asking-price history.
     * These are not completed sale prices.
     */
    public function analyse(MarketItem $item): array
    {
        $now = now();

        $query = DB::table('market_price_histories')
            ->where('market_item_id', $item->id)
            ->where('provider', 'Skinport')
            ->where('currency', 'DKK')
            ->where('price', '>', 0);

        $observations = (clone $query)
            ->where('recorded_at', '>=', $now->copy()->subDays(30))
            ->orderBy('recorded_at')
            ->get(['price', 'recorded_at']);

        $prices = $observations
            ->map(fn ($row) => (float) $row->price)
            ->values()
            ->all();

        $recentRows = $observations->filter(
            fn ($row) => $row->recorded_at >= $now->copy()->subDays(7)
        );

        $previousRows = $observations->filter(
            fn ($row) =>
                $row->recorded_at >= $now->copy()->subDays(14)
                && $row->recorded_at < $now->copy()->subDays(7)
        );

        $recent = $recentRows->pluck('price')
            ->map(fn ($price) => (float) $price)->all();

        $previous = $previousRows->pluck('price')
            ->map(fn ($price) => (float) $price)->all();

        $recentMedian = $this->median($recent);
        $previousMedian = $this->median($previous);
        $historicalMedian = $this->median($prices);

        $earliestRows = $observations->take(7)->pluck('price')
            ->map(fn ($price) => (float) $price)->all();

        $earliestMedian = $this->median($earliestRows);

        $trendPercent = $this->percentageChange(
            $previousMedian,
            $recentMedian
        );

        $longTermChangePercent = $this->percentageChange(
            $earliestMedian,
            $recentMedian
        );

        $recentLow = count($recent) ? min($recent) : null;
        $recentHigh = count($recent) ? max($recent) : null;

        $volatility = (
            $recentMedian !== null && $recentMedian > 0
        )
            ? round((($recentHigh - $recentLow) / $recentMedian) * 100, 2)
            : null;

        $recentDays = $recentRows
            ->map(fn ($row) => substr((string) $row->recorded_at, 0, 10))
            ->unique()->count();

        $previousDays = $previousRows
            ->map(fn ($row) => substr((string) $row->recorded_at, 0, 10))
            ->unique()->count();

        $historyDays = $observations
            ->map(fn ($row) => substr((string) $row->recorded_at, 0, 10))
            ->unique()->count();

$eligible = count($recent) >= 10
    && count($previous) >= 10
    && $recentDays >= 5
    && $previousDays >= 5;

        $trend = $this->trendLabel($trendPercent);
        $longTermTrend = $this->trendLabel($longTermChangePercent);

        $quantity = (int) ($item->quantity ?? 0);

        $liquidity = match (true) {
            $quantity >= 100 => 'high_competition',
            $quantity >= 25 => 'moderate_competition',
            $quantity > 0 => 'low_competition',
            default => 'no_listing_data',
        };

        $confidence = 'insufficient_data';

if ($eligible) {
    $confidence = 'provisional';
}

        return [
            'market_item_id' => $item->id,
            'market_hash_name' => $item->market_hash_name,
            'currency' => 'DKK',
            'lowest_listing' => $item->min_price !== null
                ? (float) $item->min_price : null,
            'listing_quantity' => $quantity,
            'liquidity' => $liquidity,
            'observations_30d' => $observations->count(),
            'history_days_30d' => $historyDays,
            'earliest_sample_median' => $earliestMedian,
            'historical_median_30d' => $historicalMedian,
            'recent_observations' => count($recent),
            'recent_days' => $recentDays,
            'previous_observations' => count($previous),
            'previous_days' => $previousDays,
            'recent_median' => $recentMedian,
            'previous_median' => $previousMedian,
            'trend_percent' => $trendPercent,
            'trend' => $trend,
            'long_term_change_percent' => $longTermChangePercent,
            'long_term_trend' => $longTermTrend,
            'recent_low' => $recentLow,
            'recent_high' => $recentHigh,
            'recent_volatility_percent' => $volatility,
            'estimate_eligible' => $eligible,
            'estimated_resale_value' => null,
            'confidence' => $confidence,
            'note' => 'Historical Skinport asking prices only; not completed sale prices.',
        ];
    }

    private function percentageChange(?float $old, ?float $new): ?float
    {
        if ($old === null || $new === null || $old <= 0) {
            return null;
        }

        return round((($new - $old) / $old) * 100, 2);
    }

    private function trendLabel(?float $change): string
    {
        if ($change === null) {
            return 'insufficient_data';
        }

        if ($change >= 5) {
            return 'rising';
        }

        if ($change <= -5) {
            return 'falling';
        }

        return 'stable';
    }

    private function median(array $values): ?float
    {
        if (empty($values)) {
            return null;
        }

        sort($values);

        $count = count($values);
        $middle = intdiv($count, 2);

        if ($count % 2 === 1) {
            return round($values[$middle], 2);
        }

        return round(
            ($values[$middle - 1] + $values[$middle]) / 2,
            2
        );
    }
}
