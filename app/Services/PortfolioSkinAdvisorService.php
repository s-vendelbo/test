<?php

namespace App\Services;

use App\Models\MarketItem;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class PortfolioSkinAdvisorService
{
    public function analyse(Collection $skins, string $game): array
    {
        $now = now();

        $names = $skins
            ->pluck('market_hash_name')
            ->filter()
            ->unique()
            ->values();

        if ($names->isEmpty()) {
            return [];
        }

        $items = MarketItem::query()
            ->where('game', $game)
            ->whereIn('market_hash_name', $names)
            ->get(['id', 'market_hash_name', 'quantity'])
            ->keyBy('market_hash_name');

        if ($items->isEmpty()) {
            return [];
        }

        $itemIds = $items->pluck('id')->all();

        // Exclude observations matching recent, unreviewed
        // suspicious price flags, just like the price validator.
        $observations = DB::table('market_price_histories')
            ->whereIn('market_item_id', $itemIds)
            ->where('provider', 'Skinport')
            ->where('currency', 'DKK')
            ->where('price', '>', 0)
            ->where('recorded_at', '>=', $now->copy()->subDays(30))
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')
                    ->from('market_price_flags as flags')
                    ->whereColumn(
                        'flags.market_item_id',
                        'market_price_histories.market_item_id'
                    )
                    ->where('flags.provider', 'Skinport')
                    ->where('flags.currency', 'DKK')
                    ->where('flags.status', 'suspicious')
                    ->whereNull('flags.reviewed_at')
                    ->where('flags.detected_at', '>=', now()->subHours(48))
                    ->whereRaw(
                        'ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)'
                    );
            })
            ->orderBy('recorded_at')
            ->get([
                'market_item_id',
                'price',
                'recorded_at',
            ])
            ->groupBy('market_item_id');

        $skinGroups = $skins->groupBy('market_hash_name');

        $results = [];

        foreach ($items as $marketHashName => $item) {
            $rows = $observations->get($item->id, collect());

            $recentRows = $rows->filter(
                fn ($row) => $row->recorded_at >= $now->copy()->subDays(7)
            );

            $previousRows = $rows->filter(
                fn ($row) =>
                    $row->recorded_at >= $now->copy()->subDays(14)
                    && $row->recorded_at < $now->copy()->subDays(7)
            );

            $recent = $recentRows->pluck('price')
                ->map(fn ($price) => (float) $price)
                ->all();

            $previous = $previousRows->pluck('price')
                ->map(fn ($price) => (float) $price)
                ->all();

            $historical = $rows->pluck('price')
                ->map(fn ($price) => (float) $price)
                ->all();

            $recentMedian = $this->median($recent);
            $previousMedian = $this->median($previous);
            $historicalMedian = $this->median($historical);

            $recentDays = $recentRows
                ->map(fn ($row) => substr((string) $row->recorded_at, 0, 10))
                ->unique()
                ->count();

            $previousDays = $previousRows
                ->map(fn ($row) => substr((string) $row->recorded_at, 0, 10))
                ->unique()
                ->count();

            $eligible = count($recent) >= 10
                && count($previous) >= 10
                && $recentDays >= 5
                && $previousDays >= 5;

            $trendPercent = $this->percentageChange(
                $previousMedian,
                $recentMedian
            );

            // Only use fresh, verified portfolio prices.
            $trustedPrices = $skinGroups
                ->get($marketHashName, collect())
                ->filter(function ($skin) use ($now) {
                    return $skin->price_status === 'verified'
                        && $skin->current_price_currency === 'DKK'
                        && $skin->last_trusted_price !== null
                        && $skin->price_updated_at !== null
                        && $skin->price_updated_at->greaterThanOrEqualTo(
                            $now->copy()->subDay()
                        );
                })
                ->pluck('last_trusted_price')
                ->map(fn ($price) => (float) $price)
                ->filter(fn ($price) => $price > 0)
                ->all();

            $currentPrice = $this->median($trustedPrices);

            $premiumPercent = $this->percentageChange(
                $historicalMedian,
                $currentPrice
            );

            $signal = null;
            $reason = null;

            if ($eligible && $currentPrice !== null && $historicalMedian !== null) {
                if (
                    $premiumPercent !== null
                    && $premiumPercent >= 20
                    && $currentPrice >= ($recentMedian ?? 0) * 1.10
                ) {
                    $signal = 'consider_selling';
                    $reason = 'The verified current price is significantly above its 30-day historical median.';
                } elseif (
                    $premiumPercent !== null
                    && $premiumPercent <= -15
                    && $trendPercent !== null
                    && $trendPercent >= 5
                ) {
                    $signal = 'watch_recovery';
                    $reason = 'The price is below its 30-day median, but the recent trend is improving.';
                }
            }

            $results[$game . '|' . $marketHashName] = [
                'signal' => $signal,
                'reason' => $reason,
                'confidence' => $eligible ? 'provisional' : 'insufficient_data',
                'current_price' => $currentPrice,
                'historical_median_30d' => $historicalMedian,
                'recent_median_7d' => $recentMedian,
                'previous_median_7d' => $previousMedian,
                'premium_percent' => $premiumPercent,
                'trend_percent' => $trendPercent,
                'observations_30d' => count($historical),
                'recent_days' => $recentDays,
                'previous_days' => $previousDays,
                'listing_quantity' => (int) $item->quantity,
            ];
        }

        return $results;
    }

    private function median(array $values): ?float
    {
        if (count($values) === 0) {
            return null;
        }

        sort($values, SORT_NUMERIC);

        $count = count($values);
        $middle = intdiv($count, 2);

        $median = $count % 2 === 0
            ? ($values[$middle - 1] + $values[$middle]) / 2
            : $values[$middle];

        return round($median, 2);
    }

    private function percentageChange(
        ?float $old,
        ?float $new
    ): ?float {
        if ($old === null || $new === null || $old <= 0) {
            return null;
        }

        return round((($new - $old) / $old) * 100, 2);
    }
}
