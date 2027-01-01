<?php

namespace App\Http\Controllers;

use App\Models\ExternalIntelligenceEvent;
use App\Models\MarketItem;
use App\Models\MarketPriceHistory;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MarketDiscoveryController extends Controller
{
    public function index(Request $request, string $game)
    {
        abort_unless(in_array($game, ['cs2', 'rust', 'tf2'], true), 404);

        $items = MarketItem::query()
            ->where('game', $game)
            ->where('quantity', '>=', 5)
            ->whereNotNull('min_price')->where('min_price', '>', 0)
            ->whereNotNull('last_updated')->where('last_updated', '>=', now()->subHours(24))
            ->orderByDesc('quantity')->limit(1800)
            ->get(['id', 'market_hash_name', 'image_url', 'min_price', 'currency', 'quantity', 'source', 'last_updated']);

        $marketGroups = $items->groupBy(fn ($item) => mb_strtolower($item->market_hash_name) . '|' . ($item->currency ?: ''));
        $crossMarket = [];
        foreach ($marketGroups as $group) {
            $quotes = $group->unique('source')->values();
            if ($quotes->count() < 2) continue;
            $prices = $quotes->pluck('min_price')->map(fn ($price) => (float) $price)->filter(fn ($price) => $price > 0)->values();
            if ($prices->count() < 2) continue;
            $low = $prices->min();
            $high = $prices->max();
            $spread = $low > 0 ? (($high - $low) / $low) * 100 : null;
            $crossMarket[mb_strtolower($quotes->first()->market_hash_name) . '|' . ($quotes->first()->currency ?: '')] = [
                'sources' => $quotes->count(),
                'low' => round($low, 4),
                'high' => round($high, 4),
                'spread_percent' => $spread === null ? null : round($spread, 2),
                'source_names' => $quotes->pluck('source')->filter()->unique()->values()->all(),
            ];
        }

        $preferred = $items->groupBy(fn ($item) => mb_strtolower($item->market_hash_name) . '|' . ($item->currency ?: ''))
            ->map(function ($group) {
                return $group->sortByDesc(fn ($item) => ($item->source === 'Skinport' ? 10000000000 : 0) + ($item->last_updated?->timestamp ?? 0))->first();
            })->filter()->values()->take(120);

        $historyRows = MarketPriceHistory::query()
            ->whereIn('market_item_id', $preferred->pluck('id'))
            ->where('recorded_at', '>=', now()->subDays(90))
            ->where('price', '>', 0)
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')->from('market_price_flags as flags')
                    ->whereColumn('flags.market_item_id', 'market_price_histories.market_item_id')
                    ->whereColumn('flags.provider', 'market_price_histories.provider')
                    ->whereColumn('flags.currency', 'market_price_histories.currency')
                    ->where('flags.status', 'suspicious')->whereNull('flags.reviewed_at')
                    ->whereRaw('ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)');
            })
            ->orderBy('recorded_at')
            ->get(['market_item_id', 'provider', 'currency', 'price', 'quantity', 'recorded_at'])
            ->groupBy('market_item_id');

        $signals = [];
        foreach ($preferred as $item) {
            $history = $historyRows->get($item->id, collect())
                ->filter(fn ($row) => $row->currency === $item->currency && (!$item->source || $row->provider === $item->source));
            $daily = $history->groupBy(fn ($row) => Carbon::parse($row->recorded_at)->toDateString())
                ->map(fn ($rows) => [
                    'price' => $this->median($rows->pluck('price')->map(fn ($value) => (float) $value)->all()),
                    'quantity' => $rows->pluck('quantity')->filter(fn ($value) => $value !== null)->avg(),
                ])->sortKeys();
            if ($daily->count() < 8) continue;

            $current = (float) $item->min_price;
            $last7 = $daily->filter(fn ($row, $day) => $day >= now()->subDays(7)->toDateString())->pluck('price')->map(fn ($v) => (float) $v)->all();
            $prior7 = $daily->filter(fn ($row, $day) => $day >= now()->subDays(14)->toDateString() && $day < now()->subDays(7)->toDateString())->pluck('price')->map(fn ($v) => (float) $v)->all();
            $last30 = $daily->filter(fn ($row, $day) => $day >= now()->subDays(30)->toDateString())->pluck('price')->map(fn ($v) => (float) $v)->all();
            $avg = fn ($values) => count($values) ? array_sum($values) / count($values) : null;
            $avg7 = $avg($last7);
            $avgPrior7 = $avg($prior7);
            $avg30 = $avg($last30);
            $momentum7 = $avg7 !== null && $avgPrior7 > 0 ? (($avg7 / $avgPrior7) - 1) * 100 : null;
            $historyPrices = $daily->pluck('price')->map(fn ($v) => (float) $v)->all();
            $high = count($historyPrices) ? max($historyPrices) : null;
            $low = count($historyPrices) ? min($historyPrices) : null;
            $drawdown = $high > 0 ? (($high - $current) / $high) * 100 : null;
            $supplies = $daily->filter(fn ($row, $day) => $day >= now()->subDays(30)->toDateString())->pluck('quantity')->filter(fn ($v) => $v !== null)->values()->all();
            $supplyAverage = $avg(array_slice($supplies, -30));
            $supplyChange = $supplyAverage > 0 && (int) $item->quantity > 0 ? (((int) $item->quantity / $supplyAverage) - 1) * 100 : null;
            $cross = $crossMarket[mb_strtolower($item->market_hash_name) . '|' . ($item->currency ?: '')] ?? null;

            // Compare the current ask with the median of recent daily observations.
            // A deviation is a review flag, not proof that the provider quote is wrong.
            $baselinePrices = $daily
                ->filter(fn ($row, $day) => $day >= now()->subDays(30)->toDateString())
                ->pluck('price')->map(fn ($value) => (float) $value)->filter(fn ($value) => $value > 0)->values()->all();
            $baselineMedian = count($baselinePrices) >= 5 ? $this->median($baselinePrices) : null;
            $baselineDeviation = $baselineMedian > 0
                ? (($current / $baselineMedian) - 1) * 100
                : null;
            $quoteAgeHours = $item->last_updated
                ? round($item->last_updated->diffInMinutes(now()) / 60, 1)
                : null;
            $historyDays = $daily->count();
            $quality = $historyDays >= 20 && $quoteAgeHours !== null && $quoteAgeHours <= 6
                ? 'strong'
                : ($historyDays >= 8 && $quoteAgeHours !== null && $quoteAgeHours <= 24 ? 'limited' : 'weak');

            $tags = [];
            $score = 0;
            if ($baselineDeviation !== null && abs($baselineDeviation) >= 35) {
                $tags[] = [
                    'type' => 'price_anomaly',
                    'label' => $baselineDeviation > 0 ? 'Quote far above recent median' : 'Quote far below recent median',
                    'value' => round($baselineDeviation, 2),
                ];
            }
            if ($momentum7 !== null && abs($momentum7) >= 3) {
                $tags[] = ['type' => 'momentum', 'label' => $momentum7 > 0 ? 'Positive momentum' : 'Negative momentum', 'value' => round($momentum7, 2)];
                $score += min(25, abs($momentum7) * 0.8);
            }
            if ($supplyChange !== null && abs($supplyChange) >= 15) {
                $tags[] = ['type' => 'supply', 'label' => $supplyChange < 0 ? 'Supply contracting' : 'Supply expanding', 'value' => round($supplyChange, 2)];
                $score += min(25, abs($supplyChange) * 0.35);
            }
            if ($cross && $cross['spread_percent'] >= 3) {
                $tags[] = ['type' => 'divergence', 'label' => 'Marketplace price divergence', 'value' => $cross['spread_percent']];
                $score += min(25, $cross['spread_percent'] * 0.7);
            }
            if ($drawdown !== null && $drawdown >= 20) {
                $tags[] = ['type' => 'drawdown', 'label' => 'Below 90-day observed high', 'value' => round($drawdown, 2)];
                $score += min(15, $drawdown * 0.15);
            }
            if (!$tags) continue;

            $signals[] = [
                'id' => $item->id,
                'name' => $item->market_hash_name,
                'image_url' => $item->image_url,
                'currency' => $item->currency ?: 'DKK',
                'price' => $current,
                'quantity' => $item->quantity,
                'source' => $item->source,
                'updated_at' => $item->last_updated,
                'history_observations' => $daily->count(),
                'history_snapshots' => $history->count(),
                'history_days' => $historyDays,
                'quote_age_hours' => $quoteAgeHours,
                'data_quality' => $quality,
                'baseline_median' => $baselineMedian === null ? null : round($baselineMedian, 4),
                'baseline_deviation_percent' => $baselineDeviation === null ? null : round($baselineDeviation, 2),
                'momentum_7d_percent' => $momentum7 === null ? null : round($momentum7, 2),
                'history_high' => $high,
                'history_low' => $low,
                'drawdown_percent' => $drawdown === null ? null : round($drawdown, 2),
                'supply_change_percent' => $supplyChange === null ? null : round($supplyChange, 2),
                'cross_market' => $cross,
                'tags' => $tags,
                'discovery_score' => round($score, 2),
            ];
        }

        usort($signals, fn ($a, $b) => $b['discovery_score'] <=> $a['discovery_score']);
        $counts = [
            'signals' => count($signals),
            'cross_market' => count(array_filter($signals, fn ($row) => $row['cross_market'] !== null)),
            'momentum' => count(array_filter($signals, fn ($row) => collect($row['tags'])->contains('type', 'momentum'))),
            'supply' => count(array_filter($signals, fn ($row) => collect($row['tags'])->contains('type', 'supply'))),
            'divergence' => count(array_filter($signals, fn ($row) => collect($row['tags'])->contains('type', 'divergence'))),
            'price_anomalies' => count(array_filter($signals, fn ($row) => collect($row['tags'])->contains('type', 'price_anomaly'))),
            'strong_quality' => count(array_filter($signals, fn ($row) => $row['data_quality'] === 'strong')),
            'weak_quality' => count(array_filter($signals, fn ($row) => $row['data_quality'] === 'weak')),
        ];

        $externalEvents = $game === 'cs2'
            ? ExternalIntelligenceEvent::query()
                ->where('game', 'cs2')
                ->where('relevance_score', '>=', 35)
                ->orderByDesc('published_at')
                ->limit(40)
                ->get([
                    'id', 'source', 'category', 'title', 'url', 'summary',
                    'matched_terms', 'relevance_score', 'published_at', 'captured_at',
                ])
            : collect();

        $eventStudies = $game === 'cs2'
            ? $this->buildEventImpactStudies($externalEvents)
            : [];

        return Inertia::render('Market/Discovery', [
            'eventStudies' => $eventStudies,
            'externalEvents' => $externalEvents,
            'game' => $game,
            'signals' => array_slice($signals, 0, 60),
            'counts' => $counts,
            'sources' => $items->pluck('source')->filter()->unique()->values(),
            'generatedAt' => now()->toIso8601String(),
        ]);
    }

    /**
     * Measures observed CS2 listing-price movement around official announcements.
     * This is an event study, not a causal attribution or a trading signal.
     */
    private function buildEventImpactStudies($events): array
    {
        $events = $events
            ->filter(fn ($event) => $event->published_at !== null)
            ->take(20)
            ->values();

        if ($events->isEmpty()) {
            return [];
        }

        $items = MarketItem::query()
            ->where('game', 'cs2')
            ->where('source', 'Skinport')
            ->whereNotNull('min_price')
            ->where('min_price', '>', 0)
            ->whereNotNull('last_updated')
            ->where('last_updated', '>=', now()->subHours(24))
            ->orderByDesc('quantity')
            ->limit(300)
            ->get(['id', 'currency']);

        if ($items->isEmpty()) {
            return [];
        }

        $orderedEvents = $events
            ->sortBy(fn ($event) => $event->published_at->timestamp)
            ->values();
        $firstEvent = $orderedEvents->first()->published_at->copy()->startOfDay();
        $lastEvent = $orderedEvents->last()->published_at->copy()->startOfDay();
        $historyEnd = $lastEvent->copy()->addDays(7)->endOfDay();
        if ($historyEnd->greaterThan(now())) {
            $historyEnd = now();
        }

        $history = MarketPriceHistory::query()
            ->whereIn('market_item_id', $items->pluck('id'))
            ->where('provider', 'Skinport')
            ->where('recorded_at', '>=', $firstEvent->copy()->subDays(3))
            ->where('recorded_at', '<=', $historyEnd)
            ->where('price', '>', 0)
            ->whereNotExists(function ($flags) {
                $flags->selectRaw('1')->from('market_price_flags as flags')
                    ->whereColumn('flags.market_item_id', 'market_price_histories.market_item_id')
                    ->whereColumn('flags.provider', 'market_price_histories.provider')
                    ->whereColumn('flags.currency', 'market_price_histories.currency')
                    ->where('flags.status', 'suspicious')
                    ->whereNull('flags.reviewed_at')
                    ->whereRaw('ABS(market_price_histories.price - flags.observed_price) <= GREATEST(ABS(flags.observed_price) * 0.01, 0.01)');
            })
            ->orderBy('recorded_at')
            ->get(['market_item_id', 'currency', 'price', 'recorded_at'])
            ->groupBy('market_item_id');

        $itemCurrencies = $items->pluck('currency', 'id');
        $studies = [];

        foreach ($events as $event) {
            $eventDay = $event->published_at->copy()->startOfDay();
            $beforeStart = $eventDay->copy()->subDays(3)->toDateString();
            $beforeEnd = $eventDay->copy()->subDay()->toDateString();
            $reactionStart = $eventDay->copy()->addDay()->toDateString();
            $reactionEnd = $eventDay->copy()->addDays(3)->toDateString();
            $followStart = $eventDay->copy()->addDays(4)->toDateString();
            $followEnd = $eventDay->copy()->addDays(7)->toDateString();

            $reactionReturns = [];
            $followReturns = [];

            foreach ($history as $itemId => $rows) {
                $currency = $itemCurrencies->get($itemId);
                $matchingRows = $rows->filter(fn ($row) => $row->currency === $currency);
                if ($matchingRows->isEmpty()) {
                    continue;
                }

                $daily = $matchingRows
                    ->groupBy(fn ($row) => Carbon::parse($row->recorded_at)->toDateString())
                    ->map(fn ($dayRows) => $this->median(
                        $dayRows->pluck('price')->map(fn ($price) => (float) $price)->all()
                    ));

                $beforePrices = $daily->filter(fn ($price, $day) => $day >= $beforeStart && $day <= $beforeEnd);
                if ($beforePrices->count() < 2) {
                    continue;
                }
                $before = $beforePrices->avg();
                if (!$before || $before <= 0) {
                    continue;
                }

                $reactionPrices = $daily->filter(fn ($price, $day) => $day >= $reactionStart && $day <= $reactionEnd);
                if ($reactionPrices->count() >= 2 && $reactionPrices->avg() > 0) {
                    $reactionReturns[] = (($reactionPrices->avg() / $before) - 1) * 100;
                }

                $followPrices = $daily->filter(fn ($price, $day) => $day >= $followStart && $day <= $followEnd);
                if ($followPrices->count() >= 2 && $followPrices->avg() > 0) {
                    $followReturns[] = (($followPrices->avg() / $before) - 1) * 100;
                }
            }

            $reactionCount = count($reactionReturns);
            $followCount = count($followReturns);
            $studies[] = [
                'event_id' => $event->id,
                'title' => $event->title,
                'category' => $event->category,
                'published_at' => $event->published_at,
                'url' => $event->url,
                'reaction_sample' => $reactionCount,
                'median_3d_change_percent' => $reactionCount >= 5 ? round($this->median($reactionReturns), 2) : null,
                'positive_3d_share_percent' => $reactionCount >= 5
                    ? round((count(array_filter($reactionReturns, fn ($value) => $value > 0)) / $reactionCount) * 100, 1)
                    : null,
                'follow_sample' => $followCount,
                'median_7d_change_percent' => $followCount >= 5 ? round($this->median($followReturns), 2) : null,
                'measured_at' => now()->toIso8601String(),
            ];
        }

        return $studies;
    }

    private function median(array $values): float
    {
        sort($values, SORT_NUMERIC);
        $count = count($values);
        if (!$count) return 0;
        $middle = intdiv($count, 2);
        return $count % 2 === 0 ? ($values[$middle - 1] + $values[$middle]) / 2 : $values[$middle];
    }
}
