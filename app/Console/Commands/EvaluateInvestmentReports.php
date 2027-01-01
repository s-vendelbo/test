<?php

namespace App\Console\Commands;

use App\Models\InvestmentReportOpportunity;
use App\Models\MarketPriceHistory;
use Carbon\Carbon;
use Illuminate\Console\Command;

class EvaluateInvestmentReports extends Command
{
    protected $signature = 'investment:evaluate {--limit=10000 : Maximum report opportunities to evaluate}';
    protected $description = 'Track weekly investment forecasts against later Skinport price observations';

    public function handle(): int
    {
        $limit = max(1, (int) $this->option('limit'));
        $rows = InvestmentReportOpportunity::query()
            ->whereHas('report', fn ($query) => $query->where('provider', 'Skinport'))
            ->whereNotNull('market_item_id')
            ->where(function ($query) {
                foreach (['7', '30', '90'] as $horizon) {
                    $query->orWhereNull("tracking_snapshot->{$horizon}->status")
                        ->orWhereNotIn("tracking_snapshot->{$horizon}->status", ['evaluated', 'unavailable']);
                }
            })
            ->orderBy('id')
            ->limit($limit)
            ->get();

        $updated = 0;
        $waiting = 0;

        foreach ($rows as $row) {
            $tracking = $row->tracking_snapshot ?? [];
            $changed = false;

            foreach ([7, 30, 90] as $days) {
                $key = (string) $days;
                if (in_array(($tracking[$key]['status'] ?? 'tracking'), ['evaluated', 'unavailable'], true)) continue;

                $snapshot = $row->forecast_snapshot ?? [];
                $horizon = $snapshot['horizons'][$key] ?? [];
                $target = isset($horizon['target_at'])
                    ? Carbon::parse($horizon['target_at'])
                    : Carbon::parse($row->created_at)->addDays($days);
                if (now()->lt($target)) continue;

                $actual = MarketPriceHistory::query()
                    ->where('market_item_id', $row->market_item_id)
                    ->where('provider', 'Skinport')
                    ->where('currency', $row->currency)
                    ->where('price', '>', 0)
                    ->where('recorded_at', '>=', $target)
                    ->where('recorded_at', '<=', $target->copy()->addDays(7))
                    ->whereNotExists(function ($flags) {
                        $flags->selectRaw('1')->from('market_price_flags as flags')
                            ->whereColumn('flags.market_item_id', 'market_price_histories.market_item_id')
                            ->whereColumn('flags.provider', 'market_price_histories.provider')
                            ->whereColumn('flags.currency', 'market_price_histories.currency')
                            ->where('flags.status', 'suspicious')->whereNull('flags.reviewed_at')
                            ->whereRaw('ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)');
                    })
                    ->orderBy('recorded_at')
                    ->first(['price', 'recorded_at']);

                if (!$actual) {
                    if (now()->gt($target->copy()->addDays(7))) {
                        $tracking[$key] = [
                            'status' => 'unavailable',
                            'target_at' => $target->toIso8601String(),
                            'reason' => 'No valid price observation in the seven-day evaluation window.',
                            'evaluated_at' => now()->toIso8601String(),
                        ];
                        $changed = true;
                    } else {
                        $waiting++;
                    }
                    continue;
                }
                $expected = (float) ($horizon['expected_price'] ?? 0);
                $entry = (float) $row->entry_price;
                $feePercent = config('market.skinport.sell_fee_percent');
                $fee = is_numeric($feePercent) && (float) $feePercent >= 0 && (float) $feePercent < 100
                    ? (float) $feePercent / 100
                    : null;
                $actualPrice = (float) $actual->price;
                $actualNetRoi = $fee !== null && $entry > 0
                    ? ((($actualPrice * (1 - $fee)) - $entry) / $entry) * 100
                    : null;

                $actualPriceChange = $actualPrice - $entry;
                $forecastDirection = $expected <=> $entry;
                $targetGap = $forecastDirection < 0
                    ? $expected - $actualPrice
                    : $actualPrice - $expected;
                $forecastError = $expected > 0
                    ? abs(($actualPrice - $expected) / $expected) * 100
                    : null;
                $baselineError = $entry > 0
                    ? abs(($actualPrice - $entry) / $entry) * 100
                    : null;
                $targetHit = $expected > 0
                    ? ($forecastDirection < 0 ? $actualPrice <= $expected : $actualPrice >= $expected)
                    : null;
                $actualNetProfit = $fee !== null ? ($actualPrice * (1 - $fee)) - $entry : null;

                $tracking[$key] = [
                    'status' => 'evaluated',
                    'target_at' => $target->toIso8601String(),
                    'observed_at' => Carbon::parse($actual->recorded_at)->toIso8601String(),
                    'actual_price' => round($actualPrice, 4),
                    'actual_price_change' => round($actualPriceChange, 4),
                    'actual_price_change_percent' => $entry > 0 ? round(($actualPriceChange / $entry) * 100, 3) : null,
                    'actual_gross_roi_percent' => $entry > 0 ? (($actualPrice / $entry) - 1) * 100 : null,
                    'actual_net_roi_percent' => $actualNetRoi,
                    'actual_net_profit_per_item' => $actualNetProfit !== null ? round($actualNetProfit, 4) : null,
                    'expected_price' => $expected,
                    'target_gap_amount' => round($targetGap, 4),
                    'target_gap_percent' => $expected > 0 ? round(($targetGap / $expected) * 100, 3) : null,
                    'target_hit' => $targetHit,
                    'absolute_forecast_error_percent' => $forecastError,
                    'baseline_absolute_error_percent' => $baselineError,
                    'model_beats_entry_price_baseline' => $forecastError !== null && $baselineError !== null
                        ? $forecastError < $baselineError
                        : null,
                    'direction_correct' => $expected > 0 ? (($expected <=> $entry) === ($actualPrice <=> $entry)) : null,
                    'evaluated_at' => now()->toIso8601String(),
                ];
                $changed = true;
            }

            if ($changed) {
                $row->tracking_snapshot = $tracking;
                $row->save();
                $updated++;
            }
        }

        $this->info("Updated opportunities: {$updated}");
        $this->info("Awaiting target-date observations: {$waiting}");
        return self::SUCCESS;
    }
}
