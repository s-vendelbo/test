<?php

namespace App\Services;

use App\Models\InvestmentReport;
use App\Models\InvestmentReportOpportunity;
use App\Models\ExternalIntelligenceEvent;
use App\Models\MarketItem;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class WeeklyInvestmentResearchService
{
    private const MODEL_VERSION = 'skinbuddy-quant-v1';

    public function publish(string $game): ?InvestmentReport
    {
        if (!in_array($game, ['cs2', 'rust', 'tf2'], true)) {
            throw new \InvalidArgumentException('Unsupported investment market.');
        }

        $weekKey = now()->format('o-\WW');
        $existing = InvestmentReport::where('game', $game)->where('week_key', $weekKey)->first();
        if ($existing) return $existing;

        $items = MarketItem::query()
            ->where('game', $game)->where('source', 'Skinport')
            ->whereNotNull('min_price')->where('min_price', '>', 0)
            ->whereNotNull('last_updated')->where('last_updated', '>=', now()->subHours(24))
            ->orderByDesc('quantity')->limit(200)
            ->get(['id', 'market_hash_name', 'image_url', 'min_price', 'currency', 'quantity', 'last_updated']);

        $extrema = DB::table('market_price_histories')
            ->select('market_item_id', 'currency')
            ->selectRaw('MAX(price) as available_high, MIN(price) as available_low')
            ->whereIn('market_item_id', $items->pluck('id'))
            ->where('provider', 'Skinport')
            ->where('price', '>', 0)
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')->from('market_price_flags as flags')
                    ->whereColumn('flags.market_item_id', 'market_price_histories.market_item_id')
                    ->whereColumn('flags.provider', 'market_price_histories.provider')
                    ->whereColumn('flags.currency', 'market_price_histories.currency')
                    ->where('flags.status', 'suspicious')->whereNull('flags.reviewed_at')
                    ->whereRaw('ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)');
            })
            ->groupBy('market_item_id', 'currency')
            ->get()
            ->keyBy(fn ($row) => $row->market_item_id . '|' . $row->currency);

        $candidates = [];
        $eligible = 0;
        foreach ($items as $item) {
            $analysis = $this->analyse($item, $extrema);
            if (!$analysis) continue;
            $eligible++;
            $candidates[] = $analysis;
        }

        usort($candidates, fn ($a, $b) => $b['opportunity_score'] <=> $a['opportunity_score']);
        $candidates = array_slice($candidates, 0, 40);

        $externalContext = $game === 'cs2'
            ? ExternalIntelligenceEvent::query()
                ->where('game', 'cs2')
                ->where('published_at', '>=', now()->subDays(30))
                ->orderByDesc('published_at')
                ->limit(12)
                ->get(['title', 'category', 'summary', 'matched_terms', 'published_at', 'url'])
                ->map(fn ($event) => [
                    'source' => 'Official Steam News',
                    'title' => $event->title,
                    'category' => $event->category,
                    'summary' => $event->summary,
                    'matched_terms' => $event->matched_terms ?? [],
                    'published_at' => $event->published_at?->toIso8601String(),
                    'url' => $event->url,
                ])->all()
            : [];

        $candidates = app(InvestmentAiResearchService::class)->enrich($candidates, $externalContext);

        $summary = [
            'model_description' => 'Quantitative market model using price history, momentum, volatility and listing-supply features. Forecasts are estimates, not calibrated probabilities.',
            'provider' => 'Skinport',
            'ai_commentary_enabled' => (bool) config('investment.ai.enabled') && (bool) config('investment.ai.api_key'),
            'ai_commentary_model' => config('investment.ai.model'),
            'fresh_quote_hours' => 24,
            'scanned' => $items->count(),
            'eligible' => $eligible,
            'published_opportunities' => count($candidates),
            'external_intelligence_events' => count($externalContext),
            'external_intelligence_snapshot' => $externalContext,
            'limitations' => [
                'Historical prices are marketplace listing snapshots, not completed sale prices.',
                'Listing quantity is a supply proxy, not traded volume or verified demand.',
                'This report currently uses one provider and does not claim multi-market consensus.',
                'Fees, liquidity, slippage and future market events can change realised returns.',
            ],
        ];

        return DB::transaction(function () use ($game, $weekKey, $items, $eligible, $candidates, $summary) {
            $report = InvestmentReport::create([
                'game' => $game, 'provider' => 'Skinport', 'week_key' => $weekKey,
                'model_version' => self::MODEL_VERSION, 'status' => 'published',
                'published_at' => now(), 'items_scanned' => $items->count(),
                'eligible_items' => $eligible, 'opportunities_count' => count($candidates),
                'summary' => $summary,
            ]);

            foreach ($candidates as $candidate) {
                InvestmentReportOpportunity::create([
                    'investment_report_id' => $report->id,
                    'market_item_id' => $candidate['market_item_id'],
                    'item_name' => $candidate['item_name'],
                    'image_url' => $candidate['image_url'],
                    'currency' => $candidate['currency'],
                    'entry_price' => $candidate['entry_price'],
                    'expected_price_7d' => $candidate['horizons']['7']['expected_price'],
                    'expected_price_30d' => $candidate['horizons']['30']['expected_price'],
                    'expected_price_90d' => $candidate['horizons']['90']['expected_price'],
                    'expected_net_roi_7d' => $candidate['horizons']['7']['expected_net_roi'],
                    'expected_net_roi_30d' => $candidate['horizons']['30']['expected_net_roi'],
                    'expected_net_roi_90d' => $candidate['horizons']['90']['expected_net_roi'],
                    'confidence_score' => $candidate['confidence_score'],
                    'risk_score' => $candidate['risk_score'],
                    'opportunity_score' => $candidate['opportunity_score'],
                    'forecast_snapshot' => $candidate,
                    'tracking_snapshot' => [
                        '7' => ['status' => 'tracking'],
                        '30' => ['status' => 'tracking'],
                        '90' => ['status' => 'tracking'],
                    ],
                ]);
            }
            return $report;
        });
    }

    private function analyse(MarketItem $item, $extrema): ?array
    {
        $current = (float) $item->min_price;
        $currency = $item->currency ?: 'DKK';
        if ($current <= 0 || !$item->last_updated || $item->last_updated->lt(now()->subHours(24))) return null;

        $history = $item->priceHistory()
            ->where('provider', 'Skinport')->where('currency', $currency)->where('price', '>', 0)
            ->where('recorded_at', '>=', now()->subDays(365))
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')->from('market_price_flags as flags')
                    ->whereColumn('flags.market_item_id', 'market_price_histories.market_item_id')
                    ->whereColumn('flags.provider', 'market_price_histories.provider')
                    ->whereColumn('flags.currency', 'market_price_histories.currency')
                    ->where('flags.status', 'suspicious')->whereNull('flags.reviewed_at')
                    ->whereRaw('ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)');
            })->orderBy('recorded_at')->get(['price', 'quantity', 'recorded_at']);

        if ($history->count() < 30) return null;
        $daily = $history->groupBy(fn ($row) => Carbon::parse($row->recorded_at)->toDateString())
            ->map(fn ($rows) => [
                'price' => $this->median($rows->pluck('price')->map(fn ($v) => (float) $v)->all()),
                'quantity' => $rows->pluck('quantity')->filter(fn ($v) => $v !== null)->avg(),
            ])->sortKeys();
        if ($daily->count() < 20) return null;

        $prices = $daily->pluck('price')->map(fn ($v) => (float) $v)->values()->all();
        $count = count($prices);
        $latest = $prices[$count - 1];
        $mean = fn ($values) => count($values) ? array_sum($values) / count($values) : null;
        $today = now()->toDateString();
        $windowMean = function (int $daysBack, int $windowDays) use ($daily, $mean) {
            $start = now()->subDays($daysBack + $windowDays)->toDateString();
            $end = now()->subDays($daysBack)->toDateString();
            return $mean($daily->filter(fn ($row, $day) => $day >= $start && $day < $end)->pluck('price')->map(fn ($v) => (float) $v)->all());
        };
        $avg7 = $windowMean(0, 7);
        $prev7 = $windowMean(7, 7);
        $avg30 = $windowMean(0, 30);
        $prev30 = $windowMean(30, 30);
        $avg90 = $windowMean(0, 90);
        $prev90 = $windowMean(90, 90);
        $mom7 = $prev7 > 0 && $avg7 !== null ? ($avg7 / $prev7) - 1 : 0;
        $mom30 = $prev30 > 0 && $avg30 !== null ? ($avg30 / $prev30) - 1 : 0;
        $mom90 = $prev90 > 0 && $avg90 !== null ? ($avg90 / $prev90) - 1 : 0;

        $returns = [];
        $observationDays = $daily->keys()->values();
        for ($i = 1; $i < $count; $i++) {
            $daysBetween = max(1, Carbon::parse($observationDays[$i - 1])->diffInDays(Carbon::parse($observationDays[$i])));
            $returns[] = log(max(0.000001, $prices[$i]) / max(0.000001, $prices[$i - 1])) / $daysBetween;
        }
        $volatility = $this->standardDeviation($returns);

        // Extrema use all retained observations for this item/provider/currency.
        $extreme = $extrema->get($item->id . '|' . $currency);
        $high = (float) ($extreme->available_high ?? 0);
        $low = (float) ($extreme->available_low ?? 0);
        $drawdown = $high > 0 ? max(0, ($high - $current) / $high) : 0;
        $rsi = $this->rsi($prices);

        $supplies = $daily->pluck('quantity')->filter(fn ($v) => $v !== null)->values()->all();
        $supply7 = $mean(array_slice($supplies, -7));
        $supply30 = $mean(array_slice($supplies, -30));
        $currentSupply = (int) ($item->quantity ?? 0);
        $supplyChange = $supply30 > 0 && $currentSupply > 0 ? ($currentSupply / $supply30) - 1 : null;
        $supplySignal = $supplyChange === null ? 0 : max(-0.08, min(0.08, -$supplyChange * 0.20));

        $momentum = (0.40 * $mom7) + (0.35 * $mom30) + (0.25 * $mom90);
        $meanReversion = $avg90 > 0 ? max(-0.08, min(0.08, (($avg90 / $current) - 1) * 0.15)) : 0;
        $base30 = max(-0.25, min(0.25, ($momentum * 0.30) + $supplySignal + $meanReversion));

        $dailyVolatility = min(0.12, max(0.005, $volatility));
        $risk = (int) round(min(95, max(10,
            ($dailyVolatility * 360) + ($drawdown * 25)
            + (($supplyChange !== null ? abs($supplyChange) : 0.20) * 25)
            + ($count < 60 ? 15 : 0)
        )));

        $coverage = min(1, $count / 180);
        $latestDay = $daily->keys()->last();
        $age = Carbon::parse($latestDay)->diffInDays(now());
        $recency = max(0, 1 - ($age / 3));
        $confidence = (int) round(min(85, max(20, 25 + ($coverage * 35) + ($recency * 20) + (min(1, $count / 90) * 20) - ($dailyVolatility * 80))));

        $feePercent = config('market.skinport.sell_fee_percent');
        $feeKnown = is_numeric($feePercent) && (float) $feePercent >= 0 && (float) $feePercent < 100;
        $fee = $feeKnown ? (float) $feePercent / 100 : null;
        $horizons = [];
        foreach ([7, 30, 90] as $days) {
            $signal = max(-0.35, min(0.35, $base30 * ($days / 30)));
            $uncertainty = min(0.45, max(0.04, 1.28 * $dailyVolatility * sqrt($days)));
            $expected = $current * (1 + $signal);
            $netRoi = $feeKnown ? ((($expected * (1 - $fee)) - $current) / $current) * 100 : null;
            $horizons[(string) $days] = [
                'expected_price' => round($expected, 4),
                'bear_price' => round(max(0.01, $expected * (1 - $uncertainty)), 4),
                'bull_price' => round($expected * (1 + $uncertainty), 4),
                'expected_gross_roi' => round((($expected / $current) - 1) * 100, 3),
                'expected_net_roi' => $netRoi === null ? null : round($netRoi, 3),
                'uncertainty_percent' => round($uncertainty * 100, 2),
                'target_at' => now()->copy()->addDays($days)->toIso8601String(),
            ];
        }

        $net30 = $horizons['30']['expected_net_roi'];
        if ($net30 === null || $net30 <= 0) return null;
        $score = round(($net30 * (1 - ($risk / 120))) * ($confidence / 100), 3);
        if ($score <= 0) return null;

        $reasons = [
            $mom7 > 0 ? 'Recent 7-day price momentum is positive.' : 'Recent 7-day price momentum is flat or negative.',
            $mom30 > 0 ? 'The 30-day average is stronger than the preceding period.' : 'The 30-day trend is not currently positive.',
            $supplyChange === null ? 'Historical listing-supply coverage is incomplete.' : ($supplyChange < 0 ? 'Current listing supply is below its 30-day snapshot average.' : 'Current listing supply is above its 30-day snapshot average.'),
            $rsi === null ? 'RSI is unavailable because history is short.' : ($rsi >= 70 ? 'RSI indicates elevated recent momentum.' : ($rsi <= 30 ? 'RSI indicates weak recent momentum.' : 'RSI is within its middle range.')),
        ];

        return [
            'market_item_id' => $item->id, 'item_name' => $item->market_hash_name,
            'image_url' => $item->image_url, 'currency' => $currency,
            'entry_price' => round($current, 4), 'horizons' => $horizons,
            'confidence_score' => $confidence, 'confidence_type' => 'data_quality_score_not_probability',
            'risk_score' => $risk, 'opportunity_score' => $score,
            'features' => [
                'history_days' => $count, 'observations_7d' => $daily->filter(fn ($row, $day) => $day >= now()->subDays(7)->toDateString())->count(),
                'observations_30d' => $daily->filter(fn ($row, $day) => $day >= now()->subDays(30)->toDateString())->count(),
                'observations_90d' => $daily->filter(fn ($row, $day) => $day >= now()->subDays(90)->toDateString())->count(),
                'first_observation' => $daily->keys()->first(),
                'last_observation' => $latestDay, 'available_history_high' => $high ?: null,
                'available_history_low' => $low ?: null,
                'drawdown_from_available_high_percent' => round($drawdown * 100, 2),
                'volatility_daily_percent' => round($dailyVolatility * 100, 3),
                'momentum_7d_percent' => round($mom7 * 100, 2),
                'momentum_30d_percent' => round($mom30 * 100, 2),
                'momentum_90d_percent' => round($mom90 * 100, 2),
                'rsi_14' => $rsi === null ? null : round($rsi, 2),
                'current_listings' => $currentSupply ?: null,
                'average_listings_7d' => $supply7 === null ? null : round($supply7, 1),
                'average_listings_30d' => $supply30 === null ? null : round($supply30, 1),
                'listing_supply_change_percent' => $supplyChange === null ? null : round($supplyChange * 100, 2),
                'listing_supply_is_demand_proxy_only' => true,
                'sell_fee_percent' => $feeKnown ? (float) $feePercent : null,
                'fee_included_in_net_roi' => $feeKnown,
            ],
            'reasoning' => $reasons,
        ];
    }

    private function median(array $values): float
    {
        sort($values, SORT_NUMERIC);
        $count = count($values);
        if (!$count) return 0;
        $middle = intdiv($count, 2);
        return $count % 2 === 0 ? ($values[$middle - 1] + $values[$middle]) / 2 : $values[$middle];
    }

    private function standardDeviation(array $values): float
    {
        $count = count($values);
        if ($count < 2) return 0;
        $average = array_sum($values) / $count;
        return sqrt(array_sum(array_map(fn ($v) => ($v - $average) ** 2, $values)) / ($count - 1));
    }

    private function rsi(array $prices): ?float
    {
        if (count($prices) < 15) return null;
        $changes = [];
        for ($i = count($prices) - 14; $i < count($prices); $i++) $changes[] = $prices[$i] - $prices[$i - 1];
        $gains = array_sum(array_map(fn ($v) => max(0, $v), $changes)) / 14;
        $losses = array_sum(array_map(fn ($v) => max(0, -$v), $changes)) / 14;
        return $losses == 0 ? 100 : 100 - (100 / (1 + ($gains / $losses)));
    }
}
